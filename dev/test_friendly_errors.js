/**
 * Проверка пояснений Python и загрузки FriendlyErrors в обеих средах.
 * Запуск: node dev/test_friendly_errors.js
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

function load(context, file) {
  vm.runInContext(fs.readFileSync(file, 'utf8'), context, { filename: file });
}

function loadWorker(directory) {
  const context = vm.createContext({ console });
  context.self = context;
  context.importScripts = url => {
    if (url.endsWith('/pyodide.js')) throw new Error('В тесте Pyodide не загружается');
    load(context, path.join(directory, url));
  };
  load(context, path.join(root, 'app/checker-worker.js'));
  return context.FriendlyErrors;
}

const page = vm.createContext({});
page.window = page;
load(page, path.join(root, 'app/kernel.js'));
load(page, path.join(root, 'app/errors.js'));

const environments = [
  ['страница', page.FriendlyErrors],
  ['воркер app/', loadWorker(path.join(root, 'app'))],
  ['воркер /', loadWorker(root)]
];

test('Страница регистрирует FriendlyErrors в Vkat', () => {
  assert.equal(page.Vkat.get('errors'), page.FriendlyErrors);
  assert.equal(typeof page.FriendlyErrors.explain, 'function');
});

for (const [label, errors] of environments) {
  test(`${label}: FriendlyErrors доступен`, () => {
    assert.equal(typeof errors?.explain, 'function');
  });
}

const newCases = [
  ["UnboundLocalError: cannot access local variable 'x' where it is not associated with a value", /локальную переменную/],
  ["TypeError: 'int' object is not callable", /Круглые скобки/],
  ["TypeError: 'str' object is not callable", /Круглые скобки/],
  ["TypeError: 'list' object is not callable", /Круглые скобки/],
  ["TypeError: 'int' object is not subscriptable", /Квадратные скобки/],
  ["RecursionError: maximum recursion depth exceeded", /условие остановки/],
  ["ModuleNotFoundError: No module named 'teaching_missing_module'", /имя в import/],
  ['TypeError: can only concatenate list (not "int") to list', /append\(\)/],
  ["TypeError: unsupported operand type(s) for +: 'int' and 'list'", /append\(\)/],
  ["TypeError: unsupported operand type(s) for +: 'list' and 'int'", /append\(\)/],
  ["TypeError: 'tuple' object does not support item assignment", /новый кортеж/],
  ["TypeError: 'str' object does not support item assignment", /новую строку/],
  ["IndexError: list assignment index out of range", /заменяет существующий элемент/],
  ["TypeError: f() got an unexpected keyword argument 'scores'", /именованного параметра/],
  ["TypeError: 'descend' is an invalid keyword argument for sort()", /именованного параметра/]
];

const existingCases = [
  ['IndentationError: expected an indented block', /сдвигаются на 4 пробела/],
  ["expected ':' (<unknown>, line 1)", /нужно двоеточие/],
  ["'(' was never closed (<unknown>, line 1)", /Проверь, что каждая открывающая скобка/],
  ["NameError: name 'total' is not defined", /Python не знает имя `total`/],
  ["TypeError: f() missing 1 required positional argument: 'x'", /передано меньше аргументов/],
  ["TypeError: f() takes 1 positional argument but 2 were given", /передано больше аргументов/],
  ["TypeError: unsupported operand type(s) for +: 'NoneType' and 'int'", /нужно вернуть его через return/],
  ['TypeError: can only concatenate str (not "int") to str', /Строку и число нельзя сложить/],
  ['ZeroDivisionError: division by zero', /Деление на ноль/],
  ['IndexError: list index out of range', /Индексы начинаются с 0/],
  ["KeyError: 'name'", /Такого ключа нет в словаре/],
  ["ValueError: invalid literal for int() with base 10: 'abc'", /Строку нельзя превратить в число/],
  ["AttributeError: 'int' object has no attribute 'lower'", /нет этого метода или атрибута/],
  ['EOFError: EOF when reading a line', /строки ввода закончились/]
];

for (const [message, expected] of [...newCases, ...existingCases]) {
  test(message, () => {
    for (const [label, errors] of environments) {
      const traceback = `Traceback (most recent call last):\n  File "<student>", line 2\n${message}`;
      assert.match(errors.explain(traceback) ?? '', expected, label);
    }
  });
}

test('У неизвестной ошибки нет общего пояснения', () => {
  for (const [, errors] of environments) {
    assert.equal(errors.explain('RuntimeError: unknown'), null);
    assert.equal(errors.explain(null), null);
  }
});
