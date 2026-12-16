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
