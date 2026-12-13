/**
 * Тест общих функций чекера (app/checker-match.js).
 *
 * lintCode, normalizeOutput и fuzzyMatchOutputJS нужны и главному потоку
 * (fallback в app/checker.js), и воркеру (app/checker-worker.js). Раньше они
 * лежали в обоих файлах копиями, теперь источник один. Проверяем:
 *   1. поведение трёх функций — сравнение вывода в обычном и строгом режиме,
 *      нормализация вывода, PEP8-подсказки;
 *   2. файл грузится и как модуль страницы (window), и в воркере (self);
 *   3. копий в репозитории нет, обе стороны берут функции из общего файла,
 *      и воркер падает с ошибкой, если общий файл не загрузился.
 *
 * Запуск: node dev/test_checker_match.js
 * Код возврата: 0 — всё прошло, 1 — есть расхождения.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let passed = 0;
let failed = 0;

function check(desc, condition) {
  if (condition) {
    console.log(`  ✓ ${desc}`);
    passed++;
  } else {
    console.error(`  × FAIL: ${desc}`);
    failed++;
  }
}

function same(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function sameResult(got, want) {
  return Boolean(got) && got.match === want.match && (got.tip || null) === (want.tip || null);
}

// ── 1. Обе среды исполнения ──────────────────────────────────────────────────
// Главный поток: window === self, первым манифест грузит app/kernel.js.
const page = { console, setTimeout, clearTimeout };
page.window = page;
page.self = page;
page.document = { currentScript: null, querySelector: () => null };
function StubWorker() { this.onmessage = null; this.onerror = null; }
StubWorker.prototype.postMessage = function () {};
StubWorker.prototype.terminate = function () {};
page.Worker = StubWorker;
vm.createContext(page);
vm.runInContext(read('app/kernel.js'), page, { filename: 'app/kernel.js' });
vm.runInContext(read('app/checker-match.js'), page, { filename: 'app/checker-match.js' });
vm.runInContext(read('app/checker.js'), page, { filename: 'app/checker.js' });

// Воркер: window нет, есть только self; контейнера Vkat в воркере тоже нет.
const workerScope = { console };
workerScope.self = workerScope;
vm.createContext(workerScope);
vm.runInContext(read('app/checker-match.js'), workerScope, { filename: 'app/checker-match.js' });

const MATCH_API = ['lintCode', 'normalizeOutput', 'fuzzyMatchOutputJS'];
const hasApi = obj => Boolean(obj) && MATCH_API.every(name => typeof obj[name] === 'function');

const M = page.window.VkatCheckerMatch;
const W = workerScope.self.VkatCheckerMatch;

console.log('\n=== Общие функции чекера: главный поток и воркер ===');
check('главный поток: window.VkatCheckerMatch с тремя функциями', hasApi(M));
check('главный поток: модуль зарегистрирован в Vkat как checkerMatch',
  page.window.Vkat.has('checkerMatch') && page.window.Vkat.get('checkerMatch') === M);
check('fallback: CodeChecker.fuzzyMatchOutputJS — та же функция, что в checker-match.js',
  page.window.CodeChecker && page.window.CodeChecker.fuzzyMatchOutputJS === M.fuzzyMatchOutputJS);
check('воркер: self.VkatCheckerMatch с тремя функциями', hasApi(W));
check('воркер: без window модуль не обращается к Vkat',
  typeof workerScope.window === 'undefined' && typeof workerScope.Vkat === 'undefined');

// ── 2. Поведение ─────────────────────────────────────────────────────────────
const TIP_PUNCT = 'Зачтено! Совет: точку или знак препинания в конце вывода ставить не обязательно.';
const TIP_CASE = 'Зачтено! Обрати внимание на регистр букв.';
const TIP_PREFIX = 'Зачтено! Твой код вывел "Ответ: 55". Совет: в заданиях достаточно выводить только значение.';

//               вывод              эталон        обычный режим                  strict
const MATCH_CASES = [
  ['Привет',         'Привет',     { match: true },                 true],
  ['Привет\n',       'Привет',     { match: true },                 true],
  ['  Привет  ',     'Привет',     { match: true },                 true],
  ['a \nb',          'a\nb',       { match: true },                 true],
  ['\n\n1\n2\n\n',   '1\n2',       { match: true },                 true],
  ['Привет  мир',    'Привет мир', { match: true },                 false],
  ['звездочки',      'звёздочки',  { match: true },                 false],
  ['Привет.',        'Привет',     { match: true, tip: TIP_PUNCT }, false],
  ['привет',         'Привет',     { match: true, tip: TIP_CASE },  false],
  ['Ответ: 55',      '55',         { match: true, tip: TIP_PREFIX }, false],
  // Резервное сравнение на JS чисел не прощает — округление и 4.0 == 4 умеет Python-матчер
  ['31',             '30',         { match: false },                false],
  ['Ответ: 31',      '30',         { match: false },                false],
  ['True',           '1',          { match: false },                false],
  ['4.0',            '4',          { match: false },                false],
  ['15\n6\n21',      '21',         { match: false },                false],
  ['',               'Привет',     { match: false },                false]
];

for (const [label, api] of [['главный поток', M], ['воркер', W]]) {
  let allOk = true;
  for (const [actual, expected, plain, strictMatch] of MATCH_CASES) {
    const gotPlain = api.fuzzyMatchOutputJS(actual, expected, false);
    const gotStrict = api.fuzzyMatchOutputJS(actual, expected, true);
    const wantStrict = { match: strictMatch, tip: null };
    if (!sameResult(gotPlain, plain) || !sameResult(gotStrict, wantStrict)) {
      allOk = false;
      console.error(`      ${JSON.stringify(actual)} vs ${JSON.stringify(expected)}: ` +
        `обычный ${JSON.stringify(gotPlain)} (ожидалось ${JSON.stringify(plain)}), ` +
        `strict ${JSON.stringify(gotStrict)} (ожидалось ${JSON.stringify(wantStrict)})`);
    }
  }
  check(`${label}: fuzzyMatchOutputJS — ${MATCH_CASES.length} случаев × 2 режима`, allOk);
}

//              вывод                 результат
const NORMALIZE_CASES = [
  ['',                ''],
  [null,              ''],
  [undefined,         ''],
  ['a \r\n  b  \r\n', 'a\n  b'],
  ['  x  ',           'x'],
  ['a\n\n\nb',        'a\n\n\nb']
];

for (const [label, api] of [['главный поток', M], ['воркер', W]]) {
  check(`${label}: normalizeOutput — концы строк и пустые строки по краям`,
    NORMALIZE_CASES.every(([str, want]) => api.normalizeOutput(str) === want));

  const tips = api.lintCode;
  check(`${label}: lintCode — чистый код без замечаний`, same(tips('class Foo:\n    pass', [], null), []));
  check(`${label}: lintCode — табы, отступ не кратен 4, длинная строка`,
    same(tips('if True:\n\tprint(1)', [], null).filter(t => /Tab/.test(t)).length, 1) &&
    same(tips('if True:\n   print(1)', [], null), ['В строке 2 размер отступа (3 пробелов) не кратен 4.']) &&
    same(tips('x = ' + '1'.repeat(90), [], null),
      ['Строка 1 длиннее 79 символов. Длинные строки лучше разбивать для удобства чтения.']));
  check(`${label}: lintCode — camelCase и авторский совет`,
    same(tips('myVar = 1', ['myVar', 'x'], null),
      ['Имя переменной `myVar` написано в camelCase. В Python для переменных принят snake_case (например: `my_var`).']) &&
    // Авторский совет показывается только когда других замечаний нет
    tips('myVar = 1', ['myVar'], 'Совет автора').length === 1 &&
    same(tips('x = 1', ['x'], 'Совет автора'), ['Совет автора']) &&
    same(tips('x = 1', [], 'Совет автора'), ['Совет автора']) &&
    same(tips('x = 1', null, 'Совет автора'), ['Совет автора']));
}

// ── 3. Одна копия в репозитории ─────────────────────────────────────────────
const appFiles = fs.readdirSync(path.join(ROOT, 'app')).filter(f => f.endsWith('.js'));
for (const name of MATCH_API) {
  const definers = appFiles.filter(f => new RegExp(`^[ \\t]*function ${name}\\(`, 'm').test(read(`app/${f}`)));
  check(`${name}: определяется только в app/checker-match.js`, same(definers, ['checker-match.js']));
}

const checkerSrc = read('app/checker.js');
check('checker.js берёт функции из window.VkatCheckerMatch',
  /const \{ lintCode, normalizeOutput, fuzzyMatchOutputJS \} = window\.VkatCheckerMatch;/.test(checkerSrc));
check('checker-worker.js берёт функции из self.VkatCheckerMatch',
  /const \{ lintCode, normalizeOutput, fuzzyMatchOutputJS \} = self\.VkatCheckerMatch;/.test(read('app/checker-worker.js')));

const manifestBox = { window: {} };
vm.runInNewContext(read('content/manifest.js'), manifestBox, { filename: 'content/manifest.js' });
const appOrder = manifestBox.window.VKAT_MANIFEST.app;
check('манифест: app/checker-match.js подключён раньше app/checker.js',
  appOrder.indexOf('app/checker-match.js') !== -1 && appOrder.indexOf('app/checker-match.js') < appOrder.indexOf('app/checker.js'));

const selftestHtml = read('dev/selftest.html');
check('dev/selftest.html грузит app/checker-match.js раньше app/checker.js',
  selftestHtml.indexOf('app/checker-match.js') !== -1 &&
  selftestHtml.indexOf('app/checker-match.js') < selftestHtml.indexOf('app/checker.js'));

// ── 4. Воркер целиком ────────────────────────────────────────────────────────
// importScripts разрешает пути относительно самого воркера (app/checker-worker.js);
// pyodide в тесте не грузится — воркер и без него доходит до обработчика сообщений.
function loadWorker(workerDir, exists) {
  const ctx = { console, setTimeout, clearTimeout };
  ctx.self = ctx;
  ctx.importScripts = (...urls) => {
    for (const url of urls) {
      if (/pyodide/.test(url)) throw new Error('pyodide в тесте не грузится');
      if (!exists(url)) throw new Error('Не найден: ' + url);
      vm.runInContext(fs.readFileSync(path.join(workerDir, url), 'utf8'), ctx, { filename: url });
    }
  };
  vm.createContext(ctx);
  try {
    vm.runInContext(read('app/checker-worker.js'), ctx, { filename: 'app/checker-worker.js' });
  } catch (e) {
    return { error: e };
  }
  return { ctx };
}

const asInApp = url => fs.existsSync(path.join(ROOT, 'app', url));
const asAtRoot = url => fs.existsSync(path.join(ROOT, url));

const realWorker = loadWorker(path.join(ROOT, 'app'), asInApp);
check('воркер (app/): загрузился, общий файл подключён, обработчик сообщений на месте',
  !realWorker.error && hasApi(realWorker.ctx.self.VkatCheckerMatch) && typeof realWorker.ctx.self.onmessage === 'function');
const rootWorker = loadWorker(ROOT, asAtRoot);
check('воркер (корень сайта): общий файл находится по второму пути, app/checker-match.js',
  !rootWorker.error && hasApi(rootWorker.ctx.self.VkatCheckerMatch));
const brokenWorker = loadWorker(path.join(ROOT, 'app'), () => false);
check('воркер: без общего файла падает с ошибкой, а не молча',
  Boolean(brokenWorker.error) && /checker-match\.js/.test(String(brokenWorker.error && brokenWorker.error.message)));

console.log(`\nИТОГ: ${passed} пройдено, ${failed} ошибок.`);
process.exit(failed > 0 ? 1 : 0);
