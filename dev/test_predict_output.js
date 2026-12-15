/**
 * Проверка числового сравнения в «Предскажи вывод».
 * Запуск: node dev/test_predict_output.js
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const context = vm.createContext({});
context.window = context;
for (const name of ['kernel.js', 'checkers.js']) {
  const file = path.join(__dirname, '..', 'app', name);
  vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
}
const compare = context.VkatCheckers.fuzzyPredictMatch;

const cases = [
  ['1000001', '1000000', false],
  ['149.99999999999', '150', false],
  ['9007199254740993', '9007199254740992', false],
  ['9007199254740991.1', '9007199254740991', false],
  ['9007199254740993.00', '9007199254740993', true],
  ['-00150', '-150', true],
  ['1.5e2', '150', true],
  ['-0.00', '0', true],
  ['3.33', '3.3333', false],
  ['3.333302', '3.3333', true],
  ['3.33331', '3.3333', false],
  ['-2.500001e-12', '-2.5e-12', true],
  ['-2.51e-12', '-2.5e-12', false],
  ['1e-10', '0.0', false],
  ['3,3333', '3.3333', true],
  ['набор 3.33 1', 'набор 3.3333\n1', false],
  ['набор 3.3333, 1', 'набор 3.3333\n1', true]
];

for (const [answer, output, expected] of cases) {
  test(`${JSON.stringify(answer)} к ${JSON.stringify(output)} — ${expected ? 'зачёт' : 'ошибка'}`, () => {
    assert.equal(compare(answer, output).match, expected);
  });
}
