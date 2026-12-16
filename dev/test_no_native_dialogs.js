/**
 * Проверка H2:
 * 1) в app/*.js и index.html нет нативных вызовов alert(...) / confirm(...) вне строк и комментариев;
 * 2) app/modals.js экспортирует VkatModals.alert / VkatModals.confirm, поддерживает Enter / Esc / отмену и возвращает фокус.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const root = path.join(__dirname, '..');

/**
 * Удаляет JS-комментарии и строковые литералы для точного поиска нативных вызовов alert(/confirm(.
 * Не трогает .alert( / .confirm(, так как проверяет отсутствие точки перед идентификатором.
 */
function stripJsStringsAndComments(src) {
  return src.replace(
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|`(?:\\.|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g,
    ' '
  );
}

let passed = 0;
function test(name, fn) {
  fn();
  console.log(`  ✓ ${name}`);
  passed++;
}

async function main() {
  test('В app/*.js нет нативных вызовов alert() и confirm()', () => {
    const appDir = path.join(root, 'app');
    const files = fs.readdirSync(appDir).filter(f => f.endsWith('.js'));
    const offenders = [];
    for (const f of files) {
      const code = stripJsStringsAndComments(fs.readFileSync(path.join(appDir, f), 'utf8'));
      const lines = code.split('\n');
      lines.forEach((line, idx) => {
        // Разрешены только методы модулей (modals.alert / modals.confirm) и объявления функций
        const re = /(?:^|[^.\w$])(?:window\s*\.\s*)?(alert|confirm)\s*\(/g;
        let m;
        while ((m = re.exec(line)) !== null) {
          offenders.push(`${f}:${idx + 1}: ${m[0].trim()}`);
        }
      });
    }
    assert.deepStrictEqual(offenders, [], 'Найдены нативные диалоги: ' + offenders.join(', '));
  });

  test('В index.html нет нативных вызовов alert() и confirm()', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    // Исключаем встроенный Python-скрипт и HTML-комментарии
    const withoutPython = html.replace(/<script\s+id=["']vkat-checker-python["'][\s\S]*?<\/script>/gi, '');
    const stripped = stripJsStringsAndComments(withoutPython.replace(/<!--[\s\S]*?-->/g, ''));
    const m = stripped.match(/(?:^|[^.\w$])(?:window\s*\.\s*)?(alert|confirm)\s*\(/g);
    assert.strictEqual(m, null, 'Найдены нативные диалоги в index.html: ' + (m || []).join(', '));
  });

  // Поведенческие проверки app/modals.js в изолированном VM-окружении
  const listeners = new Map();
  let focusedEl = null;
  function makeEl(id) {
    const elListeners = new Map();
    return {
      id,
      style: { display: 'none' },
      textContent: '',
      attrs: {},
      setAttribute(k, v) { this.attrs[k] = v; },
      focus() { focusedEl = this; },
      addEventListener(t, fn) {
        if (!elListeners.has(t)) elListeners.set(t, []);
        elListeners.get(t).push(fn);
      },
      _click() { (elListeners.get('click') || []).forEach(fn => fn({ target: this })); }
    };
  }
  const els = new Map();
  ['modal-dialog', 'modal-dialog-title', 'modal-dialog-message', 'btn-modal-dialog-x', 'btn-modal-dialog-cancel', 'btn-modal-dialog-ok']
    .forEach(id => els.set(id, makeEl(id)));

  const triggerBtn = makeEl('trigger-btn');
  focusedEl = triggerBtn;

  const ctx = {
    console,
    setTimeout,
    HTMLElement: function HTMLElement() {},
    window: null,
    document: {
      getElementById: id => els.get(id) || null,
      contains: () => true,
      get activeElement() { return focusedEl; },
      addEventListener(t, fn, cap) {
        const key = `${t}:${Boolean(cap)}`;
        if (!listeners.has(key)) listeners.set(key, []);
        listeners.get(key).push(fn);
      },
      removeEventListener(t, fn, cap) {
        const key = `${t}:${Boolean(cap)}`;
        if (listeners.has(key)) listeners.set(key, listeners.get(key).filter(f => f !== fn));
      }
    }
  };
  // Чтобы returnFocusEl instanceof HTMLElement сработал
  Object.setPrototypeOf(triggerBtn, ctx.HTMLElement.prototype);
  els.forEach(e => Object.setPrototypeOf(e, ctx.HTMLElement.prototype));
  ctx.window = ctx;

  vm.runInNewContext(fs.readFileSync(path.join(root, 'app/kernel.js'), 'utf8'), ctx);
  vm.runInNewContext(fs.readFileSync(path.join(root, 'app/modals.js'), 'utf8'), ctx);

  const modals = ctx.window.Vkat.get('modals');

  // alert + Esc + возврат фокуса
  focusedEl = triggerBtn;
  const pAlert = modals.alert('Тест сообщения');
  assert.strictEqual(els.get('modal-dialog').style.display, 'flex');
  assert.strictEqual(els.get('btn-modal-dialog-cancel').style.display, 'none');
  assert.strictEqual(focusedEl, els.get('btn-modal-dialog-ok'));
  (listeners.get('keydown:true') || []).slice().forEach(fn => fn({ key: 'Escape', preventDefault() {}, stopPropagation() {} }));
  await pAlert;
  assert.strictEqual(els.get('modal-dialog').style.display, 'none');
  assert.strictEqual(focusedEl, triggerBtn, 'фокус должен вернуться после alert');
  console.log('  ✓ VkatModals.alert открывается, закрывается по Esc и возвращает фокус');
  passed++;

  // confirm + Enter (keydown + keyup) -> true
  focusedEl = triggerBtn;
  const pConfirmYes = modals.confirm('Удалить тест?');
  assert.strictEqual(els.get('btn-modal-dialog-cancel').style.display, 'inline-block');
  (listeners.get('keydown:true') || []).slice().forEach(fn => fn({ key: 'Enter', preventDefault() {}, stopPropagation() {} }));
  (listeners.get('keyup:true') || []).slice().forEach(fn => fn({ key: 'Enter', preventDefault() {}, stopPropagation() {} }));
  const yes = await pConfirmYes;
  assert.strictEqual(yes, true);
  assert.strictEqual(focusedEl, triggerBtn);
  console.log('  ✓ VkatModals.confirm подтверждается по Enter (true) и возвращает фокус');
  passed++;

  // confirm + кнопка Отмена -> false
  focusedEl = triggerBtn;
  const pConfirmNo = modals.confirm('Отменить?');
  els.get('btn-modal-dialog-cancel')._click();
  const no = await pConfirmNo;
  assert.strictEqual(no, false);
  assert.strictEqual(focusedEl, triggerBtn);
  console.log('  ✓ VkatModals.confirm отменяется кнопкой «Отмена» (false) и возвращает фокус');
  passed++;

  console.log(`\nИТОГ test_no_native_dialogs: ${passed} пройдено, 0 ошибок.`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
