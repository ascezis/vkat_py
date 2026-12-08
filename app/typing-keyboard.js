/**
 * вкат.py — Компактная ANSI-клавиатура для тренажёра печати (TypingKeyboard).
 */

(function (window) {
  'use strict';

  const ROWS = [
    [
      { id: '`', main: '`', sub: '~' },
      { id: '1', main: '1', sub: '!' },
      { id: '2', main: '2', sub: '@' },
      { id: '3', main: '3', sub: '#' },
      { id: '4', main: '4', sub: '$' },
      { id: '5', main: '5', sub: '%' },
      { id: '6', main: '6', sub: '^' },
      { id: '7', main: '7', sub: '&' },
      { id: '8', main: '8', sub: '*' },
      { id: '9', main: '9', sub: '(' },
      { id: '0', main: '0', sub: ')' },
      { id: '-', main: '-', sub: '_' },
      { id: '=', main: '=', sub: '+' },
      { id: 'Backspace', main: 'bksp', cls: 'w-2' }
    ],
    [
      { id: 'Tab', main: 'tab', cls: 'w-15' },
      { id: 'q', main: 'q' }, { id: 'w', main: 'w' }, { id: 'e', main: 'e' },
      { id: 'r', main: 'r' }, { id: 't', main: 't' }, { id: 'y', main: 'y' },
      { id: 'u', main: 'u' }, { id: 'i', main: 'i' }, { id: 'o', main: 'o' },
      { id: 'p', main: 'p' },
      { id: '[', main: '[', sub: '{' },
      { id: ']', main: ']', sub: '}' },
      { id: '\\', main: '\\', sub: '|', cls: 'w-15' }
    ],
    [
      { id: 'Caps', main: 'caps', cls: 'w-175' },
      { id: 'a', main: 'a' }, { id: 's', main: 's' }, { id: 'd', main: 'd' },
      { id: 'f', main: 'f' }, { id: 'g', main: 'g' }, { id: 'h', main: 'h' },
      { id: 'j', main: 'j' }, { id: 'k', main: 'k' }, { id: 'l', main: 'l' },
      { id: ';', main: ';', sub: ':' },
      { id: "'", main: "'", sub: '"' },
      { id: 'Enter', main: 'enter', cls: 'w-225' }
    ],
    [
      { id: 'ShiftL', main: 'shift', cls: 'w-225', isShift: true },
      { id: 'z', main: 'z' }, { id: 'x', main: 'x' }, { id: 'c', main: 'c' },
      { id: 'v', main: 'v' }, { id: 'b', main: 'b' }, { id: 'n', main: 'n' },
      { id: 'm', main: 'm' },
      { id: ',', main: ',', sub: '<' },
      { id: '.', main: '.', sub: '>' },
      { id: '/', main: '/', sub: '?' },
      { id: 'ShiftR', main: 'shift', cls: 'w-275', isShift: true }
    ],
    [
      { id: 'Ctrl', main: 'ctrl', cls: 'w-15' },
      { id: 'Alt', main: 'alt', cls: 'w-15' },
      { id: 'Space', main: 'space', cls: 'w-space' },
      { id: 'AltR', main: 'alt', cls: 'w-15' },
      { id: 'CtrlR', main: 'ctrl', cls: 'w-15' }
    ]
  ];

  function createKeyboard(container) {
    /** @type {Map<string, HTMLElement>} */
    const keyMap = new Map();
    /** @type {HTMLElement[]} */
    const shiftEls = [];
    let flashTimer = /** @type {any} */ (null);
    let lastFlashedEl = /** @type {HTMLElement|null} */ (null);

    function render() {
      if (!container) return;
      container.innerHTML = '';
      keyMap.clear();
      shiftEls.length = 0;

      const wrap = document.createElement('div');
      wrap.className = 'keyboard-rows';

      ROWS.forEach(row => {
        const rowEl = document.createElement('div');
        rowEl.className = 'kb-row';

        row.forEach(def => {
          const el = document.createElement('div');
          el.className = 'kb-key' + (def.cls ? ' ' + def.cls : '');
          if (def.sub) {
            const sub = document.createElement('span');
            sub.className = 'kb-key-sub';
            sub.textContent = def.sub;
            el.appendChild(sub);
          }
          const main = document.createElement('span');
          main.className = 'kb-key-main';
          main.textContent = def.main;
          el.appendChild(main);

          keyMap.set(def.id, el);
          if (def.isShift) shiftEls.push(el);
          rowEl.appendChild(el);
        });

        wrap.appendChild(rowEl);
      });

      container.appendChild(wrap);
    }

    function highlight(hint, canTabIndent) {
      keyMap.forEach(el => {
        el.classList.remove('is-target', 'is-shift-target');
      });
      if (!hint) return;

      const targetId = canTabIndent && hint.keyId === 'Space' ? 'Tab' : hint.keyId;
      if (targetId && keyMap.has(targetId)) {
        keyMap.get(targetId).classList.add('is-target');
      }
      if (hint.shift) {
        shiftEls.forEach(el => el.classList.add('is-shift-target'));
      }
    }

    function flashPress(actualChar) {
      if (!actualChar) return;
      const mapped = (window.TypingEngine && window.TypingEngine.RU_TO_EN[actualChar]) || actualChar;
      const hint = window.TypingEngine ? window.TypingEngine.describeExpectedKey(mapped) : null;
      const el = hint && hint.keyId ? keyMap.get(hint.keyId) : null;
      if (!el) return;

      el.classList.remove('is-press');
      void el.offsetWidth;
      el.classList.add('is-press');
      setTimeout(() => el.classList.remove('is-press'), 80);
    }

    function flashError(actualChar) {
      if (!actualChar) return;
      const mapped = (window.TypingEngine && window.TypingEngine.RU_TO_EN[actualChar]) || actualChar;
      const hint = window.TypingEngine ? window.TypingEngine.describeExpectedKey(mapped) : null;
      const el = hint && hint.keyId ? keyMap.get(hint.keyId) : null;
      if (!el) return;

      if (lastFlashedEl) lastFlashedEl.classList.remove('is-flash-err');
      if (flashTimer) clearTimeout(flashTimer);

      el.classList.add('is-flash-err');
      lastFlashedEl = el;
      flashTimer = setTimeout(() => {
        el.classList.remove('is-flash-err');
        lastFlashedEl = null;
      }, 220);
    }

    render();

    return {
      highlight,
      flashPress,
      flashError
    };
  }

  window.TypingKeyboard = {
    create: createKeyboard
  };

  window.Vkat.define('typingKeyboard', window.TypingKeyboard);
})(typeof window !== 'undefined' ? window : globalThis);
