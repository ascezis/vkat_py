/**
 * Регрессия для параллельных сообщений воркера. Запуск: node dev/test_worker_queue.js
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const appDir = path.join(__dirname, '..', 'app');

function createWorkerHarness() {
  let stdout = '';
  const pending = new Map();
  const replies = [];
  const pyodide = {
    async runPythonAsync(source) {
      // Pyodide один на весь воркер. Пауза между обращениями к нему
      // позволяет соседнему запросу перезаписать stdout без очереди.
      await new Promise(resolve => setImmediate(resolve));
      if (source === '# bootstrap') return;
      if (source.startsWith('analyze_ast(')) {
        if (source.includes('"broken"')) throw new Error('Сбой AST');
        return JSON.stringify({ variables: [] });
      }
      const execPrefix = '_exec_user_code_proxy(';
      if (source.startsWith(execPrefix)) {
        stdout = JSON.parse(source.slice(execPrefix.length, source.indexOf(', save_user_ns='))) + '\n';
        return;
      }
      if (source.includes("'_captured_output'")) return stdout;
      if (source.includes("'_runtime_err'")) return null;
      const matchPrefix = '_match_output_proxy(';
      if (source.startsWith(matchPrefix)) {
        const [actual, expected] = JSON.parse(`[${source.slice(matchPrefix.length, source.lastIndexOf(', strict='))}]`);
        return JSON.stringify({ match: actual.trim() === expected, tip: null });
      }
      throw new Error(`Неожиданное обращение к Pyodide: ${source}`);
    }
  };
  const context = vm.createContext({
    console,
    setTimeout: (callback, ms) => setTimeout(callback, ms).unref(),
    loadPyodide: async () => pyodide,
    postMessage(data) {
      replies.push(data.id);
      pending.get(data.id)?.(structuredClone(data));
    }
  });
  context.self = context;
  context.importScripts = url => {
    if (url.endsWith('pyodide.js')) return;
    load(url);
  };
  function load(file) {
    vm.runInContext(fs.readFileSync(path.join(appDir, file), 'utf8'), context, { filename: file });
  }
  load('checker-worker.js');

  function send(type, id, payload) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error(`Нет ответа на ${type} #${id}`));
      }, 1000);
      pending.set(id, response => {
        clearTimeout(timer);
        pending.delete(id);
        resolve(response);
      });
      context.onmessage({ data: { type, id, payload } });
    });
  }

  return { send, replies };
}

async function main() {
  const { send, replies } = createWorkerHarness();
  const init = await send('INIT', 1, { bootstrap: '# bootstrap' });
  assert.deepEqual(init, { type: 'INIT_OK', id: 1 });
  const check = (id, code, expectedOutput) => send('CHECK', id, { code, task: { expectedOutput } });
  const run = (id, code) => send('RUN', id, { code });

  const scenarios = [
    ['Три проверки в одном тике', async () => {
      const results = await Promise.all([
        check(2, 'alpha', 'alpha'),
        check(3, 'wrong', 'beta'),
        check(4, 'gamma', 'gamma')
      ]);
      assert.deepEqual(results.map(({ id, type, result }) => [id, type, result.passed, result.stdout]), [
        [2, 'CHECK_RESULT', true, 'alpha\n'],
        [3, 'CHECK_RESULT', false, 'wrong\n'],
        [4, 'CHECK_RESULT', true, 'gamma\n']
      ]);
      assert.deepEqual(replies.slice(-3), [2, 3, 4]);
    }],
    ['Запуск и проверка используют собственный вывод', async () => {
      const [verification, execution] = await Promise.all([check(5, 'epsilon', 'epsilon'), run(6, 'delta')]);
      assert.deepEqual(execution, { type: 'RUN_RESULT', id: 6, result: { stdout: 'delta\n', error: null } });
      assert.equal(verification.type, 'CHECK_RESULT');
      assert.equal(verification.id, 5);
      assert.equal(verification.result.passed, true);
      assert.equal(verification.result.stdout, 'epsilon\n');
      assert.deepEqual(replies.slice(-2), [5, 6]);
    }],
    ['Ошибка одной проверки сохраняет очередь и id ответов', async () => {
      const [failure, execution] = await Promise.all([check(7, 'broken', 'zeta'), run(8, 'eta')]);
      assert.deepEqual(failure, { type: 'CHECK_ERROR', id: 7, error: 'Сбой AST' });
      assert.deepEqual(execution, { type: 'RUN_RESULT', id: 8, result: { stdout: 'eta\n', error: null } });
      assert.deepEqual(replies.slice(-2), [7, 8]);
    }]
  ];

  let passed = 0;
  for (const [label, scenario] of scenarios) {
    try {
      await scenario();
      passed++;
      console.log(`  ✓ ${label}`);
    } catch (error) {
      console.error(`  × ${label}\n${error.message}`);
    }
  }
  const failed = scenarios.length - passed;
  console.log(`ИТОГ: ${passed} пройдено, ${failed} ошибок.`);
  process.exitCode = Number(failed > 0);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
