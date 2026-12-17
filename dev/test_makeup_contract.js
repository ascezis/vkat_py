// Изолированные проверки формата .vkat без зависимости от соседнего репозитория.
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = { window: {} };
for (const name of ['kernel', 'makeup-contract']) {
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../app', name + '.js'), 'utf8'), context);
}
const contract = context.window.Vkat.get('makeupContract');

function packet() {
  return {
    schemaVersion: 1, kind: 'assignment',
    assignmentId: '5a1d6ea1-398e-4959-bf63-80e9c2a88739', revision: 1,
    studentLabel: 'Ученик', issuedAt: '2026-12-16T08:00:00Z', dueAt: null, allowHints: false,
    template: {
      schemaVersion: 1, kind: 'template', templateId: 'dicts_a', templateVersion: 1,
      topicId: 'l1_dicts', title: 'Словари',
      tasks: [{
        id: 'lookup', type: 'code', title: 'Остаток', assignment: 'Верни остаток.',
        starterCode: '', hint: 'Используй get', functionName: 'stock',
        tests: [{ args: [{ 'чай': 4 }, 'чай'], returns: 4 }]
      }]
    }
  };
}

test('Адаптер передаёт тесты и соблюдает запрет подсказок', () => {
  const parsed = contract.parse(JSON.stringify(packet()));
  const task = contract.toTask(parsed.template.tasks[0], parsed.allowHints);
  assert.equal(task.tests[0].call, 'stock({"чай": 4}, "чай")');
  assert.equal(task.tests[0].returns, 4);
  assert.equal(task.hints.length, 0);
});

test('Аргументы остаются литералами при кавычках, переносах и вложенности', () => {
  const source = packet().template.tasks[0];
  source.tests[0].args = [[true, false, null], 'а")\n#'];
  const task = contract.toTask(source, true);
  assert.equal(task.tests[0].call, 'stock([True, False, None], "а\\")\\n#")');
  assert.equal(task.hints[0].text, source.hint);
});

test('Дубли ключей, включая Unicode-экранирование, отклоняются', () => {
  const json = JSON.stringify(packet()).replace('"revision":', '"revis\\u0069on":2,"revision":');
  assert.throws(() => contract.parse(json), /повтор ключа/);
});

test('Повторная выдача сравнивается по содержимому, включая порядок задач и аргументов', () => {
  const first = packet();
  const second = packet();
  const { revision, ...rest } = second;
  assert.ok(contract.samePacket(first, { revision, ...rest }));
  second.template.tasks[0].tests[0].args.reverse();
  assert.ok(!contract.samePacket(first, second));
});

const invalid = {
  'версия': p => { p.schemaVersion++; },
  'тип': p => { p.kind = 'report'; },
  'срок': p => { p.dueAt = p.issuedAt; },
  'пустой комплект': p => { p.template.tasks = []; },
  'дубликат задания': p => { p.template.tasks.push(p.template.tasks[0]); },
  'выражение вместо имени': (_, t) => { t.functionName = 'stock()'; },
  'ключевое слово Python': (_, t) => { t.functionName = 'class'; },
  'готовый вызов': (_, t) => { t.tests[0].call = 'stock()'; },
  'дробное число': (_, t) => { t.tests[0].returns = 0.1; },
  'небезопасное целое': (_, t) => { t.tests[0].returns = 2 ** 53; },
  'глубокое вложение': (_, t) => {
    for (let i = 0; i < 21; i++) t.tests[0].args = [t.tests[0].args];
  }
};
for (const [label, change] of Object.entries(invalid)) {
  test('Отклоняется пакет · ' + label, () => {
    const input = packet();
    change(input, input.template.tasks[0]);
    assert.throws(() => contract.parse(JSON.stringify(input)), /Некорректный файл/);
  });
}

function v2(type, tests) {
  const p = packet();
  p.schemaVersion = p.template.schemaVersion = 2;
  p.template.topicId = 'lists-dicts';
  const t = p.template.tasks[0];
  t.type = type;
  t.tests = tests;
  if (type !== 'function') delete t.functionName;
  return p;
}

function adapted(p) {
  return contract.toTask(contract.parse(JSON.stringify(p)).template.tasks[0], true);
}

test('v2 · функции, кортежи и исключения не превращаются в выражения', () => {
  const input = v2('function', [
    { args: [{ $tuple: ['f()'] }], returns: { $tuple: [true] } },
    { args: [], raises: 'ValueError' }
  ]);
  const task = adapted(input);
  assert.equal(task.tests[0].steps[0].args[0].$tuple[0], 'f()');
  assert.equal(task.tests[1].steps[0].raises, 'ValueError');
  assert.ok(task.tests.every(t => !Object.hasOwn(t, 'call')));
});

test('v2 · пустой stdin сохраняется, вывод строгий', () => {
  const task = adapted(v2('script', [{ stdin: '', stdout: '' }]));
  assert.equal(task.stdin, '');
  assert.equal(task.strictOutput, true);
});

const create = { create: 'Counter', args: [], as: 'c' };
const read = { on: 'c', field: 'count', returns: 1 };

test('v2 · разрешённые ссылки и требования AST', () => {
  const input = v2('scenario', [{ steps: [create, { on: 'c', set: 'count', value: 1 }, read] }]);
  input.template.tasks[0].astRequirements = { require_calls: ['super'], require_imports: ['math'] };
  const task = adapted(input);
  assert.equal(task.tests[0].steps[2].returns, 1);
  assert.equal(task.astRequirements.require_imports[0], 'math');
});

for (const [label, steps] of Object.entries({
  empty: [], noCheck: [create], duplicate: [create, create, read], forward: [read, create],
  private: [create, { ...read, field: '__dict__' }],
  expression: [create, { ...read, field: 'count()' }],
  arbitrary: [{ call: 'print(1)', returns: null }],
  ambiguous: [{ invoke: 'make', args: [], returns: null, raises: 'ValueError' }],
  missing: [{ invoke: 'make', args: [{ $ref: 'missing' }], returns: null }],
  tuple: [{ invoke: 'make', args: [{ $tuple: 2 }], returns: null }]
})) {
  test('v2 · отклонить ' + label, () => {
    assert.throws(() => adapted(v2('scenario', [{ steps }])), /Некорректный файл/);
  });
}

test('v2 · неизвестные правила и смешение версий запрещены', () => {
  const input = v2('script', [{ stdin: '', stdout: '' }]);
  input.template.tasks[0].astRequirements = { script: true };
  assert.throws(() => adapted(input));
  delete input.template.tasks[0].astRequirements;
  input.schemaVersion = 1;
  assert.throws(() => adapted(input));
});
