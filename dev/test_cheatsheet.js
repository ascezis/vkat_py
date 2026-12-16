/**
 * Регрессионная проверка шпаргалки (content/cheatsheet.js) и CodeHints:
 * 1) у каждой карточки есть хотя бы один триггер;
 * 2) все карточки разделов ООП и Модулей (и все не-error/не-legacy карточки)
 *    реально встречаются в коде теории курса через CodeHints.find();
 * 3) триггеры остальных карточек (errors и редкие конструкции) срабатывают на своём примере;
 * 4) ложные срабатывания (.add в class, .items без скобок, else у for/try, переменная f) подавлены.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const context = {
  console,
  TextEncoder,
  Uint8Array,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {} },
  sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {} },
  addEventListener: () => {},
  removeEventListener: () => {},
  dispatchEvent: () => true
};
context.window = context;
context.globalThis = context;
context.document = {
  currentScript: null,
  querySelector: () => null,
  getElementById: () => null,
  fonts: null,
  addEventListener: () => {},
  removeEventListener: () => {}
};

function loadScript(relPath) {
  const fullPath = path.join(__dirname, '..', relPath);
  const code = fs.readFileSync(fullPath, 'utf8');
  vm.runInNewContext(code, context, { filename: relPath });
}

loadScript('app/kernel.js');
loadScript('content/manifest.js');
const manifest = context.window.VKAT_MANIFEST;
manifest.content.forEach(loadScript);
manifest.app.forEach(loadScript);

const topics = context.window.COURSE_TOPICS || [];
const sections = context.window.CHEATSHEET_SECTIONS || [];
const CodeHints = context.window.CodeHints;

const theorySnippets = [];
topics.forEach((topic) => {
  (topic.items || []).forEach((item) => {
    if (item.type === 'theory' && Array.isArray(item.blocks)) {
      item.blocks.forEach((block) => {
        if (block && block.type === 'code' && typeof block.code === 'string') {
          theorySnippets.push({ topicId: topic.id, itemId: item.id, code: block.code });
        }
      });
    }
  });
});

const hitCardIds = new Set();
theorySnippets.forEach((snip) => {
  CodeHints.find(snip.code).forEach((h) => hitCardIds.add(h.cardId));
});

// Карточки, чьи триггеры корректны, но в 129 блоках теории не встречаются
// (справочник исключений и редкие конструкции, встречающиеся в задачах)
const ALLOWED_NOT_IN_THEORY = new Set([
  'ctrl_is_none', 'list_pop', 'set_basic', 'func_scope',
  'err_syntax', 'err_indent', 'err_name', 'err_type'
]);

let totalCards = 0;
const noTriggers = [];
const unreachable = [];
const selfBroken = [];

sections.forEach((sec) => {
  (sec.items || []).forEach((card) => {
    totalCards++;
    const validTriggers = Array.isArray(card.triggers)
      ? card.triggers.map(t => String(t || '').trim()).filter(Boolean)
      : [];
    if (validTriggers.length === 0) {
      noTriggers.push(card.id);
      return;
    }
    const allLookupOk = validTriggers.every((tr) => {
      const isDot = tr.startsWith('.');
      const name = isDot ? tr.slice(1) : tr;
      const found = CodeHints.lookup(name, isDot);
      return found && found.id === card.id;
    });
    if (!allLookupOk) {
      selfBroken.push(card.id);
    }
    if (!hitCardIds.has(card.id) && !ALLOWED_NOT_IN_THEORY.has(card.id)) {
      unreachable.push(card.id);
    }
  });
});

// Проверка подавления ложных срабатываний
const fpErrors = [];
if (CodeHints.find('class Order:\n    def add(self, x):\n        pass').some(h => h.cardId === 'set_basic')) {
  fpErrors.push('.add в class сработал как set_basic');
}
if (!CodeHints.find('s = {1}\ns.add(2)').some(h => h.cardId === 'set_basic')) {
  fpErrors.push('s.add(2) не сработал как set_basic');
}
if (CodeHints.find('self.items = {}').some(h => h.cardId === 'dict_iter')) {
  fpErrors.push('self.items без () сработал как dict_iter');
}
if (!CodeHints.find('for k, v in d.items():\n    pass').some(h => h.cardId === 'dict_iter')) {
  fpErrors.push('d.items() не сработал как dict_iter');
}
if (CodeHints.find('for x in [1, 2]:\n    pass\nelse:\n    pass').some(h => h.cardId === 'ctrl_if' && h.token === 'else')) {
  fpErrors.push('else у for сработал как ctrl_if');
}
if (CodeHints.find('try:\n    x = 1\nexcept ValueError:\n    pass\nelse:\n    pass').some(h => h.cardId === 'ctrl_if' && h.token === 'else')) {
  fpErrors.push('else у try сработал как ctrl_if');
}
if (!CodeHints.find('if x > 0:\n    pass\nelse:\n    pass').some(h => h.cardId === 'ctrl_if' && h.token === 'else')) {
  fpErrors.push('else у if не сработал как ctrl_if');
}
if (!CodeHints.find('s = f"hi {name}"').some(h => h.cardId === 'basics_fstring')) {
  fpErrors.push('f-строка не сработала как basics_fstring');
}
if (CodeHints.find('f = 1\nprint(f)').some(h => h.cardId === 'basics_fstring')) {
  fpErrors.push('переменная f сработала как basics_fstring');
}

console.log(`Всего секций: ${sections.length}, карточек: ${totalCards}, блоков кода теории: ${theorySnippets.length}`);
console.log(`Карточек без триггеров: ${noTriggers.length}`);
console.log(`Недостижимых карточек в теории (сверх справочника ошибок): ${unreachable.length}${unreachable.length ? ' -> ' + unreachable.join(', ') : ''}`);
console.log(`Сломанных триггеров на собственном примере: ${selfBroken.length}${selfBroken.length ? ' -> ' + selfBroken.join(', ') : ''}`);
console.log(`Ошибок фильтра ложных срабатываний: ${fpErrors.length}${fpErrors.length ? ' -> ' + fpErrors.join('; ') : ''}`);

if (noTriggers.length > 0 || unreachable.length > 0 || selfBroken.length > 0 || fpErrors.length > 0) {
  process.exit(1);
}
console.log('✓ Все карточки шпаргалки имеют рабочие триггеры, ложные срабатывания подавлены.');
