// Входной формат vkat-makeups/contracts/v1.schema.json. Только assignment v1.
(function (window) {
  'use strict';

  const maxBytes = 2 * 1024 * 1024;
  const keywords = new Set(('False None True and as assert async await break class continue def del elif else ' +
    'except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield').split(' '));

  function requireField(condition, field) {
    if (!condition) throw new Error('Некорректный файл отработки. Проверьте поле «' + field + '».');
  }

  // JSON.parse оставляет последнее значение повторённого ключа. До разбора
  // проверяем ключи каждого объекта, включая эквивалентные escape-записи.
  function parse(text) {
    const packet = JSON.parse(text);
    const stack = [];
    const tokens = /"(?:\\.|[^"\\])*"\s*:?|[{}\[\]]|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;
    for (const [token] of text.matchAll(tokens)) {
      if (token === '{' || token === '[') {
        stack.push(token === '{' ? new Set() : null);
        requireField(stack.length <= 20, 'глубина JSON');
      } else if (token === '}' || token === ']') {
        stack.pop();
      } else if (token.endsWith(':')) {
        const keys = stack.at(-1);
        const key = JSON.parse(token.slice(0, -1));
        requireField(keys && !keys.has(key), 'повтор ключа');
        keys.add(key);
      } else if (!token.startsWith('"')) {
        requireField(/^-?\d+$/.test(token) && Number.isSafeInteger(Number(token)), 'целое число');
      }
    }
    validate(packet);
    return packet;
  }

  function fields(value, names, label) {
    requireField(value && typeof value === 'object' && !Array.isArray(value) &&
      Object.keys(value).length === names.length && names.every(key => Object.hasOwn(value, key)), label);
  }

  function string(value, name, limit = 160, allowEmpty = false) {
    requireField(typeof value === 'string' && (allowEmpty || value.trim()) && [...value].length <= limit, name);
  }

  function identifier(value) {
    requireField(typeof value === 'string' && /^[a-z][a-z0-9_]{0,63}$/.test(value), 'идентификатор');
  }

  function timestamp(value) {
    const date = new Date(value);
    requireField(typeof value === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(value) &&
      Number.isFinite(date.getTime()) && date.toISOString().slice(0, 19) === value.slice(0, 19), 'дата UTC');
    return date.getTime();
  }

  function validate(packet) {
    fields(packet, ['schemaVersion', 'kind', 'assignmentId', 'revision', 'studentLabel', 'issuedAt',
      'dueAt', 'allowHints', 'template'], 'выдача');
    requireField(packet.schemaVersion === 1 && packet.kind === 'assignment', 'версия или тип выдачи');
    requireField(typeof packet.assignmentId === 'string' &&
      /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i.test(packet.assignmentId), 'assignmentId');
    requireField(Number.isSafeInteger(packet.revision) && packet.revision > 0, 'revision');
    string(packet.studentLabel, 'ученик');
    const issued = timestamp(packet.issuedAt);
    requireField(packet.dueAt === null || timestamp(packet.dueAt) > issued, 'срок');
    requireField(typeof packet.allowHints === 'boolean', 'allowHints');

    const template = packet.template;
    fields(template, ['schemaVersion', 'kind', 'templateId', 'templateVersion', 'topicId', 'title', 'tasks'], 'шаблон');
    requireField(template.schemaVersion === 1 && template.kind === 'template' &&
      Number.isSafeInteger(template.templateVersion) && template.templateVersion > 0, 'версия шаблона');
    identifier(template.templateId);
    identifier(template.topicId);
    string(template.title, 'название');
    requireField(Array.isArray(template.tasks) && template.tasks.length && template.tasks.length <= 40, 'задания');
    const ids = new Set();
    for (const task of template.tasks) {
      fields(task, ['id', 'type', 'title', 'assignment', 'starterCode', 'hint', 'functionName', 'tests'], 'задание');
      identifier(task.id);
      requireField(!ids.has(task.id) && task.type === 'code', 'тип или повтор задания');
      ids.add(task.id);
      string(task.title, 'заголовок');
      string(task.assignment, 'условие', 4096);
      string(task.starterCode, 'начальный код', 32768, true);
      string(task.hint, 'подсказка', 2048, true);
      identifier(task.functionName);
      requireField(!keywords.has(task.functionName), 'имя функции');
      requireField(Array.isArray(task.tests) && task.tests.length && task.tests.length <= 50, 'тесты');
      for (const test of task.tests) {
        fields(test, ['args', 'returns'], 'тест');
        requireField(Array.isArray(test.args) && test.args.length <= 10, 'аргументы');
      }
    }
  }

  function literal(value) {
    if (value === null) return 'None';
    if (typeof value === 'boolean') return value ? 'True' : 'False';
    if (Array.isArray(value)) return '[' + value.map(literal).join(', ') + ']';
    if (typeof value === 'object') {
      return '{' + Object.entries(value).map(([key, item]) => JSON.stringify(key) + ': ' + literal(item)).join(', ') + '}';
    }
    return JSON.stringify(value);
  }

  function toTask(task, allowHints) {
    return {
      id: 'makeup:' + task.id,
      type: 'code',
      title: task.title,
      assignment: task.assignment,
      starterCode: task.starterCode,
      hints: allowHints && task.hint ? [{ text: task.hint }] : [],
      successMessage: 'Функция прошла все проверки.',
      tests: task.tests.map(test => ({
        call: task.functionName + '(' + test.args.map(literal).join(', ') + ')',
        returns: test.returns
      }))
    };
  }

  function samePacket(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    return Object.keys(a).length === Object.keys(b).length &&
      Object.keys(a).every(key => Object.hasOwn(b, key) && samePacket(a[key], b[key]));
  }

  window.Vkat.define('makeupContract', { maxBytes, parse, toTask, samePacket });
})(window);
