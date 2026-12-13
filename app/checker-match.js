/**
 * вкат.py — Общие чистые функции чекера
 *
 * Один источник для app/checker.js (fallback в главном потоке) и
 * app/checker-worker.js (основной режим): раньше lintCode, normalizeOutput
 * и fuzzyMatchOutputJS лежали в обоих файлах копиями, и их правили руками.
 *
 * Функции не трогают DOM и window, поэтому модуль грузится и манифестом
 * на главной странице, и importScripts в воркере.
 */

(function (root) {
  'use strict';

  /**
   * Слой 3: Лёгкий PEP8 линтер (не блокирует)
   */
  function lintCode(code, astVars, customTip) {
    const tips = [];
    const lines = code.split('\n');

    // Проверка табов
    if (code.includes('\t')) {
      tips.push('Используй 4 пробела для отступов вместо клавиши Tab (стандарт PEP8).');
    }

    // Проверка отступов (кратность 4)
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim().length === 0) continue;
      const leadingSpaces = line.search(/\S/);
      if (leadingSpaces > 0 && leadingSpaces % 4 !== 0) {
        tips.push(`В строке ${i + 1} размер отступа (${leadingSpaces} пробелов) не кратен 4.`);
        break;
      }
    }

    // Длина строки > 79 символов
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].length > 79) {
        tips.push(`Строка ${i + 1} длиннее 79 символов. Длинные строки лучше разбивать для удобства чтения.`);
        break;
      }
    }

    // Проверка CamelCase в переменных
    if (Array.isArray(astVars)) {
      for (const v of astVars) {
        if (/^[a-z]+[A-Z]/.test(v)) {
          tips.push(`Имя переменной \`${v}\` написано в camelCase. В Python для переменных принят snake_case (например: \`${v.replace(/([A-Z])/g, '_$1').toLowerCase()}\`).`);
          break;
        }
      }
    }

    // Добавляем авторский совет по стилю, если есть
    if (customTip && tips.length === 0) {
      tips.push(customTip);
    }

    return tips;
  }

  /**
   * Нормализация текстового вывода (убираем концевые пробелы и пустые строки)
   */
  function normalizeOutput(str) {
    if (!str) return '';
    return str
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(line => line.trimEnd())
      .join('\n')
      .trim();
  }

  /**
   * Резервное гибкое сопоставление вывода на JS (если рантайм Python недоступен)
   */
  function fuzzyMatchOutputJS(actual, expected, strict) {
    if (actual === expected) return { match: true, tip: null };

    const actStr = (actual || '').replace(/\r\n/g, '\n').trim();
    const expStr = (expected || '').replace(/\r\n/g, '\n').trim();

    if (actStr === expStr) return { match: true, tip: null };

    const actLines = actStr.split('\n').map(l => l.trimEnd()).filter(Boolean);
    const expLines = expStr.split('\n').map(l => l.trimEnd()).filter(Boolean);

    if (actLines.join('\n') === expLines.join('\n')) return { match: true, tip: null };

    // strict — задание, где точность и есть суть: обучательные смягчения выключены
    if (strict) return { match: false, tip: null };

    const normYo = s => s.replace(/ё/g, 'е').replace(/Ё/g, 'Е');
    const collapse = s => s.replace(/[ \t]+/g, ' ').trim();

    const actCollapsed = actLines.map(collapse).join('\n');
    const expCollapsed = expLines.map(collapse).join('\n');

    if (actCollapsed === expCollapsed || normYo(actCollapsed) === normYo(expCollapsed)) {
      return { match: true, tip: null };
    }

    const stripPunct = s => s.replace(/[.!?]+$/, '').trim();
    const actNoPunct = actLines.map(l => normYo(stripPunct(collapse(l)))).join('\n');
    const expNoPunct = expLines.map(l => normYo(stripPunct(collapse(l)))).join('\n');
    if (actNoPunct === expNoPunct) {
      return { match: true, tip: 'Зачтено! Совет: точку или знак препинания в конце вывода ставить не обязательно.' };
    }

    if (actLines.length === expLines.length && actLines.length === 1) {
      const m = actLines[0].trim().match(/^(?:[a-zA-Zа-яА-ЯёЁ_ ]+[:=]\s*)(.+)$/);
      if (m) {
        const subRes = fuzzyMatchOutputJS(m[1].trim(), expLines[0].trim(), strict);
        if (subRes.match) {
          return {
            match: true,
            tip: `Зачтено! Твой код вывел "${actLines[0]}". Совет: в заданиях достаточно выводить только значение.`
          };
        }
      }
    }

    if (actNoPunct.toLowerCase() === expNoPunct.toLowerCase()) {
      return { match: true, tip: 'Зачтено! Обрати внимание на регистр букв.' };
    }

    return { match: false, tip: null };
  }

  const api = { lintCode, normalizeOutput, fuzzyMatchOutputJS };
  root.VkatCheckerMatch = api;
  // В воркере контейнера Vkat нет — там модуль остаётся просто глобалом
  if (root.Vkat && typeof root.Vkat.define === 'function') {
    root.Vkat.define('checkerMatch', api);
  }
})(typeof window !== 'undefined' ? window : self);
