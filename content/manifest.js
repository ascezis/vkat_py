/**
 * вкат.py — Манифест загрузки скриптов (Zero-build Convention Loader, issue #12)
 *
 * Единственный источник истины о списке и порядке скриптов приложения.
 * index.html расширяет его через document.write (parser-вставленные теги —
 * синхронный порядок исполнения и совместимость с file://), dev-харнесс
 * (run_js_validation.js, selftest.html) грузит те же списки через loadScript.
 *
 * Конвенции:
 *   - content[] грузится до app[]: контент — чистые данные без зависимостей.
 *   - app/kernel.js — первым среди app-модулей (service locator).
 *   - app/app.js — последним (оркестратор, DOMContentLoaded → startApp).
 *   - НЕ входит: pyodide-ассеты (инфраструктура index.html),
 *     app/checker-worker.js (контекст Web Worker, грузится самим checker'ом).
 *   - Файлы-черновики именуются с "_" в начале (content/**\__*.js) и
 *     валидатором не требуют.
 *
 * Добавление новой темы = одна строка здесь + id в stages.js (см.
 * docs/ADDING-TOPICS.md). Валидатор сверяет манифест с файлами на диске.
 */

window.VKAT_MANIFEST = {
  // ─── Контент: этапы, темы, шпаргалка, пет-проекты ───────────────────────────
  content: [
    'content/stages.js',
    'content/solutions/l1-functions.js',
    'content/solutions/l1-dicts.js',
    'content/solutions/l1-lists.js',
    'content/solutions/l1-tuples.js',
    'content/solutions/l1-strings.js',
    'content/solutions/l1-loops-adv.js',
    'content/solutions/l1-nested-structures.js',
    'content/solutions/l1-exceptions.js',
    'content/solutions/l1-code-style.js',
    'content/solutions/oop-class-objects.js',
    // Раздел 1 «Начало» (start)
    'content/start/01-variables.js',
    'content/start/02-conditions.js',
    'content/start/03-loops.js',
    'content/start/04-functions.js',
    'content/start/05-lists-dicts.js',
    'content/start/06-strings.js',
    // Раздел 2 «Основной курс» (core)
    'content/core/01-functions.js',
    'content/core/02-dicts.js',
    'content/core/03-lists.js',
    'content/core/04-tuples.js',
    'content/core/05-strings-adv.js',
    'content/core/06-loops-adv.js',
    'content/core/07-nested-structures.js',
    'content/oop/oop-00-intro.js',
    'content/oop/oop-01-objects.js',
    'content/oop/oop-02-init.js',
    'content/oop/oop-03-methods.js',
    'content/oop/oop-04-together.js',
    'content/oop/oop-05-inheritance.js',
    'content/oop/oop-06-summary.js',
    'content/guided/matrices.js',
    'content/guided/oop-objects.js',
    'content/guided/oop-strategy.js',
    'content/guided/oop-factory.js',
    'content/core/08-exceptions.js',
    'content/core/11-code-style.js',
    // Раздел 3 «Практикум» (practice)
    'content/practice/l2-algorithms.js',
    'content/practice/l2-io-input.js',
    // Раздел «Модули» (modules)
    'content/modules/mod-01-modules.js',
    'content/modules/mod-02-stdlib.js',
    'content/modules/mod-03-choose.js',
    // База конструкций и подсказки по коду в теории
    'content/cheatsheet.js',
    // Витрина пет-проектов (вне COURSE_TOPICS/COURSE_STAGES)
    'content/projects/life/tasks.js',
    'content/projects/pet/tasks.js',
    // Словарь и генератор клавиатурного тренажёра
    'content/typing/snippets.js'
  ],

  // ─── Ядро и модули приложения ────────────────────────────────────────────────
  app: [
    'app/kernel.js',
    'app/version.js',
    'app/modals.js',
    'app/storage.js',
    'app/errors.js',
    // Общее ядро чекера для главного потока и воркера (воркер грузит файл сам)
    'app/checker-core.js',
    'app/checker.js',
    'app/code-hints.js',
    'app/autocomplete.js',
    'app/glyphs.js',
    'app/highlighter.js',
    'app/profiles.js',
    'app/renderers.js',
    'app/checkers.js',
    'app/makeup-contract.js',
    'app/makeup-sync.js',
    'app/makeups.js',
    'app/connect.js',
    'app/help.js',
    'app/grid-warp.js',
    'app/life-renderer.js',
    'app/pet-art.js',
    'app/pet-dictionary-lab.js',
    'app/pet-renderer.js',
    'app/sandbox.js',
    'app/typing-engine.js',
    'app/typing-keyboard.js',
    'app/typing.js',
    'app/app.js'
  ]
};
