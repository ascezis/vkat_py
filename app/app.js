/**
 * вкат.py — Оркестратор приложения
 *
 * Этот файл — точка сборки. Он:
 *   1. Хранит глобальное состояние (state) и кэш DOM (dom).
 *   2. Строит структуру курса из window.COURSE_STAGES + window.COURSE_TOPICS.
 *   3. Управляет навигацией: showScreen / startOrContinueStage / nextTask / selectTask.
 *   4. Управляет хранилищем: loadStorage / saveStorage.
 *   5. Инициализирует редактор кода и глобальные события.
 *   6. Запускает приложение (startApp).
 *
 * Порядок и список подключаемых скриптов — content/manifest.js (issue #12):
 * этот файл последний, оркестратор замыкает загрузку. Модули регистрируются
 * в микро-контейнере window.Vkat (app/kernel.js) и дублируют себя в window.*
 * (алиасы — контракт валидатора, dev-харнесса и docs/types.d.ts).
 *
 * Экспортирует window.VkatApp — объект с публичным API для дочерних модулей.
 */

(function (window) {
  'use strict';

  // ─── Состояние ───────────────────────────────────────────────────────────────

  const state = {
    stages: [],
    topics: [],
    /** @type {Map<string, CourseSolution>} */
    solutionsByTask: new Map(),
    currentTopicIndex: 0,
    currentTaskIndex: 0,
    completedTasks: new Set(),
    codeDrafts: {},
    isChecking: false,
    pyodideReady: false,
    revealedHintsCount: 0,
    selectedQuizOption: null,
    gridWarp: null
  };

  // ─── Кэш DOM-элементов ───────────────────────────────────────────────────────

  const dom = {};
  let solutionBankReturnScreen = 'start';

  function initDom() {
    dom.screenStart = document.getElementById('screen-start');
    dom.screenLesson = document.getElementById('screen-lesson');
    dom.screenSolutionBank = document.getElementById('screen-solution-bank');
    dom.screenFinish = document.getElementById('screen-finish');
    dom.screenProjects = document.getElementById('screen-projects');
    dom.screenLife = document.getElementById('screen-life');
    dom.screenPet = document.getElementById('screen-pet');
    dom.screenSandbox = document.getElementById('screen-sandbox');
    dom.screenTyping = document.getElementById('screen-typing');
    dom.btnModulesPrev = document.getElementById('btn-modules-prev');
    dom.btnModulesNext = document.getElementById('btn-modules-next');
    dom.btnProjectsBack = document.getElementById('btn-projects-back');

    dom.topbar = document.getElementById('app-topbar');
    dom.mark = document.getElementById('app-mark');
    dom.btnTopbarSandbox = document.getElementById('btn-topbar-sandbox');
    dom.btnTopbarTyping = document.getElementById('btn-topbar-typing');
    dom.btnStartSandbox = document.getElementById('btn-start-sandbox');
    dom.btnStartTyping = document.getElementById('btn-start-typing');
    dom.breadcrumb = document.getElementById('app-breadcrumb');
    dom.progressFill = document.getElementById('progress-fill');

    dom.stageCards = document.getElementById('stage-cards');
    dom.startStatus = document.getElementById('start-status');
    dom.startTypewriter = document.getElementById('start-typewriter');
    dom.startGridCanvas = document.getElementById('start-grid-canvas');

    // Экран урока — панели
    dom.paneTheory = document.getElementById('pane-theory');
    dom.theoryTitle = document.getElementById('theory-title');
    dom.theoryContent = document.getElementById('theory-content');
    dom.btnTheoryNext = document.getElementById('btn-theory-next');

    dom.mainPanes = document.getElementById('main-panes');
    dom.explainLabel = document.getElementById('explain-label');
    dom.explainTitle = document.getElementById('explain-title');
    dom.taskBadge = document.getElementById('task-badge');
    dom.explainContent = document.getElementById('explain-content');
    dom.exampleBox = document.getElementById('example-box');
    dom.taskBox = document.getElementById('task-box');
    dom.taskContent = document.getElementById('task-content');

    // Редактор кода
    dom.paneCode = document.getElementById('pane-code');
    dom.codePaneLabel = document.getElementById('code-pane-label');
    dom.editor = document.getElementById('code-editor');
    dom.editorHighlight = document.getElementById('editor-highlight');
    dom.lineNumbers = document.getElementById('line-numbers');
    dom.hintToggle = document.getElementById('hint-toggle');
    dom.hintContent = document.getElementById('hint-content');
    dom.lessonSolutionLink = document.getElementById('lesson-solution-link');
    dom.btnSolutionHome = document.getElementById('btn-solution-home');
    dom.btnSolutionBack = document.getElementById('btn-solution-back');
    dom.btnStartSolutionBank = document.getElementById('btn-start-solution-bank');
    dom.solutionBankList = document.getElementById('solution-bank-list');
    dom.solutionBankPath = document.getElementById('solution-bank-path');
    dom.solutionBankTitle = document.getElementById('solution-bank-title');
    dom.solutionBankCount = document.getElementById('solution-bank-count');
    dom.solutionBankArticle = document.getElementById('solution-bank-article');
    dom.btnSkip = document.getElementById('btn-skip');
    dom.btnExec = document.getElementById('btn-exec');
    dom.btnRun = document.getElementById('btn-run');
    dom.btnNext = document.getElementById('btn-next');
    dom.stdinPanel = document.getElementById('stdin-panel');
    dom.stdinEditor = document.getElementById('stdin-editor');

    // Результат кода
    dom.resultBox = document.getElementById('result-box');
    dom.resultMark = document.getElementById('result-mark');
    dom.resultTitle = document.getElementById('result-title');
    dom.resultSub = document.getElementById('result-sub');
    dom.errorExplain = document.getElementById('error-explain');
    dom.errorExplainText = document.getElementById('error-explain-text');
    dom.consolePanel = document.getElementById('console-panel');
    dom.consoleOut = document.getElementById('console-out');
    dom.improveBox = document.getElementById('improve-box');
    dom.improveContent = document.getElementById('improve-content');

    // Predict
    dom.panePredict = document.getElementById('pane-predict');
    dom.predictCodeView = document.getElementById('predict-code-view');
    dom.predictStdinBox = document.getElementById('predict-stdin-box');
    dom.predictStdinView = document.getElementById('predict-stdin-view');
    dom.predictInput = document.getElementById('predict-input');
    dom.btnPredictCheck = document.getElementById('btn-predict-check');
    dom.btnPredictNext = document.getElementById('btn-predict-next');
    dom.predictResultBox = document.getElementById('predict-result-box');
    dom.predictResultMark = document.getElementById('predict-result-mark');
    dom.predictResultTitle = document.getElementById('predict-result-title');
    dom.predictResultSub = document.getElementById('predict-result-sub');
    dom.predictExplainContent = document.getElementById('predict-explain-content');

    // Quiz
    dom.paneQuiz = document.getElementById('pane-quiz');
    dom.quizQuestion = document.getElementById('quiz-question');
    dom.quizCodeView = document.getElementById('quiz-code-view');
    dom.quizOptions = document.getElementById('quiz-options');
    dom.btnQuizCheck = document.getElementById('btn-quiz-check');
    dom.btnQuizNext = document.getElementById('btn-quiz-next');
    dom.quizResultBox = document.getElementById('quiz-result-box');
    dom.quizResultMark = document.getElementById('quiz-result-mark');
    dom.quizResultTitle = document.getElementById('quiz-result-title');
    dom.quizResultSub = document.getElementById('quiz-result-sub');
    dom.quizExplainContent = document.getElementById('quiz-explain-content');

    // Боттомбар
    dom.lessonTopic = document.getElementById('lesson-topic');
    dom.stepDots = document.getElementById('step-dots');
    dom.stepLabel = document.getElementById('step-label');

    // Финал
    dom.finishTitle = document.getElementById('finish-title');
    dom.finishSub = document.getElementById('finish-sub');
    dom.btnFinishNextStage = document.getElementById('btn-finish-next-stage');
    dom.btnRestart = document.getElementById('btn-restart');
    dom.finishStageLabel = document.getElementById('finish-stage-label');

    // Дерево оглавления курса
    dom.treeDrawer = document.getElementById('tree-drawer');
    dom.treeBackdrop = document.getElementById('tree-backdrop');
    dom.treeBody = document.getElementById('tree-body');
    dom.treeProgressSummary = document.getElementById('tree-progress-summary');
    dom.treeOverallFill = document.getElementById('tree-overall-fill');
    dom.btnTreeCurrent = document.getElementById('btn-tree-current');
    dom.btnTreeToggleAll = document.getElementById('btn-tree-toggle-all');
    dom.btnTreeToggle = document.getElementById('btn-tree-toggle');
    dom.btnTreeStart = document.getElementById('btn-tree-start');
    dom.btnTreeClose = document.getElementById('btn-tree-close');

    // Профили
    dom.screenProfiles = document.getElementById('screen-profiles');
    dom.profilesViewList = document.getElementById('profiles-view-list');
    dom.profilesViewCreate = document.getElementById('profiles-view-create');
    dom.profilesGrid = document.getElementById('profiles-grid');
    dom.inputImportFile = document.getElementById('input-import-file');
    dom.createProfileHeading = document.getElementById('create-profile-heading');
    dom.formCreateProfile = document.getElementById('form-create-profile');
    dom.inputProfileName = document.getElementById('input-profile-name');
    dom.inputProfilePin = document.getElementById('input-profile-pin');
    dom.legacyMigrationBox = document.getElementById('legacy-migration-box');
    dom.checkMigrateLegacy = document.getElementById('check-migrate-legacy');
    dom.btnSubmitCreateProfile = document.getElementById('btn-submit-create-profile');
    dom.btnCancelCreateProfile = document.getElementById('btn-cancel-create-profile');
    dom.btnQuickStartList = document.getElementById('btn-quick-start-list');
    dom.btnQuickStartCreate = document.getElementById('btn-quick-start-create');

    // PIN Modal
    dom.pinModal = document.getElementById('pin-modal');
    dom.pinModalTitle = document.getElementById('pin-modal-title');
    dom.pinDots = document.getElementById('pin-dots');
    dom.inputModalPin = document.getElementById('input-modal-pin');
    dom.pinErrorAlert = document.getElementById('pin-error-alert');
    dom.btnModalPinSubmit = document.getElementById('btn-modal-pin-submit');
    dom.btnModalPinCancel = document.getElementById('btn-modal-pin-cancel');
    dom.btnModalPinCloseX = document.getElementById('btn-modal-pin-close-x');

    // Справка о системе профилей
    dom.modalProfileHelp = document.getElementById('modal-profile-help');
    dom.btnShowProfileHelpList = document.getElementById('btn-show-profile-help-list');
    dom.btnShowProfileHelpCreate = document.getElementById('btn-show-profile-help-create');
    dom.btnCloseProfileHelpX = document.getElementById('btn-close-profile-help-x');
    dom.btnCloseProfileHelpOk = document.getElementById('btn-close-profile-help-ok');

    // Пользователь в топбаре
    dom.appUserBadge = document.getElementById('app-user-badge');
    dom.appUserName = document.getElementById('app-user-name');
    dom.btnAppSwitchProfile = document.getElementById('btn-app-switch-profile');
    dom.startUserBadge = document.getElementById('start-user-badge');
    dom.startUserName = document.getElementById('start-user-name');
    dom.btnStartSwitchProfile = document.getElementById('btn-start-switch-profile');
    dom.versionResetLabel = document.getElementById('version-reset-label');
    if (dom.versionResetLabel && window.VKAT_VERSION) {
      dom.versionResetLabel.textContent = `v${window.VKAT_VERSION}`;
      dom.versionResetLabel.title = `Версия ${window.VKAT_VERSION}. Удерживай 4 секунды для сброса всех профилей`;
    }
  }

  // ─── Структура курса ──────────────────────────────────────────────────────────

  /**
   * Строит плоский массив тем с привязкой к этапам.
   * Предупреждает в консоли о темах без этапа и об этапах с отсутствующими темами.
   */
  function buildCourseStructure() {
    state.stages = window.COURSE_STAGES || [];
    const rawTopics = window.COURSE_TOPICS || [];
    const topicMap = new Map(rawTopics.map(t => [t.id, t]));

    const flatTopics = [];
    const usedTopicIds = new Set();

    state.stages.forEach(stage => {
      stage.topics.forEach(topId => {
        const topic = topicMap.get(topId);
        if (topic) {
          topic.stageId = stage.id;
          topic.items = topic.items || /** @type {TaskItem[]} */ (/** @type {unknown} */ (topic.tasks)) || [];
          flatTopics.push(topic);
          usedTopicIds.add(topId);
        } else {
          console.warn(`Тема "${topId}" заявлена в этапе "${stage.id}", но не найдена в COURSE_TOPICS`);
        }
      });
    });

    rawTopics.forEach(t => {
      if (!usedTopicIds.has(t.id)) {
        console.warn(`Тема "${t.id}" зарегистрирована в COURSE_TOPICS, но не включена ни в один этап`);
      }
    });

    state.topics = flatTopics;
    state.solutionsByTask = new Map((window.COURSE_SOLUTIONS || []).map(solution => [solution.taskId, solution]));
  }

  // ─── Хранилище ───────────────────────────────────────────────────────────────

  async function loadStorage() {
    try {
      const data = await window.VkatStorage.load();
      if (data && Array.isArray(data.completed)) {
        state.completedTasks = new Set(data.completed);
      } else {
        state.completedTasks = new Set();
      }

      state.codeDrafts = (data && data.drafts) || {};

      /** @type {any} */
      const pos = (data && data.position) || {};
      let topicIdx = 0;
      let taskIdx = 0;

      if (pos.topicId) {
        const tIdx = state.topics.findIndex(t => t.id === pos.topicId);
        if (tIdx !== -1) {
          topicIdx = tIdx;
          const items = state.topics[tIdx].items || /** @type {TaskItem[]} */ (/** @type {unknown} */ (state.topics[tIdx].tasks)) || [];
          if (pos.itemId) {
            const iIdx = items.findIndex(it => it.id === pos.itemId);
            if (iIdx !== -1) taskIdx = iIdx;
          }
        }
      }

      state.currentTopicIndex = topicIdx;
      state.currentTaskIndex = taskIdx;
    } catch (e) {
      console.warn('Не удалось загрузить данные профиля:', e);
    }

    // Защита от выхода за границы
    if (state.currentTopicIndex >= state.topics.length || state.currentTopicIndex < 0) {
      state.currentTopicIndex = 0;
      state.currentTaskIndex = 0;
    }
    const topic = state.topics[state.currentTopicIndex];
    if (topic && (state.currentTaskIndex >= topic.items.length || state.currentTaskIndex < 0)) {
      state.currentTaskIndex = 0;
    }
  }

  function saveStorage() {
    const currentTopic = state.topics[state.currentTopicIndex];
    const currentItem = currentTopic ? (currentTopic.items || currentTopic.tasks || [])[state.currentTaskIndex] : null;

    window.VkatStorage.save({
      completed: Array.from(state.completedTasks),
      drafts: state.codeDrafts,
      position: {
        topicId: currentTopic ? currentTopic.id : '',
        itemId: currentItem ? currentItem.id : ''
      }
    });
  }

  // ─── Утилиты прогресса ────────────────────────────────────────────────────────

  function isGradable(item) {
    const type = item.type || 'code';
    return type === 'code' || type === 'predict' || type === 'quiz';
  }

  function isRequired(item) {
    return isGradable(item) && !item.optional && item.tier !== 'star';
  }

  function isOptional(item) {
    return Boolean(item.optional || item.tier === 'star');
  }

  function getStageProgress(stageId) {
    let totalRequired = 0;
    let completedRequired = 0;

    state.topics
      .filter(t => t.stageId === stageId)
      .forEach(t => {
        t.items.forEach(item => {
          if (isRequired(item)) {
            totalRequired++;
            if (state.completedTasks.has(item.id)) {
              completedRequired++;
            }
          }
        });
      });

    const percent = totalRequired > 0 ? Math.round((completedRequired / totalRequired) * 100) : 0;
    return { completed: completedRequired, total: totalRequired, percent };
  }

  function updateCourseProgress() {
    const topic = state.topics[state.currentTopicIndex];
    if (!topic) return;
    const progress = getStageProgress(topic.stageId);
    dom.progressFill.style.width = progress.percent + '%';
  }

  // ─── Профиль: бейдж и смена ──────────────────────────────────────────────────

  function updateProfileBadges() {
    const profile = window.VkatStorage ? window.VkatStorage.getActiveProfileSync() : null;
    const name = profile ? profile.name : '';
    if (dom.appUserName) dom.appUserName.textContent = name;
    if (dom.startUserName) dom.startUserName.textContent = name;
    if (dom.appUserBadge) dom.appUserBadge.style.display = profile ? 'inline-flex' : 'none';
    if (dom.startUserBadge) dom.startUserBadge.style.display = profile ? 'inline-flex' : 'none';
  }

  function switchProfile() {
    if (window.VkatStorage) {
      window.VkatStorage.flushSync();
      window.VkatStorage.clearActiveProfile();
    }
    // Телеметрия CONNECT: завершаем сессию перед перезагрузкой
    if (window.VkatConnect) window.VkatConnect.sessionEnd();
    if (window.VkatHelp) window.VkatHelp.stopSession();
    window.location.reload();
  }

  // ─── Живой заголовок (перепечатывание фраз) ──────────────────────────────────

  const TYPEWRITER_PHRASES = [
    'Пишешь код — сразу видишь результат',
    'От базового синтаксиса до чистого кода',
    'Ты пришёл чуть позже — быстро вкатишься',
    'Настоящий Python прямо в твоём браузере',
    'Разбирай чужой код и учись на ошибках'
  ];

  const catalogPages = {
    start: {
      phrases: TYPEWRITER_PHRASES,
      caption: 'Основы Python',
      prev: null,
      next: ['advanced', 'Классы и ООП, Модули, Разборы']
    },
    advanced: {
      phrases: [
        'От функций к классам и объектам',
        'Собирай данные и методы в одном классе',
        'Разбирай матрицы строка за строкой'
      ],
      caption: 'Классы, модули и разборы',
      prev: ['start', 'Главная'],
      next: ['projects', 'Пет-проекты']
    }
  };
  let catalogPage = catalogPages.start;

  function selectCatalogPage(page) {
    if (catalogPage !== page) {
      stopTypewriter();
      catalogPage = page;
      typewriterState.phraseIdx = 0;
      typewriterState.charIdx = page.phrases[0].length;
      typewriterState.isDeleting = false;
      dom.startTypewriter.textContent = page.phrases[0];
    }
    document.getElementById('catalog-caption').textContent = page.caption;
    document.getElementById('catalog-page').textContent = page.prev ? '02 / 03' : '01 / 03';
    dom.btnModulesPrev.disabled = !page.prev;
    for (const [button, destination] of [[dom.btnModulesPrev, page.prev], [dom.btnModulesNext, page.next]]) {
      const label = destination?.[1] || 'Предыдущая страница';
      button.title = label;
      button.setAttribute('aria-label', label);
    }
  }

  const typewriterState = {
    phraseIdx: 0,
    charIdx: TYPEWRITER_PHRASES[0].length,
    isDeleting: false,
    timerId: null,
    isRunning: false
  };

  const TYPE_SPEED = 70;
  const DELETE_SPEED = 30;
  const HOLD_TIME = 3500;
  const PAUSE_BEFORE_TYPE = 350;

  function tickTypewriter() {
    if (!typewriterState.isRunning || !dom.startTypewriter) return;

    const currentPhrase = catalogPage.phrases[typewriterState.phraseIdx];

    if (!typewriterState.isDeleting) {
      typewriterState.charIdx++;
      dom.startTypewriter.textContent = currentPhrase.slice(0, typewriterState.charIdx);

      if (typewriterState.charIdx >= currentPhrase.length) {
        typewriterState.isDeleting = true;
        typewriterState.timerId = setTimeout(tickTypewriter, HOLD_TIME);
        return;
      }
      typewriterState.timerId = setTimeout(tickTypewriter, TYPE_SPEED);
    } else {
      typewriterState.charIdx--;
      dom.startTypewriter.textContent = currentPhrase.slice(0, typewriterState.charIdx);

      if (typewriterState.charIdx <= 0) {
        typewriterState.isDeleting = false;
        typewriterState.phraseIdx = (typewriterState.phraseIdx + 1) % catalogPage.phrases.length;
        typewriterState.timerId = setTimeout(tickTypewriter, PAUSE_BEFORE_TYPE);
        return;
      }
      typewriterState.timerId = setTimeout(tickTypewriter, DELETE_SPEED);
    }
  }

  function startTypewriter() {
    if (!dom.startTypewriter) return;

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dom.startTypewriter.textContent = catalogPage.phrases[0];
      return;
    }

    if (typewriterState.isRunning) return;
    typewriterState.isRunning = true;

    if (typewriterState.charIdx === catalogPage.phrases[typewriterState.phraseIdx].length && !typewriterState.isDeleting) {
      typewriterState.isDeleting = true;
      typewriterState.timerId = setTimeout(tickTypewriter, HOLD_TIME);
    } else {
      tickTypewriter();
    }
  }

  function stopTypewriter() {
    typewriterState.isRunning = false;
    if (typewriterState.timerId) {
      clearTimeout(typewriterState.timerId);
      typewriterState.timerId = null;
    }
  }

  // ─── Навигация экранов и система движения ────────────────────────────────────

  const motionHandles = new WeakMap();
  const SCREEN_ANIM_CLASSES = ['screen-enter', 'screen-slide-right', 'screen-slide-left'];
  let currentScreen = null;

  function prefersReducedMotion() {
    return typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  /**
   * Запускает CSS-анимацию по классу и безопасно снимает её после завершения.
   * Повторный вызов отменяет предыдущую анимацию без конфликта таймеров.
   *
   * @param {Element | null | undefined} el
   * @param {string} cls
   * @param {string[]} [conflictClasses]
   * @param {number} [fallbackMs]
   */
  function triggerAnimation(el, cls, conflictClasses, fallbackMs = 340) {
    if (!el || !el.classList) return;
    const prev = motionHandles.get(el);
    if (prev) {
      if (prev.timer) clearTimeout(prev.timer);
      if (prev.cleanup && typeof el.removeEventListener === 'function') {
        el.removeEventListener('animationend', prev.cleanup);
      }
      motionHandles.delete(el);
    }
    const list = Array.isArray(conflictClasses) ? conflictClasses : [cls];
    for (let i = 0; i < list.length; i++) {
      el.classList.remove(list[i]);
    }
    if (prefersReducedMotion()) return;
    void /** @type {HTMLElement} */ (el).offsetWidth; // перезапуск при повторном входе
    el.classList.add(cls);
    const cleanup = (e) => {
      if (e && e.target !== el) return;
      const cur = motionHandles.get(el);
      if (cur && cur.timer) clearTimeout(cur.timer);
      if (typeof el.removeEventListener === 'function') {
        el.removeEventListener('animationend', cleanup);
      }
      motionHandles.delete(el);
      el.classList.remove(cls);
    };
    const timer = setTimeout(() => cleanup(null), fallbackMs);
    motionHandles.set(el, { timer, cleanup });
    if (typeof el.addEventListener === 'function') {
      el.addEventListener('animationend', cleanup);
    }
  }

  function clearAnimation(el, classes) {
    if (!el || !el.classList) return;
    const prev = motionHandles.get(el);
    if (prev) {
      if (prev.timer) clearTimeout(prev.timer);
      if (prev.cleanup && typeof el.removeEventListener === 'function') {
        el.removeEventListener('animationend', prev.cleanup);
      }
      motionHandles.delete(el);
    }
    for (let i = 0; i < classes.length; i++) {
      el.classList.remove(classes[i]);
    }
  }

  function animateScreenSlide(el, cls) {
    triggerAnimation(el, cls, SCREEN_ANIM_CLASSES, 360);
  }

  function showScreen(screen) {
    const prevScreen = currentScreen;
    const makeups = window.Vkat.get('makeups');
    if (makeups.task && screen !== 'makeup') makeups.leave();
    // Экран пет-проекта: перед уходом остановить live-режим и сбросить ввод
    const wasLife = dom.screenLife && dom.screenLife.classList.contains('active');
    if (window.VkatLife && wasLife && screen !== 'life') {
      window.VkatLife.leave();
    }
    // Экран терариума: перед уходом сохранить и остановить таймеры
    const wasPet = dom.screenPet && dom.screenPet.classList.contains('active');
    if (window.VkatPet && wasPet && screen !== 'pet') {
      window.VkatPet.leave();
    }
    // Экран песочницы: перед уходом остановить выполнение и сохранить
    const wasSandbox = dom.screenSandbox && dom.screenSandbox.classList.contains('active');
    if (window.VkatSandbox && wasSandbox && screen !== 'sandbox') {
      window.VkatSandbox.leave();
    }
    // Экран тренажёра клавиатуры: перед уходом остановить таймеры и сохранить
    const wasTyping = dom.screenTyping && dom.screenTyping.classList.contains('active');
    if (window.VkatTyping && wasTyping && screen !== 'typing') {
      window.VkatTyping.leave();
    }
    const wasLesson = dom.screenLesson && dom.screenLesson.classList.contains('active');
    const wasCatalog = dom.screenStart.classList.contains('active');
    const wasStart = wasCatalog && catalogPage === catalogPages.start;
    const wasAdvanced = wasCatalog && catalogPage === catalogPages.advanced;
    const wasProjects = dom.screenProjects && dom.screenProjects.classList.contains('active');

    const catalogOrigin = wasProjects ? 'projects' : wasAdvanced ? 'advanced' : 'start';

    // У трёх страниц каталога общие кнопки, профиль и статус Python.
    // Переносим сами узлы, сохраняя их обработчики и текущие значения.
    if (dom.screenProjects && wasProjects !== (screen === 'projects')) {
      const from = wasProjects ? dom.screenProjects : dom.screenStart;
      const to = wasProjects ? dom.screenStart : dom.screenProjects;
      to.prepend(from.querySelector('.topbar'));
      to.querySelector('.start-center').appendChild(from.querySelector('.start-sandbox-banner'));
      to.appendChild(from.querySelector('.bottombar'));
    }

    const screenEls = [
      dom.screenProfiles,
      dom.screenStart,
      dom.screenLesson,
      dom.screenSolutionBank,
      dom.screenFinish,
      dom.screenProjects,
      dom.screenLife,
      dom.screenPet,
      dom.screenSandbox,
      dom.screenTyping
    ];
    for (let i = 0; i < screenEls.length; i++) {
      const sEl = screenEls[i];
      if (!sEl) continue;
      sEl.classList.remove('active');
      clearAnimation(sEl, SCREEN_ANIM_CLASSES);
    }

    updateProfileBadges();
    let enteredScreen = null;
    let didSlide = false;

    if (screen === 'start' || screen === 'advanced') {
      selectCatalogPage(catalogPages[screen]);
      dom.screenStart.classList.add('active');
      dom.topbar.style.display = 'none';
      window.VkatRenderers.renderStageCards(dom.stageCards, screen === 'advanced');
      startTypewriter();
      if (state.gridWarp) state.gridWarp.resume();
      if (wasStart && screen === 'advanced') {
        animateScreenSlide(dom.screenStart, 'screen-slide-right');
        didSlide = true;
      } else if ((wasAdvanced && screen === 'start') || wasProjects) {
        animateScreenSlide(dom.screenStart, 'screen-slide-left');
        didSlide = true;
      }
      enteredScreen = dom.screenStart;
      makeups.openLink();
    } else {
      stopTypewriter();
      if (state.gridWarp) state.gridWarp.pause();
      if (screen === 'profiles') {
        if (window.VkatHelp) window.VkatHelp.stopSession();
        if (dom.screenProfiles) dom.screenProfiles.classList.add('active');
        dom.topbar.style.display = 'none';
        window.VkatProfiles.renderProfilesScreen();
        enteredScreen = dom.screenProfiles;
      } else if (screen === 'makeup') {
        dom.screenLesson.classList.add('active');
        dom.screenLesson.classList.add('makeup-mode');
        dom.topbar.style.display = 'none';
        enteredScreen = dom.screenLesson;
      } else if (screen === 'lesson') {
        dom.screenLesson.classList.add('active');
        dom.topbar.style.display = 'flex';
        enteredScreen = dom.screenLesson;
      } else if (screen === 'solution-bank') {
        dom.screenSolutionBank.classList.add('active');
        dom.topbar.style.display = 'none';
        enteredScreen = dom.screenSolutionBank;
      } else if (screen === 'projects') {
        // Витрина пет-проектов: карточки рендерятся заново ради свежего прогресса
        if (dom.screenProjects) dom.screenProjects.classList.add('active');
        dom.topbar.style.display = 'none';
        if (window.VkatPet) window.VkatPet.renderCard();
        if (window.VkatLife) window.VkatLife.renderStartCard();
        if (wasAdvanced) {
          animateScreenSlide(dom.screenProjects, 'screen-slide-right');
          didSlide = true;
          dom.btnProjectsBack.focus({ preventScroll: true });
        }
        enteredScreen = dom.screenProjects;
      } else if (screen === 'life') {
        dom.screenLife.classList.add('active');
        dom.topbar.style.display = 'none';
        if (window.VkatLife) window.VkatLife.enter();
        enteredScreen = dom.screenLife;
      } else if (screen === 'pet') {
        // Терариум: сцена питомца + редактор решения
        if (dom.screenPet) dom.screenPet.classList.add('active');
        dom.topbar.style.display = 'none';
        if (window.VkatPet) window.VkatPet.enter();
        enteredScreen = dom.screenPet;
      } else if (screen === 'sandbox') {
        if (dom.screenSandbox) dom.screenSandbox.classList.add('active');
        dom.topbar.style.display = 'none';
        if (window.VkatSandbox) window.VkatSandbox.enter(wasLesson ? 'lesson' : catalogOrigin);
        enteredScreen = dom.screenSandbox;
      } else if (screen === 'typing') {
        if (dom.screenTyping) dom.screenTyping.classList.add('active');
        dom.topbar.style.display = 'none';
        if (window.VkatTyping) window.VkatTyping.enter(wasLesson ? 'lesson' : wasSandbox ? 'sandbox' : catalogOrigin);
        enteredScreen = dom.screenTyping;
      } else if (screen === 'finish') {
        dom.screenFinish.classList.add('active');
        dom.topbar.style.display = 'flex';
        updateCourseProgress();
        enteredScreen = dom.screenFinish;
      }
    }

    if (!didSlide && enteredScreen && prevScreen !== screen) {
      triggerAnimation(enteredScreen, 'screen-enter', SCREEN_ANIM_CLASSES, 360);
    }
    currentScreen = screen;

    const skipLink = document.getElementById('skip-link');
    const activeEl = document.querySelector('.screen.active');
    if (skipLink && activeEl && activeEl.id) {
      skipLink.setAttribute('href', '#' + activeEl.id);
    }
    if (window.VkatConnect && screen !== 'makeup') window.VkatConnect.trackScreen(screen);
  }

  // ─── Навигация по заданиям ────────────────────────────────────────────────────

  function getCurrentTask() {
    if (dom.screenLesson?.classList.contains('makeup-mode')) return null;
    const topic = state.topics[state.currentTopicIndex];
    if (!topic || !topic.items) return null;
    return topic.items[state.currentTaskIndex] || null;
  }

  function renderTask() {
    const topic = state.topics[state.currentTopicIndex];
    if (!topic) return;
    const task = topic.items[state.currentTaskIndex];
    if (!task) return;

    const stage = state.stages.find(s => s.id === topic.stageId) || { title: 'Этап' };
    const type = task.type || 'code';

    dom.breadcrumb.innerHTML = `${stage.title.toLowerCase()} <b>·</b> ${topic.title.toLowerCase()} <b>·</b> шаг ${state.currentTaskIndex + 1} из ${topic.items.length}`;
    dom.lessonTopic.textContent = `${stage.title.toLowerCase()} · ${topic.title.toLowerCase()}`;
    dom.stepLabel.textContent = `шаг ${state.currentTaskIndex + 1} / ${topic.items.length}`;

    if (type === 'theory') {
      window.VkatRenderers.renderTheoryView(task);
    } else if (type === 'predict') {
      window.VkatRenderers.renderPredictView(task);
    } else if (type === 'quiz') {
      window.VkatRenderers.renderQuizView(task);
    } else {
      window.VkatRenderers.renderCodeView(task);
    }

    window.VkatRenderers.renderVisual(topic, task);
    requestAnimationFrame(window.VkatRenderers.fitVisual);
    window.VkatRenderers.renderStepDots(topic);

    updateCourseProgress();
    saveStorage();
    if (window.VkatConnect) window.VkatConnect.refreshLocation();
  }

  const completedStagesNotified = new Set();

  function findFirstUncompletedStep(stageId) {
    const stageTopics = state.topics
      .map((t, idx) => ({ topic: t, index: idx }))
      .filter(item => item.topic.stageId === stageId);

    for (const st of stageTopics) {
      for (let k = 0; k < st.topic.items.length; k++) {
        const item = st.topic.items[k];
        if (!isOptional(item) && !state.completedTasks.has(item.id)) {
          return { topicIndex: st.index, taskIndex: k };
        }
      }
    }
    return null;
  }

  function nextTask() {
    const makeups = window.Vkat.get('makeups');
    if (makeups.task) return makeups.next();
    const currentTopic = state.topics[state.currentTopicIndex];
    if (state.currentTaskIndex + 1 < currentTopic.items.length) {
      state.currentTaskIndex++;
      renderTask();
    } else {
      if (state.currentTopicIndex + 1 < state.topics.length) {
        const nextTopic = state.topics[state.currentTopicIndex + 1];
        if (nextTopic.stageId === currentTopic.stageId) {
          state.currentTopicIndex++;
          state.currentTaskIndex = 0;
          renderTask();
          return;
        }
      }
      const pending = findFirstUncompletedStep(currentTopic.stageId);
      if (pending) {
        state.currentTopicIndex = pending.topicIndex;
        state.currentTaskIndex = pending.taskIndex;
        renderTask();
        return;
      }
      showFinishScreenForStage(currentTopic.stageId);
    }
  }

  function selectTask(topicIdx, taskIdx) {
    state.currentTopicIndex = topicIdx;
    state.currentTaskIndex = taskIdx;
    showScreen('lesson');
    renderTask();
    if (dom.treeDrawer?.classList.contains('open')) {
      closeTreeDrawer(false);
      // Редактор и прогноз сами получают фокус при отрисовке.
      const type = getCurrentTask()?.type;
      if (type === 'theory') dom.theoryTitle.focus({ preventScroll: true });
      if (type === 'quiz') dom.explainTitle.focus({ preventScroll: true });
    }
  }

  function startOrContinueStage(stageId) {
    const stageTopics = state.topics
      .map((t, idx) => ({ topic: t, index: idx }))
      .filter(item => item.topic.stageId === stageId);

    if (stageTopics.length === 0) return;

    const pending = findFirstUncompletedStep(stageId);
    if (pending) {
      state.currentTopicIndex = pending.topicIndex;
      state.currentTaskIndex = pending.taskIndex;
    } else {
      // Если все пройдены — на первый элемент этапа
      state.currentTopicIndex = stageTopics[0].index;
      state.currentTaskIndex = 0;
    }
    showScreen('lesson');
    renderTask();
  }

  // ─── Финальный экран ─────────────────────────────────────────────────────────

  function showFinishScreenForStage(stageId) {
    const stage = state.stages.find(s => s.id === stageId) || { title: 'Этап' };
    const finish = stage.finish || { title: 'Этап завершён!', text: 'Ты прошёл все темы этого этапа.' };

    dom.finishTitle.textContent = finish.title;
    dom.finishSub.textContent = finish.text;
    dom.finishStageLabel.textContent = `${stage.title.toLowerCase()} · этап`;

    const stageIdx = state.stages.findIndex(s => s.id === stageId);
    if (stageIdx >= 0 && stageIdx + 1 < state.stages.length) {
      const nextStage = state.stages[stageIdx + 1];
      dom.btnFinishNextStage.style.display = 'inline-block';
      dom.btnFinishNextStage.textContent = `Дальше: ${nextStage.title}`;
      dom.btnFinishNextStage.onclick = () => {
        startOrContinueStage(nextStage.id);
      };
    } else {
      dom.btnFinishNextStage.style.display = 'none';
    }

    dom.btnRestart.onclick = async () => {
      if (await window.Vkat.get('modals').confirm(`Повторить этап «${stage.title}»? Прогресс и черновики тем этого этапа будут очищены.`)) {
        restartStage(stageId);
      }
    };

    // Телеметрия CONNECT: этап завершён — отправляется один раз за реальное закрытие этапа
    if (!findFirstUncompletedStep(stageId) && !completedStagesNotified.has(stageId)) {
      completedStagesNotified.add(stageId);
      if (window.VkatConnect) window.VkatConnect.trackStageComplete(stageId);
    }

    showScreen('finish');
  }

  function restartStage(stageId) {
    completedStagesNotified.delete(stageId);
    const stageTopics = state.topics.filter(t => t.stageId === stageId);
    const stageItemIds = [];
    stageTopics.forEach(topic => {
      topic.items.forEach(item => {
        state.completedTasks.delete(item.id);
        delete state.codeDrafts[item.id];
        stageItemIds.push(item.id);
      });
    });

    // save() сливает черновики с уже сохранёнными, поэтому удаляем их из хранилища явно
    if (window.VkatStorage) window.VkatStorage.deleteDrafts(stageItemIds);

    const firstTopicIdx = state.topics.findIndex(t => t.stageId === stageId);
    state.currentTopicIndex = firstTopicIdx >= 0 ? firstTopicIdx : 0;
    state.currentTaskIndex = 0;

    saveStorage();
    showScreen('lesson');
    renderTask();
  }

  // ─── Дерево курса ─────────────────────────────────────────────────────────────

  let lastFocusedBeforeTree = null;

  function getTreeNavItems() {
    if (!dom.treeBody) return [];
    return Array.from(dom.treeBody.querySelectorAll('.tree-topic-row, .tree-task-node, .tree-extra-item'))
      .filter(el => el instanceof HTMLElement && !el.closest('[hidden]'));
  }

  function getTreeFocusableElements() {
    if (!dom.treeDrawer) return [];
    return Array.from(dom.treeDrawer.querySelectorAll('button:not([hidden]):not([disabled])'))
      .filter(el => el instanceof HTMLElement && !el.closest('[hidden]'));
  }

  function openTreeDrawer() {
    lastFocusedBeforeTree = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    window.VkatRenderers.renderCourseTree({ ensureCurrent: true });
    dom.treeDrawer.removeAttribute('inert');
    dom.treeDrawer.classList.add('open');
    dom.treeDrawer.setAttribute('aria-hidden', 'false');
    dom.treeBackdrop.classList.add('open');

    const focusCurrent = () => {
      if (!dom.treeDrawer.classList.contains('open')) return;
      if (typeof window.VkatRenderers.scrollTreeToCurrent === 'function') {
        window.VkatRenderers.scrollTreeToCurrent();
      } else {
        const activeNode = dom.treeBody.querySelector('.tree-task-node.current');
        if (activeNode instanceof HTMLElement) activeNode.focus({ preventScroll: true });
      }
      if (!dom.treeDrawer.contains(document.activeElement) && dom.btnTreeClose) {
        dom.btnTreeClose.focus({ preventScroll: true });
      }
    };
    requestAnimationFrame(focusCurrent);
  }

  function closeTreeDrawer(restoreFocus = true) {
    if (!dom.treeDrawer) return;
    dom.treeDrawer.classList.remove('open');
    dom.treeDrawer.setAttribute('inert', '');
    dom.treeDrawer.setAttribute('aria-hidden', 'true');
    if (dom.treeBackdrop) dom.treeBackdrop.classList.remove('open');
    if (restoreFocus && lastFocusedBeforeTree && lastFocusedBeforeTree.isConnected) {
      lastFocusedBeforeTree.focus();
    }
    lastFocusedBeforeTree = null;
  }

  // ─── Редактор кода ────────────────────────────────────────────────────────────

  function setupEditor() {
    const popupEl = document.getElementById('autocomplete-popup');
    if (window.CodeIntelliSense && popupEl) {
      new window.CodeIntelliSense(dom.editor, popupEl);
    }

    if (window.PythonHighlighter && dom.editorHighlight) {
      dom.highlighter = new window.PythonHighlighter(dom.editor, dom.editorHighlight);
    }

    /**
     * @param {KeyboardEvent} e
     */
    dom.editor.addEventListener('keydown', function (e) {
      // this = DOM-элемент редактора (addEventListener); алиас для точных типов
      const ed = /** @type {HTMLTextAreaElement} */ (this);
      if (ed.readOnly) return;
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        window.VkatCheckers.runCheck();
        return;
      }

      if (popupEl && popupEl.style.display === 'block') {
        if (e.key === 'Tab' || e.key === 'Enter' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Escape') {
          return;
        }
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        if (window.CodeIntelliSense && typeof window.CodeIntelliSense.applyTabIndent === 'function') {
          window.CodeIntelliSense.applyTabIndent(ed, e.shiftKey);
        }
        if (dom.highlighter) {
          dom.highlighter.update();
        }
        onEditorChange();
      } else if (e.key === 'Enter') {
        const start = ed.selectionStart;
        const end = ed.selectionEnd;
        const val = ed.value;
        const lineStart = val.lastIndexOf('\n', start - 1) + 1;
        const currentLine = val.substring(lineStart, start);
        const match = currentLine.match(/^(\s*)/);
        let indent = match ? match[1] : '';

        if (currentLine.trimEnd().endsWith(':')) {
          indent += '    ';
        }

        if (indent.length > 0) {
          e.preventDefault();
          const insertText = '\n' + indent;
          let inserted = false;
          try {
            inserted = Boolean(document.execCommand && document.execCommand('insertText', false, insertText));
          } catch (_) {
            inserted = false;
          }
          if (!inserted) {
            ed.value = val.substring(0, start) + insertText + val.substring(end);
            ed.selectionStart = ed.selectionEnd = start + insertText.length;
            ed.dispatchEvent(new Event('input', { bubbles: true }));
          }
          if (dom.highlighter) {
            dom.highlighter.update();
          }
          onEditorChange();
        }
      }
    });

    dom.editor.addEventListener('input', onEditorChange);
  }

  function onEditorChange() {
    const task = getCurrentTask();
    window.Vkat.get('makeups').edit(dom.editor.value);
    if (task) {
      state.codeDrafts[task.id] = dom.editor.value;
      if (window.VkatStorage) {
        window.VkatStorage.saveDraftDebounced(task.id, dom.editor.value);
      }
    }
    if (dom.highlighter) {
      dom.highlighter.update();
    }
    window.VkatRenderers.updateLineNumbers();
  }

  // ─── Глобальные события ──────────────────────────────────────────────────────

  function openSolutionBank(returnScreen, taskId = null) {
    solutionBankReturnScreen = returnScreen;
    dom.btnSolutionBack.hidden = returnScreen === 'start';
    dom.btnSolutionBack.textContent = returnScreen === 'lesson' ? '← К заданию'
      : returnScreen === 'projects' ? '← К пет-проектам' : '← К модулям';
    showScreen('solution-bank');
    window.VkatRenderers.renderSolutionBank(taskId);
  }

  function focusActiveScreenContent() {
    const activeScreen = document.querySelector('.screen.active');
    if (!activeScreen) return;
    const candidates = activeScreen.querySelectorAll('main, #pane-theory, #main-panes, #profiles-view-list, #profiles-view-create, .start-center, .finish-center, #life-intro-view, #pet-intro-view');
    let target = null;
    for (const el of candidates) {
      if (el instanceof HTMLElement && el.offsetParent !== null) {
        target = el;
        break;
      }
    }
    if (!target) target = activeScreen;
    if (target instanceof HTMLElement) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.classList.add('skip-target');
      target.focus();
    }
  }

  function setupEvents() {
    const skipLink = document.getElementById('skip-link');
    if (skipLink) {
      skipLink.addEventListener('click', (e) => {
        e.preventDefault();
        focusActiveScreenContent();
      });
    }
    dom.btnStartSolutionBank.addEventListener('click', () => {
      const inProjects = dom.screenProjects.classList.contains('active');
      openSolutionBank(inProjects ? 'projects' : catalogPage === catalogPages.advanced ? 'advanced' : 'start');
    });
    dom.lessonSolutionLink.addEventListener('click', event => {
      event.preventDefault();
      const taskId = getCurrentTask()?.id;
      if (!state.solutionsByTask.has(taskId)) return;
      openSolutionBank('lesson', taskId);
    });
    dom.btnSolutionHome.addEventListener('click', () => {
      showScreen('start');
      dom.btnStartSolutionBank.focus();
    });
    dom.btnSolutionBack.addEventListener('click', () => {
      showScreen(solutionBankReturnScreen);
      const source = solutionBankReturnScreen === 'lesson' ? dom.lessonSolutionLink : dom.btnStartSolutionBank;
      source.focus();
    });

    dom.mark.addEventListener('click', () => {
      showScreen('start');
      dom.btnTreeStart.focus();
    });

    if (dom.btnTreeToggle) dom.btnTreeToggle.addEventListener('click', openTreeDrawer);
    if (dom.btnTreeStart) dom.btnTreeStart.addEventListener('click', openTreeDrawer);
    if (dom.btnTopbarSandbox) dom.btnTopbarSandbox.addEventListener('click', () => showScreen('sandbox'));
    if (dom.btnStartSandbox) dom.btnStartSandbox.addEventListener('click', () => showScreen('sandbox'));
    if (dom.btnTopbarTyping) dom.btnTopbarTyping.addEventListener('click', () => showScreen('typing'));
    if (dom.btnStartTyping) dom.btnStartTyping.addEventListener('click', () => showScreen('typing'));
    dom.btnModulesPrev.addEventListener('click', () => {
      if (catalogPage.prev) showScreen(catalogPage.prev[0]);
    });
    dom.btnModulesNext.addEventListener('click', () => showScreen(catalogPage.next[0]));
    if (dom.btnProjectsBack) dom.btnProjectsBack.addEventListener('click', () => {
      showScreen('advanced');
      dom.btnModulesNext.focus({ preventScroll: true });
    });
    if (dom.btnTreeClose) dom.btnTreeClose.addEventListener('click', () => closeTreeDrawer(true));
    if (dom.treeBackdrop) dom.treeBackdrop.addEventListener('click', () => closeTreeDrawer(true));
    if (dom.btnTreeCurrent) {
      dom.btnTreeCurrent.addEventListener('click', () => {
        if (typeof window.VkatRenderers.scrollTreeToCurrent === 'function') {
          window.VkatRenderers.scrollTreeToCurrent();
        }
      });
    }
    if (dom.btnTreeToggleAll) {
      dom.btnTreeToggleAll.addEventListener('click', () => {
        if (typeof window.VkatRenderers.toggleAllTreeTopics === 'function') {
          window.VkatRenderers.toggleAllTreeTopics();
        }
      });
    }
    if (dom.treeDrawer) {
      dom.treeDrawer.addEventListener('keydown', (e) => {
        if (!dom.treeDrawer.classList.contains('open')) return;
        if (e.key === 'Tab') {
          const focusables = getTreeFocusableElements();
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (e.shiftKey && (document.activeElement === first || !dom.treeDrawer.contains(document.activeElement))) {
            e.preventDefault();
            last.focus();
          } else if (!e.shiftKey && document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
          return;
        }

        const active = document.activeElement;
        if (!dom.treeBody || !(active instanceof HTMLElement) || !dom.treeBody.contains(active)) return;
        const items = getTreeNavItems();
        const idx = items.indexOf(active);
        if (idx === -1) return;

        if (e.key === 'ArrowDown') {
          e.preventDefault();
          const next = items[Math.min(items.length - 1, idx + 1)];
          if (next) next.focus();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          const prev = items[Math.max(0, idx - 1)];
          if (prev) prev.focus();
        } else if (e.key === 'Home') {
          e.preventDefault();
          if (items[0]) items[0].focus();
        } else if (e.key === 'End') {
          e.preventDefault();
          if (items[items.length - 1]) items[items.length - 1].focus();
        } else if (e.key === 'ArrowRight' && active.classList.contains('tree-topic-row')) {
          e.preventDefault();
          if (active.getAttribute('aria-expanded') !== 'true') {
            active.click();
          } else {
            const firstTask = active.closest('.tree-topic')?.querySelector('.tree-task-node');
            if (firstTask instanceof HTMLElement) firstTask.focus();
          }
        } else if (e.key === 'ArrowLeft') {
          if (active.classList.contains('tree-task-node')) {
            e.preventDefault();
            const topicRow = active.closest('.tree-topic')?.querySelector('.tree-topic-row');
            if (topicRow instanceof HTMLElement) topicRow.focus();
          } else if (active.classList.contains('tree-topic-row') && active.getAttribute('aria-expanded') === 'true') {
            e.preventDefault();
            active.click();
          }
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (dom.modalProfileHelp && dom.modalProfileHelp.style.display !== 'none') {
          window.VkatProfiles.closeProfileHelp();
          return;
        }
        if (dom.pinModal && dom.pinModal.style.display !== 'none') {
          window.VkatProfiles.closePinModal();
          return;
        }
        if (dom.treeDrawer && dom.treeDrawer.classList.contains('open')) {
          closeTreeDrawer(true);
        }
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        stopTypewriter();
        if (state.gridWarp) state.gridWarp.pause();
      } else if (dom.screenStart && dom.screenStart.classList.contains('active')) {
        startTypewriter();
        if (state.gridWarp) state.gridWarp.resume();
      }
    });

    // Кнопки смены профиля
    if (dom.btnAppSwitchProfile) dom.btnAppSwitchProfile.addEventListener('click', switchProfile);
    if (dom.btnStartSwitchProfile) dom.btnStartSwitchProfile.addEventListener('click', switchProfile);

    // Профили — события вынесены в profiles.js
    window.VkatProfiles.setupProfileEvents();

    // Предупреждение о переполнении хранилища (vkat-storage-quota)
    const quotaModal = document.getElementById('modal-storage-quota');
    if (quotaModal) {
      const quotaCloseX = document.getElementById('btn-close-storage-quota-x');
      const quotaCloseOk = document.getElementById('btn-close-storage-quota-ok');
      const quotaToProfiles = document.getElementById('btn-storage-quota-profiles');
      const closeQuotaModal = () => { quotaModal.style.display = 'none'; };
      if (quotaCloseX) quotaCloseX.addEventListener('click', closeQuotaModal);
      if (quotaCloseOk) quotaCloseOk.addEventListener('click', closeQuotaModal);
      if (quotaToProfiles) {
        quotaToProfiles.addEventListener('click', () => {
          closeQuotaModal();
          switchProfile();
        });
      }
      quotaModal.addEventListener('click', (e) => {
        if (e.target === quotaModal) closeQuotaModal();
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && quotaModal.style.display !== 'none') {
          closeQuotaModal();
        }
      });
      window.addEventListener('vkat-storage-quota', () => {
        quotaModal.style.display = 'flex';
      });
    }

    // Защищённый сброс всех данных (удержание 4 секунды)
    if (dom.versionResetLabel) {
      let resetTimer = null;
      const startReset = () => {
        resetTimer = setTimeout(async () => {
          if (await window.Vkat.get('modals').confirm('Внимание: Выполнить полный сброс ВСЕХ профилей и данных тренажера на этом компьютере?')) {
            await window.VkatStorage.resetAll();
            window.location.reload();
          }
        }, 4000);
      };
      const cancelReset = () => {
        if (resetTimer) { clearTimeout(resetTimer); resetTimer = null; }
      };
      dom.versionResetLabel.addEventListener('mousedown', startReset);
      dom.versionResetLabel.addEventListener('mouseup', cancelReset);
      dom.versionResetLabel.addEventListener('mouseleave', cancelReset);
      dom.versionResetLabel.addEventListener('touchstart', startReset);
      dom.versionResetLabel.addEventListener('touchend', cancelReset);
    }

    // Сброс буфера перед уходом со страницы
    window.addEventListener('beforeunload', () => {
      if (window.VkatStorage) window.VkatStorage.flushSync();
      if (window.VkatConnect) window.VkatConnect.sessionEnd();
    });

    // Межвкладочная синхронизация прогресса
    window.addEventListener('storage', (e) => {
      if (!window.VkatStorage) return;
      const active = window.VkatStorage.getActiveProfileSync();
      if (active && e.key === (window.VkatStorage.KEYS.PROFILE_PREFIX + active.id)) {
        // Позицию не перенимаем: вторая вкладка не должна уводить эту с текущего шага,
        // иначе «Проверить» отправит видимый в редакторе код под id чужого задания.
        const topicIdx = state.currentTopicIndex;
        const taskIdx = state.currentTaskIndex;
        loadStorage().then(() => {
          state.currentTopicIndex = topicIdx;
          state.currentTaskIndex = taskIdx;
          updateCourseProgress();
          const cur = getCurrentTask();
          if (cur) window.VkatRenderers.renderStepDots(state.topics[state.currentTopicIndex]);
        });
      }
    });

    // Кнопки урока
    if (dom.btnExec) dom.btnExec.addEventListener('click', window.VkatCheckers.runStudentCode);
    dom.btnRun.addEventListener('click', window.VkatCheckers.runCheck);
    dom.btnNext.addEventListener('click', nextTask);

    if (dom.stdinEditor) {
      dom.stdinEditor.addEventListener('input', () => {
        const task = getCurrentTask();
        if (task) {
          state.codeDrafts[task.id + '_stdin'] = dom.stdinEditor.value;
          if (window.VkatStorage) {
            window.VkatStorage.saveDraftDebounced(task.id + '_stdin', dom.stdinEditor.value);
          }
        }
      });
    }
    dom.btnSkip.addEventListener('click', nextTask);

    // Теория
    dom.btnTheoryNext.addEventListener('click', () => {
      const task = getCurrentTask();
      if (task) {
        state.completedTasks.add(task.id);
        saveStorage();
        // Телеметрия CONNECT: теория закрыта без попытки
        if (window.VkatConnect) window.VkatConnect.trackItemComplete(task);
      }
      nextTask();
    });

    // Predict
    dom.btnPredictCheck.addEventListener('click', window.VkatCheckers.runPredictCheck);
    dom.btnPredictNext.addEventListener('click', nextTask);
    dom.predictInput.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if ((e.key === 'Enter' && !e.shiftKey) || ((e.ctrlKey || e.metaKey) && e.key === 'Enter')) {
        e.preventDefault();
        window.VkatCheckers.runPredictCheck();
      }
    });
    dom.predictInput.addEventListener('input', () => {
      const task = getCurrentTask();
      if (task) {
        state.codeDrafts[task.id] = dom.predictInput.value;
        if (window.VkatStorage) {
          window.VkatStorage.saveDraftDebounced(task.id, dom.predictInput.value);
        }
      }
    });

    // Quiz
    dom.btnQuizCheck.addEventListener('click', window.VkatCheckers.runQuizCheck);
    dom.btnQuizNext.addEventListener('click', nextTask);
  }

  // ─── Запуск приложения ────────────────────────────────────────────────────────

  async function startApp() {
    initDom();
    buildCourseStructure();
    setupEditor();
    setupEvents();
    window.Vkat.get('makeups').init();
    if (window.VkatLife) window.VkatLife.init();
    if (window.VkatPet) window.VkatPet.init();
    if (window.VkatSandbox) window.VkatSandbox.init();
    if (window.VkatTyping) window.VkatTyping.init();

    if (window.VkatGridWarp && dom.startGridCanvas) {
      state.gridWarp = window.VkatGridWarp.init(dom.startGridCanvas, dom.screenStart);
    }

    const activeProfile = window.VkatStorage ? window.VkatStorage.getActiveProfileSync() : null;

    if (activeProfile) {
      await loadStorage();
      const urlScreen = new URLSearchParams(window.location.search).get('screen') || (window.location.hash ? window.location.hash.slice(1) : null);
      if (urlScreen && ['start', 'lesson', 'advanced', 'projects', 'pet', 'life', 'sandbox', 'typing', 'profiles', 'finish'].includes(urlScreen)) {
        showScreen(urlScreen);
        // Экран урока сам не рисует задание: без этого прямая ссылка показывает пустой шаблон
        if (urlScreen === 'lesson') renderTask();
      } else {
        showScreen('start');
      }
      // Телеметрия CONNECT: сессия ученика (no-op без endpoint'а)
      if (window.VkatConnect) window.VkatConnect.sessionStart(activeProfile.id, activeProfile.name);
      if (window.VkatHelp) window.VkatHelp.startSession(activeProfile.id);
    } else {
      showScreen('profiles');
    }

    // Фоновая подготовка Pyodide
    if (dom.startStatus) dom.startStatus.textContent = 'Подготовка среды Python...';
    try {
      await window.CodeChecker.initPyodide();
      state.pyodideReady = true;
      if (dom.startStatus) dom.startStatus.textContent = 'Python готов к работе';
    } catch (e) {
      if (dom.startStatus) {
        dom.startStatus.textContent = 'Внимание: локальный запуск требует run.bat при строгих политиках браузера';
      }
    }
  }

  // ─── Публичный API для дочерних модулей ──────────────────────────────────────

  window.VkatApp = {
    // Состояние (read/write для модулей)
    get state() { return state; },
    get dom() { return dom; },

    // Хранилище
    loadStorage,
    saveStorage,

    // Навигация
    showScreen,
    getCurrentTask,
    renderTask,
    nextTask,
    selectTask,
    openTreeDrawer,
    closeTreeDrawer,
    startOrContinueStage,

    // Прогресс
    getStageProgress,
    updateCourseProgress,
    isRequired,
    isOptional,
    isGradable,

    // Система движения
    animate: triggerAnimation,
    prefersReducedMotion
  };

  window.addEventListener('DOMContentLoaded', startApp);

  window.Vkat.define('app', window.VkatApp);
})(window);
