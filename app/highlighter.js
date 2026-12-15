/**
 * вкат.py — Модуль подсветки синтаксиса Python (тема VS Code Dark+)
 */

(function (window) {
  'use strict';

  // Ключевые слова Python
  const CONTROL_KEYWORDS = new Set([
    'if', 'elif', 'else', 'for', 'while', 'return', 'break', 'continue', 'pass', 'try', 'except', 'finally', 'raise', 'yield'
  ]);

  const OTHER_KEYWORDS = new Set([
    'def', 'class', 'import', 'from', 'as', 'in', 'is', 'not', 'and', 'or', 'lambda', 'global', 'nonlocal', 'assert', 'with', 'del'
  ]);

  const BUILTIN_FUNCS = new Set([
    'print', 'range', 'len', 'int', 'str', 'float', 'bool', 'list', 'dict', 'set', 'tuple',
    'input', 'append', 'upper', 'lower', 'replace', 'strip', 'split', 'join', 'sum', 'min', 'max', 'abs', 'round'
  ]);

  const CONSTANTS = new Set([
    'True', 'False', 'None'
  ]);

  function escapeHtml(text) {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /**
   * Ищет парную закрывающую '}' для интерполяции f-строки и начало формат-спеки (!r / :.2f)
   */
  function findFStringExprEnd(inner, openIdx) {
    let braceDepth = 1;
    let parenDepth = 0;
    let bracketDepth = 0;
    let inQuote = null;
    let specIdx = null;

    for (let j = openIdx + 1; j < inner.length; j++) {
      const ch = inner[j];
      if (inQuote) {
        if (ch === '\\') {
          j++;
          continue;
        }
        if (ch === inQuote) {
          inQuote = null;
        }
        continue;
      }

      if (ch === '"' || ch === "'") {
        inQuote = ch;
        continue;
      }
      if (ch === '(') {
        parenDepth++;
      } else if (ch === ')' && parenDepth > 0) {
        parenDepth--;
      } else if (ch === '[') {
        bracketDepth++;
      } else if (ch === ']' && bracketDepth > 0) {
        bracketDepth--;
      } else if (ch === '{') {
        braceDepth++;
      } else if (ch === '}') {
        braceDepth--;
        if (braceDepth === 0) {
          return { closeIdx: j, specIdx };
        }
      } else if (braceDepth === 1 && parenDepth === 0 && bracketDepth === 0 && specIdx === null) {
        if (ch === '!' && /^![rsa](?:[:}])/.test(inner.slice(j))) {
          specIdx = j;
        } else if (ch === ':' && inner[j + 1] !== '=') {
          specIdx = j;
        }
      }
    }

    return null;
  }

  /**
   * Подсветка f-строки с разбором выражений внутри { ... } и экранированных {{ / }}
   */
  function highlightFString(prefix, quote, inner) {
    const isRaw = /r/i.test(prefix);
    let out = `<span class="hl-fstring-prefix">${escapeHtml(prefix)}</span>` +
              `<span class="hl-string">${escapeHtml(quote)}</span>`;
    let literalBuf = '';

    function flushLiteral() {
      if (literalBuf) {
        out += `<span class="hl-string">${escapeHtml(literalBuf)}</span>`;
        literalBuf = '';
      }
    }

    for (let i = 0; i < inner.length; i++) {
      const ch = inner[i];
      if (!isRaw && ch === '\\' && i + 1 < inner.length) {
        literalBuf += ch + inner[i + 1];
        i++;
        continue;
      }
      if (ch === '{' && inner[i + 1] === '{') {
        literalBuf += '{{';
        i++;
        continue;
      }
      if (ch === '}' && inner[i + 1] === '}') {
        literalBuf += '}}';
        i++;
        continue;
      }
      if (ch === '{') {
        const exprEnd = findFStringExprEnd(inner, i);
        if (exprEnd) {
          flushLiteral();
          const splitAt = exprEnd.specIdx !== null ? exprEnd.specIdx : exprEnd.closeIdx;
          const exprCode = inner.slice(i + 1, splitAt);
          const specText = exprEnd.specIdx !== null ? inner.slice(exprEnd.specIdx, exprEnd.closeIdx) : '';

          out += '<span class="hl-fstring-brace">{</span>';
          if (exprCode) {
            out += highlightPython(exprCode, true);
          }
          if (specText) {
            out += `<span class="hl-fstring-spec">${escapeHtml(specText)}</span>`;
          }
          out += '<span class="hl-fstring-brace">}</span>';
          i = exprEnd.closeIdx;
          continue;
        }
      }
      literalBuf += ch;
    }

    flushLiteral();
    out += `<span class="hl-string">${escapeHtml(quote)}</span>`;
    return out;
  }

  /**
   * Токенизатор Python с точными регулярными выражениями
   */
  function highlightPython(code, isEmbedded) {
    if (!code) return '';

    // Регулярное выражение токенов Python:
    // 1: Комментарии: #...
    // 2: Тройные строки: """...""" или '''...''' (с опциональным префиксом f/r/b/u)
    // 3: Обычные строки: "..." или '...' (с опциональным префиксом f/r/b/u)
    // 4: Числа: 123, 3.14, 1_000_000, 0x1F, 0b101, 0o77, 1e3, 1.5e-2
    // 5: Идентификаторы: слова
    // 6: Операторы и пунктуация
    const tokenRegex = /(#.*$)|((?:[fF][rR]?|[rR][fF]|[rR][bB]|[bB][rR]|[rRuUbB])?(?:"""[\s\S]*?"""|'''[\s\S]*?'''))|((?:[fF][rR]?|[rR][fF]|[rR][bB]|[bB][rR]|[rRuUbB])?(?:"(?:\\.|[^"\n\\])*"|'(?:\\.|[^'\n\\])*'))|(\b0[xX][0-9a-fA-F_]+\b|\b0[bB][01_]+\b|\b0[oO][0-7_]+\b|\b\d[\d_]*(?:\.[\d_]*)?(?:[eE][+-]?\d[\d_]*)?\b|\.\d[\d_]*(?:[eE][+-]?\d[\d_]*)?\b)|(\b[a-zA-Z_]\w*\b)|([^\s\w#"'`]+)/gm;

    let html = '';
    let lastIndex = 0;
    let match;
    let importPart = '';

    while ((match = tokenRegex.exec(code)) !== null) {
      // Текст между токенами (пробелы, переносы строк)
      if (match.index > lastIndex) {
        const gap = code.substring(lastIndex, match.index);
        if (gap.includes('\n')) importPart = '';
        html += escapeHtml(gap);
      }

      const [full, comment, tripleStr, singleStr, num, ident, punct] = match;

      if (comment) {
        html += `<span class="hl-comment">${escapeHtml(comment)}</span>`;
      } else if (tripleStr || singleStr) {
        const strVal = tripleStr || singleStr;
        const strMatch = strVal.match(/^([fFrRuUbB]{0,2})("""|'''|"|')([\s\S]*)(\2)$/);
        if (strMatch && /f/i.test(strMatch[1])) {
          html += highlightFString(strMatch[1], strMatch[2], strMatch[3]);
        } else if (strMatch && strMatch[1]) {
          html += `<span class="hl-fstring-prefix">${escapeHtml(strMatch[1])}</span><span class="hl-string">${escapeHtml(strVal.slice(strMatch[1].length))}</span>`;
        } else {
          html += `<span class="hl-string">${escapeHtml(strVal)}</span>`;
        }
      } else if (num) {
        html += `<span class="hl-number">${escapeHtml(num)}</span>`;
      } else if (ident) {
        if (CONTROL_KEYWORDS.has(ident)) {
          html += `<span class="hl-keyword-control">${escapeHtml(ident)}</span>`;
        } else if (OTHER_KEYWORDS.has(ident)) {
          html += `<span class="hl-keyword">${escapeHtml(ident)}</span>`;
          if (ident === 'from' && /(?:^|[\n;])[ \t]*$/.test(code.slice(0, match.index))) importPart = 'source';
          if (ident === 'import') importPart = importPart === 'source' ? 'member' : 'module';
        } else if (importPart) {
          const cls = importPart === 'member' ? 'hl-import-member' : 'hl-module';
          html += `<span class="${cls}">${escapeHtml(ident)}</span>`;
        } else if (CONSTANTS.has(ident)) {
          html += `<span class="hl-constant">${escapeHtml(ident)}</span>`;
        } else if (BUILTIN_FUNCS.has(ident)) {
          html += `<span class="hl-builtin">${escapeHtml(ident)}</span>`;
        } else {
          // Проверяем, не вызов ли это функции (следующий непробельный символ — '(')
          const rest = code.substring(tokenRegex.lastIndex);
          if (/^\s*\(/.test(rest)) {
            html += `<span class="hl-func-call">${escapeHtml(ident)}</span>`;
          } else {
            html += `<span class="hl-variable">${escapeHtml(ident)}</span>`;
          }
        }
      } else if (punct) {
        if (punct.includes(';')) importPart = '';
        html += `<span class="hl-punct">${escapeHtml(punct)}</span>`;
      }

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < code.length) {
      html += escapeHtml(code.substring(lastIndex));
    }

    // Если код заканчивается на перевод строки, добавляем невидимый символ для совпадения высоты
    if (!isEmbedded && code.endsWith('\n')) {
      html += '<br>';
    }

    return html;
  }

  class PythonHighlighter {
    constructor(textarea, highlightEl) {
      this.textarea = textarea;
      this.highlightEl = highlightEl;

      this.init();
    }

    init() {
      const update = () => this.update();
      this.textarea.addEventListener('input', update);
      this.textarea.addEventListener('scroll', () => this.syncScroll());

      // Первичная подсветка
      this.update();
    }

    update() {
      this.highlightEl.innerHTML = highlightPython(this.textarea.value);
      this.syncScroll();
    }

    syncScroll() {
      this.highlightEl.scrollTop = this.textarea.scrollTop;
      this.highlightEl.scrollLeft = this.textarea.scrollLeft;
      // Синхронизация номеров строк
      const lineNumEl = (this.textarea.parentElement ? this.textarea.parentElement.querySelector('.line-numbers, .life-line-numbers') : null) || document.getElementById('line-numbers');
      if (lineNumEl) {
        lineNumEl.scrollTop = this.textarea.scrollTop;
      }
    }
  }

  window.PythonHighlighter = PythonHighlighter;
  window.PythonHighlighter.highlightCode = highlightPython;

  window.Vkat.define('highlighter', window.PythonHighlighter);
})(window);
