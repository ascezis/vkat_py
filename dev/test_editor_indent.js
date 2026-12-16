/**
 * Тесты общей функции сдвига блока (CodeIntelliSense.indentSelection),
 * проверки контекста комментариев/строк и подсветки ключевых слов/чисел.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const context = {
  console,
  window: null,
  globalThis: null,
  document: { addEventListener: () => {} }
};
context.window = context;
context.globalThis = context;

function load(relPath) {
  const code = fs.readFileSync(path.join(__dirname, '..', relPath), 'utf8');
  vm.runInNewContext(code, context, { filename: relPath });
}

load('app/kernel.js');
load('app/autocomplete.js');
load('app/highlighter.js');

const { indentSelection } = context.window.CodeIntelliSense;
const highlightCode = context.window.PythonHighlighter.highlightCode;

let passed = 0;
function test(name, fn) {
  fn();
  console.log(`  ✓ ${name}`);
  passed++;
}

// 1. Выделение целых строк: Tab и Shift+Tab
test('Выделение целых строк: Tab сдвигает все строки вправо на 4 пробела', () => {
  const src = 'a = 1\nb = 2\nc = 3';
  const res = indentSelection(src, 0, src.length, false);
  assert.strictEqual(res.value, '    a = 1\n    b = 2\n    c = 3');
  assert.strictEqual(res.selectionStart, 0);
  assert.strictEqual(res.selectionEnd, res.value.length);
});

test('Выделение целых строк: Shift+Tab снимает до 4 пробелов', () => {
  const src = '    a = 1\n  b = 2\n    c = 3';
  const res = indentSelection(src, 0, src.length, true);
  assert.strictEqual(res.value, 'a = 1\nb = 2\nc = 3');
});

// 2. Выделение с частичной первой и последней строкой
test('Частичное выделение первой и последней строки: сдвигаются обе строки целиком', () => {
  const src = 'alpha = 1\nbeta = 2\ngamma = 3';
  // Выделено от середины 'alpha' (3) до середины 'gamma' (21)
  const res = indentSelection(src, 3, 21, false);
  assert.strictEqual(res.value, '    alpha = 1\n    beta = 2\n    gamma = 3');
  assert.strictEqual(res.selectionStart, 7);
  assert.strictEqual(res.selectionEnd, 33);

  const back = indentSelection(res.value, res.selectionStart, res.selectionEnd, true);
  assert.strictEqual(back.value, src);
  assert.strictEqual(back.selectionStart, 3);
  assert.strictEqual(back.selectionEnd, 21);
});

// 3. Shift+Tab на строке без отступа
test('Shift+Tab на строке без отступа ничего не меняет', () => {
  const src = 'x = 1\ny = 2';
  const res = indentSelection(src, 0, 5, true);
  assert.strictEqual(res.value, src);
  assert.strictEqual(res.selectionStart, 0);
  assert.strictEqual(res.selectionEnd, 5);
});

// 4. Пустые строки внутри выделения
test('Пустые строки внутри выделения получают отступ при Tab', () => {
  const src = 'a = 1\n\nb = 2';
  const res = indentSelection(src, 0, src.length, false);
  assert.strictEqual(res.value, '    a = 1\n    \n    b = 2');
});

// 5. Курсор в начале строки (без выделения) и до ближайшей табуляции из 4 пробелов
test('Без выделения: Tab в начале строки ставит 4 пробела, в середине — до кратности 4', () => {
  const r0 = indentSelection('x = 1', 0, 0, false);
  assert.strictEqual(r0.value, '    x = 1');
  assert.strictEqual(r0.selectionStart, 4);
  assert.strictEqual(r0.selectionEnd, 4);

  const r2 = indentSelection('  x = 1', 2, 2, false);
  assert.strictEqual(r2.value, '    x = 1');
  assert.strictEqual(r2.selectionStart, 4);
  assert.strictEqual(r2.selectionEnd, 4);
});

// 6. Выделение до конца строки с \n не захватывает следующую строку
test('Выделение, оканчивающееся на \\n, не сдвигает следующую строку', () => {
  const src = 'a = 1\nb = 2\nc = 3';
  const res = indentSelection(src, 0, 6, false); // 'a = 1\n'
  assert.strictEqual(res.value, '    a = 1\nb = 2\nc = 3');
});

// 7. Подсветка raise, with, del и чисел 1_000_000, 0x1F, 1e3
test('Подсветка: raise, with, del подсвечиваются как ключевые слова', () => {
  const html = highlightCode('with open("a") as f:\n    del x\n    raise ValueError()', true);
  assert.ok(html.includes('<span class="hl-keyword">with</span>'), 'with');
  assert.ok(html.includes('<span class="hl-keyword">del</span>'), 'del');
  assert.ok(html.includes('<span class="hl-keyword-control">raise</span>'), 'raise');
});

test('Подсветка: числа 1_000_000, 0x1F, 1e3 подсвечиваются одним токеном', () => {
  const html = highlightCode('a = 1_000_000\nb = 0x1F\nc = 1e3\nd = 1.5e-2', true);
  assert.ok(html.includes('<span class="hl-number">1_000_000</span>'), '1_000_000');
  assert.ok(html.includes('<span class="hl-number">0x1F</span>'), '0x1F');
  assert.ok(html.includes('<span class="hl-number">1e3</span>'), '1e3');
  assert.ok(html.includes('<span class="hl-number">1.5e-2</span>'), '1.5e-2');
});

// 8. Контекст комментариев и строк в CodeIntelliSense
test('Автодополнение: isInsideCommentOrString распознаёт комментарии и строки', () => {
  const proto = context.window.CodeIntelliSense.prototype;
  assert.strictEqual(proto.isInsideCommentOrString('x = 1 # pr'), true);
  assert.strictEqual(proto.isInsideCommentOrString('s = "pr'), true);
  assert.strictEqual(proto.isInsideCommentOrString('s = "ok"\npr'), false);
  assert.strictEqual(proto.isInsideCommentOrString('# comment\npr'), false);
});

console.log(`\nИТОГ test_editor_indent: ${passed} пройдено, 0 ошибок.`);
