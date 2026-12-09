/**
 * вкат.py — Движок клавиатурного тренажёра (TypingEngine, без DOM).
 *
 * Отвечает за:
 *   - посимвольную машину состояний (pending / ok / fixed / err / autoclosed);
 *   - автозакрытие парных скобок и кавычек (autoPairs + безопасный type-over);
 *   - детектор русской раскладки (RU -> EN) при наборе ASCII-кода;
 *   - обработку Tab на отступах (до 4 пробелов) и Enter на переносах строки;
 *   - расчёт CPM, WPM, точности и карты промахов за раунд.
 */

(function (window) {
  'use strict';

  const RU_TO_EN = {
    'й': 'q', 'ц': 'w', 'у': 'e', 'к': 'r', 'е': 't', 'н': 'y', 'г': 'u',
    'ш': 'i', 'щ': 'o', 'з': 'p', 'х': '[', 'ъ': ']', 'ф': 'a', 'ы': 's',
    'в': 'd', 'а': 'f', 'п': 'g', 'р': 'h', 'о': 'j', 'л': 'k', 'д': 'l',
    'ж': ';', 'э': "'", 'я': 'z', 'ч': 'x', 'с': 'c', 'м': 'v', 'и': 'b',
    'т': 'n', 'ь': 'm', 'б': ',', 'ю': '.', 'ё': '`',
    'Й': 'Q', 'Ц': 'W', 'У': 'E', 'К': 'R', 'Е': 'T', 'Н': 'Y', 'Г': 'U',
    'Ш': 'I', 'Щ': 'O', 'З': 'P', 'Х': '{', 'Ъ': '}', 'Ф': 'A', 'Ы': 'S',
    'В': 'D', 'А': 'F', 'П': 'G', 'Р': 'H', 'О': 'J', 'Л': 'K', 'Д': 'L',
    'Ж': ':', 'Э': '"', 'Я': 'Z', 'Ч': 'X', 'С': 'C', 'М': 'V', 'И': 'B',
    'Т': 'N', 'Ь': 'M', 'Б': '<', 'Ю': '>', 'Ё': '~', '№': '#'
  };

  const SHIFTED_MAP = {
    '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6',
    '&': '7', '*': '8', '(': '9', ')': '0', '_': '-', '+': '=',
    '{': '[', '}': ']', '|': '\\', ':': ';', '"': "'", '<': ',',
    '>': '.', '?': '/', '~': '`'
  };

  const BRACKET_PAIRS = {
    '(': ')',
    '[': ']',
    '{': '}'
  };

  const QUOTE_CHARS = {
    '"': true,
    "'": true
  };

  function isAsciiPrintable(ch) {
    if (!ch || ch.length !== 1) return false;
    const code = ch.charCodeAt(0);
    return code >= 32 && code <= 126;
  }

  function isCyrillic(ch) {
    return /[\u0400-\u04FF]/.test(ch);
  }

  function describeExpectedKey(ch) {
    if (ch === undefined || ch === null) {
      return { keyId: null, shift: false, label: 'готово', displayChar: '' };
    }
    if (ch === '\n') {
      return { keyId: 'Enter', shift: false, label: 'Enter', displayChar: '↵' };
    }
    if (ch === ' ') {
      return { keyId: 'Space', shift: false, label: 'Space', displayChar: 'пробел' };
    }
    if (ch === '\t') {
      return { keyId: 'Tab', shift: false, label: 'Tab', displayChar: 'tab' };
    }
    if (SHIFTED_MAP[ch]) {
      const base = SHIFTED_MAP[ch];
      return {
        keyId: base,
        shift: true,
        label: 'Shift + ' + base,
        displayChar: ch
      };
    }
    if (ch >= 'A' && ch <= 'Z') {
      return {
        keyId: ch.toLowerCase(),
        shift: true,
        label: 'Shift + ' + ch.toLowerCase(),
        displayChar: ch
      };
    }
    return {
      keyId: ch,
      shift: false,
      label: ch,
      displayChar: ch
    };
  }

  function formatCharToken(ch) {
    if (ch === ' ') return 'пробел';
    if (ch === '\n') return 'Enter';
    if (ch === '\t') return 'Tab';
    return ch;
  }

  function createSession(options) {
    const opts = Object.assign({
      strictMode: true,
      tabAsSpaces: true,
      autoPairs: true
    }, options || {});

    const state = {
      snippet: /** @type {any} */ (null),
      chars: /** @type {any[]} */ ([]),
      pos: 0,
      startedAt: /** @type {number|null} */ (null),
      finishedAt: /** @type {number|null} */ (null),
      rawKeystrokes: 0,
      correctKeystrokes: 0,
      errorKeystrokes: 0,
      layoutErrors: 0,
      completedSnippets: 0,
      missedChars: /** @type {Record<string, number>} */ (Object.create(null)),
      seenChars: /** @type {Record<string, number>} */ (Object.create(null)),
      lastError: /** @type {any} */ (null),
      lastMissPos: -1,
      typeOverQueue: /** @type {string[]} */ ([])
    };

    function loadSnippet(snippet) {
      const normalized = String((snippet && snippet.code) || '').replace(/\r\n/g, '\n');
      state.snippet = snippet;
      state.chars = [];
      for (let i = 0; i < normalized.length; i++) {
        state.chars.push({
          expected: normalized[i],
          state: 'pending',
          hadError: false,
          pairedWith: -1
        });
      }
      state.pos = 0;
      state.lastError = null;
      state.lastMissPos = -1;
      state.typeOverQueue = [];
    }

    function ensureStarted(now) {
      if (state.startedAt === null) {
        state.startedAt = now || Date.now();
      }
    }

    function recordSeen(expected) {
      state.seenChars[expected] = (state.seenChars[expected] || 0) + 1;
    }

    function recordMiss(expected, actual) {
      state.errorKeystrokes += 1;
      state.missedChars[expected] = (state.missedChars[expected] || 0) + 1;
      const layoutMismatch = isAsciiPrintable(expected) && isCyrillic(actual) && Boolean(RU_TO_EN[actual]);
      if (layoutMismatch) {
        state.layoutErrors += 1;
      }
      state.lastError = {
        expected,
        actual,
        layoutMismatch,
        ts: Date.now()
      };
      return layoutMismatch;
    }

    function findMatchingCloseIndex(openIdx) {
      const openChar = state.chars[openIdx].expected;
      if (BRACKET_PAIRS[openChar]) {
        const closeChar = BRACKET_PAIRS[openChar];
        let depth = 1;
        let quote = null;
        for (let i = openIdx + 1; i < state.chars.length; i++) {
          const c = state.chars[i].expected;
          if (quote) {
            if (c === '\\') {
              i += 1;
              continue;
            }
            if (c === quote || c === '\n') quote = null;
            continue;
          }
          if (QUOTE_CHARS[c]) {
            quote = c;
            continue;
          }
          if (c === openChar) depth += 1;
          else if (c === closeChar) {
            depth -= 1;
            if (depth === 0) return i;
          }
        }
        return -1;
      }

      if (QUOTE_CHARS[openChar]) {
        const prev = openIdx > 0 ? state.chars[openIdx - 1].expected : '';
        const isStringPrefix = openChar === '"' || openChar === "'"
          ? (prev === 'f' || prev === 'r' || prev === 'b' || prev === 'u' || prev === 'F' || prev === 'R') &&
            (openIdx < 2 || !/[A-Za-z0-9_]/.test(state.chars[openIdx - 2].expected))
          : false;
        if (prev && /[A-Za-z0-9_]/.test(prev) && !isStringPrefix) {
          return -1;
        }

        let braceDepth = 0;
        const isFString = prev === 'f' || prev === 'F';
        for (let i = openIdx + 1; i < state.chars.length; i++) {
          const c = state.chars[i].expected;
          if (c === '\n') return -1;
          if (c === '\\') {
            i += 1;
            continue;
          }
          if (isFString) {
            if (c === '{') { braceDepth += 1; continue; }
            if (c === '}' && braceDepth > 0) { braceDepth -= 1; continue; }
          }
          if (braceDepth === 0 && c === openChar && state.chars[i].state === 'pending') {
            return i;
          }
        }
      }
      return -1;
    }

    function tryMarkAutoPair(openIdx) {
      if (!opts.autoPairs) return;
      const openChar = state.chars[openIdx].expected;
      if (!BRACKET_PAIRS[openChar] && !QUOTE_CHARS[openChar]) return;
      if (state.chars[openIdx].pairedWith !== -1) return;

      const closeIdx = findMatchingCloseIndex(openIdx);
      if (closeIdx > openIdx && state.chars[closeIdx].state === 'pending') {
        state.chars[closeIdx].state = 'autoclosed';
        state.chars[closeIdx].pairedWith = openIdx;
        state.chars[openIdx].pairedWith = closeIdx;
      }
    }

    function skipAutoClosedAhead() {
      while (
        state.pos < state.chars.length &&
        state.chars[state.pos].state === 'autoclosed'
      ) {
        const cell = state.chars[state.pos];
        cell.state = 'ok';
        state.typeOverQueue.push(cell.expected);
        if (state.typeOverQueue.length > 4) state.typeOverQueue.shift();
        state.pos += 1;
      }
    }

    function isAtIndentSpaces() {
      if (state.pos >= state.chars.length) return false;
      if (state.chars[state.pos].expected !== ' ') return false;
      let lineStart = state.pos;
      while (lineStart > 0 && state.chars[lineStart - 1].expected !== '\n') {
        lineStart -= 1;
      }
      for (let i = lineStart; i < state.pos; i++) {
        if (state.chars[i].expected !== ' ') return false;
      }
      return true;
    }

    function countLeadingSpacesAhead() {
      let count = 0;
      while (
        count < 4 &&
        state.pos + count < state.chars.length &&
        state.chars[state.pos + count].expected === ' '
      ) {
        count += 1;
      }
      return count;
    }

    function hasOpenErrors() {
      for (let i = 0; i < state.chars.length; i++) {
        if (state.chars[i].state === 'err') return true;
      }
      return false;
    }

    function isSnippetDone() {
      if (!state.chars.length) return false;
      return state.pos >= state.chars.length && !hasOpenErrors();
    }

    function handleChar(actualChar, now) {
      if (!state.chars.length) {
        return { accepted: false, snippetDone: false };
      }

      if (
        opts.autoPairs &&
        state.typeOverQueue.length > 0 &&
        state.typeOverQueue[0] === actualChar &&
        (state.pos >= state.chars.length || state.chars[state.pos].expected !== actualChar)
      ) {
        state.typeOverQueue.shift();
        state.lastError = null;
        return {
          accepted: true,
          correct: true,
          typeOver: true,
          layoutMismatch: false,
          snippetDone: false
        };
      }

      if (state.pos >= state.chars.length) {
        return { accepted: false, snippetDone: isSnippetDone() };
      }

      ensureStarted(now);
      state.typeOverQueue = [];
      const cellIdx = state.pos;
      const cell = state.chars[cellIdx];
      const expected = cell.expected;

      // Анти-спам: если в строгом режиме ученик жмёт ту же ошибочную клавишу
      // подряд на одной и той же позиции — не накручиваем счётчик ошибок.
      if (
        opts.strictMode &&
        actualChar !== expected &&
        state.lastMissPos === cellIdx &&
        state.lastError &&
        state.lastError.actual === actualChar
      ) {
        return {
          accepted: false,
          correct: false,
          spamIgnored: true,
          layoutMismatch: state.lastError.layoutMismatch,
          snippetDone: false
        };
      }

      state.rawKeystrokes += 1;
      recordSeen(expected);

      if (actualChar === expected) {
        cell.state = cell.hadError ? 'fixed' : 'ok';
        state.correctKeystrokes += 1;
        tryMarkAutoPair(cellIdx);
        state.pos += 1;
        skipAutoClosedAhead();
        state.lastError = null;
        state.lastMissPos = -1;
        const done = isSnippetDone();
        if (done) state.completedSnippets += 1;
        return {
          accepted: true,
          correct: true,
          layoutMismatch: false,
          snippetDone: done
        };
      }

      cell.hadError = true;
      state.lastMissPos = cellIdx;
      const layoutMismatch = recordMiss(expected, actualChar);
      if (opts.strictMode) {
        cell.state = 'err';
        return {
          accepted: false,
          correct: false,
          layoutMismatch,
          snippetDone: false
        };
      }

      cell.state = 'err';
      state.pos += 1;
      skipAutoClosedAhead();
      const done = isSnippetDone();
      if (done) state.completedSnippets += 1;
      return {
        accepted: true,
        correct: false,
        layoutMismatch,
        snippetDone: done
      };
    }

    function handleTab(now) {
      if (!state.chars.length || state.pos >= state.chars.length) {
        return { accepted: false, snippetDone: false };
      }
      const expected = state.chars[state.pos].expected;
      if (expected === '\t') {
        return handleChar('\t', now);
      }
      if (opts.tabAsSpaces && isAtIndentSpaces()) {
        const spaces = countLeadingSpacesAhead();
        if (spaces > 0) {
          ensureStarted(now);
          state.typeOverQueue = [];
          state.rawKeystrokes += 1;
          for (let i = 0; i < spaces; i++) {
            const cell = state.chars[state.pos];
            recordSeen(' ');
            cell.state = cell.hadError ? 'fixed' : 'ok';
            state.correctKeystrokes += 1;
            state.pos += 1;
          }
          skipAutoClosedAhead();
          state.lastError = null;
          const done = isSnippetDone();
          if (done) state.completedSnippets += 1;
          return {
            accepted: true,
            correct: true,
            layoutMismatch: false,
            tabSpaces: spaces,
            snippetDone: done
          };
        }
      }
      return handleChar('\t', now);
    }

    function handleEnter(now) {
      return handleChar('\n', now);
    }

    function handleBackspace() {
      if (!state.chars.length) return false;
      state.typeOverQueue = [];
      if (opts.strictMode) {
        if (state.pos < state.chars.length && state.chars[state.pos].state === 'err') {
          state.chars[state.pos].state = 'pending';
          state.lastError = null;
          return true;
        }
        return false;
      }
      if (state.pos <= 0) return false;
      state.pos -= 1;
      const cell = state.chars[state.pos];
      if (cell.pairedWith > state.pos && state.chars[cell.pairedWith]) {
        const pair = state.chars[cell.pairedWith];
        if (pair.state === 'autoclosed') pair.state = 'pending';
        pair.pairedWith = -1;
        cell.pairedWith = -1;
      }
      cell.state = 'pending';
      state.lastError = null;
      return true;
    }

    function getMetrics(now) {
      const ts = state.finishedAt || now || Date.now();
      const elapsedMs = state.startedAt ? Math.max(0, ts - state.startedAt) : 0;
      const elapsedMin = elapsedMs / 60000;
      const cpm = elapsedMin >= 0.015 ? Math.round(state.correctKeystrokes / elapsedMin) : 0;
      const wpm = Math.round(cpm / 5);
      const accuracy = state.rawKeystrokes > 0
        ? Math.max(0, Math.round((state.correctKeystrokes / state.rawKeystrokes) * 100))
        : 100;
      const nextCell = state.pos < state.chars.length ? state.chars[state.pos] : null;
      const nextChar = nextCell ? nextCell.expected : null;
      const snippetProgress = state.chars.length > 0
        ? Math.min(1, state.pos / state.chars.length)
        : 0;

      return {
        cpm,
        wpm,
        accuracy,
        elapsedMs,
        rawKeystrokes: state.rawKeystrokes,
        correctKeystrokes: state.correctKeystrokes,
        errorKeystrokes: state.errorKeystrokes,
        layoutErrors: state.layoutErrors,
        completedSnippets: state.completedSnippets,
        snippetProgress,
        hasOpenErrors: hasOpenErrors(),
        nextChar,
        keyHint: describeExpectedKey(nextChar),
        lastError: state.lastError,
        canTabIndent: opts.tabAsSpaces && isAtIndentSpaces()
      };
    }

    function finish(now) {
      state.finishedAt = now || Date.now();
      const metrics = getMetrics(state.finishedAt);
      const topMissed = Object.keys(state.missedChars)
        .map(ch => ({ char: ch, label: formatCharToken(ch), count: state.missedChars[ch] }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);

      return Object.assign({}, metrics, {
        missedChars: Object.assign({}, state.missedChars),
        seenChars: Object.assign({}, state.seenChars),
        topMissed
      });
    }

    function setOptions(nextOpts) {
      if (!nextOpts) return;
      if (typeof nextOpts.strictMode === 'boolean') opts.strictMode = nextOpts.strictMode;
      if (typeof nextOpts.tabAsSpaces === 'boolean') opts.tabAsSpaces = nextOpts.tabAsSpaces;
      if (typeof nextOpts.autoPairs === 'boolean') opts.autoPairs = nextOpts.autoPairs;
    }

    return {
      loadSnippet,
      handleChar,
      handleTab,
      handleEnter,
      handleBackspace,
      getMetrics,
      finish,
      setOptions,
      getState: () => state
    };
  }

  window.TypingEngine = {
    RU_TO_EN,
    describeExpectedKey,
    formatCharToken,
    createSession
  };

  window.Vkat.define('typingEngine', window.TypingEngine);
})(typeof window !== 'undefined' ? window : globalThis);
