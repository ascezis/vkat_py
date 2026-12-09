/**
 * вкат.py — Модуль «Тренажёр клавиатуры» (VkatTyping, app/typing.js).
 *
 * Автономная разминка программиста: 5 режимов генерации текста, таймеры замера
 * (30с / 60с / 3 мин / 5 мин / без времени), уровень сложности (база / полный),
 * табуляция Tab, автопары IDE, детектор раскладки RU -> EN и схема клавиатуры.
 *
 * Архитектурные принципы:
 *   1. Zero-Build, Vanilla JS, без внешних зависимостей и без Pyodide.
 *   2. Хранение настроек и рекордов — только через VkatStorage (под активный профиль).
 *   3. Работает при загрузке в Node vm-контексте (DOM трогается только в init/enter).
 */

(function (window) {
  'use strict';

  const TYPING_DRAFT_KEY = '__typing__';

  const TIMED_SECONDS = {
    '30s': 30,
    '60s': 60,
    '3m': 180,
    '5m': 300
  };

  const DEFAULT_STORED = {
    settings: {
      packId: 'code',
      level: 'full',
      roundMode: '60s',
      strictMode: true,
      tabAsSpaces: true,
      autoPairs: true,
      showKeyboard: true
    },
    bestCpmByPack: {}
  };

  /** @type {Record<string, any>} */
  const dom = {};
  let stored = cloneStored();
  let keyboard = /** @type {any} */ (null);
  let session = /** @type {any} */ (null);
  let timerId = /** @type {any} */ (null);
  let typingIdleTimer = /** @type {any} */ (null);
  let escConfirmTimer = /** @type {any} */ (null);
  let escPendingConfirm = false;
  let repeatBlocked = false;
  let activeCursorEl = /** @type {HTMLElement|null} */ (null);

  const appState = {
    active: false,
    previousScreen: 'start',
    packId: 'code',
    level: 'full',
    roundMode: '60s',
    strictMode: true,
    tabAsSpaces: true,
    autoPairs: true,
    showKeyboard: true,
    roundFinished: false,
    focused: false
  };

  function cloneStored() {
    return JSON.parse(JSON.stringify(DEFAULT_STORED));
  }

  function parseStoredDraft(raw) {
    const base = cloneStored();
    if (typeof raw !== 'string' || !raw.trim()) return base;
    try {
      const parsed = JSON.parse(raw);
      return {
        settings: Object.assign(base.settings, (parsed && parsed.settings) || {}),
        bestCpmByPack: Object.assign({}, (parsed && parsed.bestCpmByPack) || {})
      };
    } catch (e) {
      return base;
    }
  }

  function persistStored(immediate) {
    if (!window.VkatStorage) return;
    const json = JSON.stringify(stored);
    window.VkatStorage.saveDraftDebounced(TYPING_DRAFT_KEY, json);
    if (immediate) window.VkatStorage.flushSync();
  }

  function applySettingsFromStored() {
    const s = stored.settings;
    appState.packId = ['words', 'code', 'blocks', 'texts', 'stress'].includes(s.packId) ? s.packId : 'code';
    appState.level = ['base', 'full'].includes(s.level) ? s.level : 'full';
    appState.roundMode = ['30s', '60s', '3m', '5m', 'free'].includes(s.roundMode) ? s.roundMode : '60s';
    appState.strictMode = typeof s.strictMode === 'boolean' ? s.strictMode : true;
    appState.tabAsSpaces = typeof s.tabAsSpaces === 'boolean' ? s.tabAsSpaces : true;
    appState.autoPairs = typeof s.autoPairs === 'boolean' ? s.autoPairs : true;
    appState.showKeyboard = typeof s.showKeyboard === 'boolean' ? s.showKeyboard : true;
  }

  function saveSettings(partial) {
    stored.settings = Object.assign({}, stored.settings, partial || {});
    persistStored(false);
  }

  function cacheDom() {
    if (typeof document === 'undefined' || !document.getElementById) return;
    dom.btnBack = document.getElementById('btn-typing-back');
    dom.modeTabs = document.getElementById('typing-mode-tabs');
    dom.kbBtn = document.getElementById('btn-typing-kb');
    dom.progressFill = document.getElementById('typing-progress-fill');

    dom.roundBtns = document.querySelectorAll('[data-typing-round]');
    dom.levelBtns = document.querySelectorAll('[data-typing-level]');
    dom.strictBtn = document.getElementById('btn-typing-strict');
    dom.tabBtn = document.getElementById('btn-typing-tab');
    dom.pairsBtn = document.getElementById('btn-typing-pairs');
    dom.btnFinishNow = document.getElementById('btn-typing-finish');
    dom.btnRestart = document.getElementById('btn-typing-restart');
    dom.btnSkip = document.getElementById('btn-typing-skip');

    dom.metricCpm = document.getElementById('typing-metric-cpm');
    dom.metricAcc = document.getElementById('typing-metric-acc');
    dom.metricErr = document.getElementById('typing-metric-err');
    dom.metricTimer = document.getElementById('typing-metric-timer');
    dom.hudBest = document.getElementById('typing-hud-best');
    dom.snippetTag = document.getElementById('typing-snippet-tag');

    dom.editorShell = document.getElementById('typing-editor-shell');
    dom.hiddenInput = document.getElementById('typing-input');
    dom.caret = document.getElementById('typing-caret');
    dom.codeLines = document.getElementById('typing-code-lines');
    dom.focusBanner = document.getElementById('typing-focus-banner');
    dom.statusHint = document.getElementById('typing-status-hint');

    dom.keyboardPanel = document.getElementById('typing-keyboard-panel');
    dom.summaryCard = document.getElementById('typing-summary-card');
    dom.summarySub = document.getElementById('typing-summary-sub');
    dom.sumCpm = document.getElementById('typing-sum-cpm');
    dom.sumWpm = document.getElementById('typing-sum-wpm');
    dom.sumAcc = document.getElementById('typing-sum-acc');
    dom.sumLayout = document.getElementById('typing-sum-layout');
    dom.summaryWeak = document.getElementById('typing-summary-weak');
    dom.btnSummaryRepeat = document.getElementById('btn-typing-repeat');

    dom.bottomMode = document.getElementById('typing-bottom-mode');
    dom.bottomStep = document.getElementById('typing-bottom-step');
  }

  function getPackTitle(packId) {
    const packs = window.TYPING_PACKS || [];
    const found = packs.find(p => p.id === packId);
    return found ? found.label : packId;
  }

  function timedLimitSec() {
    return TIMED_SECONDS[appState.roundMode] || 0;
  }

  function formatDuration(totalSec) {
    const s = Math.max(0, Math.floor(totalSec));
    if (timedLimitSec() > 0 && timedLimitSec() <= 60 && s <= 60) {
      return `${s}с`;
    }
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function bestKey() {
    return `${appState.packId}:${appState.level}`;
  }

  function focusInput() {
    if (!appState.active || !dom.hiddenInput || appState.roundFinished) return;
    dom.hiddenInput.focus({ preventScroll: true });
  }

  function stopTimer() {
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function clearEscConfirm() {
    escPendingConfirm = false;
    if (escConfirmTimer) {
      clearTimeout(escConfirmTimer);
      escConfirmTimer = null;
    }
  }

  function clearIdleTimer() {
    if (typingIdleTimer) {
      clearTimeout(typingIdleTimer);
      typingIdleTimer = null;
    }
  }

  function ensureTimerRunning() {
    if (timerId || !appState.active) return;
    timerId = setInterval(() => {
      if (!appState.active || !session || appState.roundFinished) {
        stopTimer();
        return;
      }
      const metrics = session.getMetrics(Date.now());
      const limitSec = timedLimitSec();
      if (limitSec > 0 && metrics.elapsedMs >= limitSec * 1000) {
        completeRound();
        return;
      }
      renderHeaderMetrics(metrics);
    }, 200);
  }

  function startRound() {
    if (!window.TypingEngine || !window.TypingGenerator) return;
    stopTimer();
    clearEscConfirm();
    appState.roundFinished = false;

    session = window.TypingEngine.createSession({
      strictMode: appState.strictMode,
      tabAsSpaces: appState.tabAsSpaces,
      autoPairs: appState.autoPairs
    });

    if (dom.summaryCard) dom.summaryCard.hidden = true;
    if (dom.editorShell) dom.editorShell.hidden = false;
    if (dom.keyboardPanel) dom.keyboardPanel.hidden = !appState.showKeyboard;

    loadNextSnippet();
    renderControls();
    focusInput();
  }

  function loadNextSnippet() {
    const snippet = window.TypingGenerator.generate(appState.packId, appState.level);
    session.loadSnippet(snippet);

    if (dom.snippetTag) dom.snippetTag.textContent = snippet.tag || 'python';
    if (dom.codeLines) {
      const isMulti = String(snippet.code || '').indexOf('\n') !== -1;
      const isProse = appState.packId === 'texts' || appState.packId === 'words';
      dom.codeLines.classList.toggle('is-multiline', isMulti);
      dom.codeLines.classList.toggle('is-prose', isProse && !isMulti);
      dom.codeLines.scrollTop = 0;
      dom.codeLines.scrollLeft = 0;
      dom.codeLines.classList.remove('is-entering');
      void dom.codeLines.offsetWidth;
      dom.codeLines.classList.add('is-entering');
    }

    renderCode(true);
    const metrics = session.getMetrics(Date.now());
    renderHeaderMetrics(metrics);
    renderBottomBar(metrics);
  }

  function completeRound() {
    if (appState.roundFinished || !session) return;
    stopTimer();
    appState.roundFinished = true;

    const summary = session.finish(Date.now());
    const key = bestKey();
    const prevBest = stored.bestCpmByPack[key] || 0;
    if (summary.cpm > prevBest && summary.correctKeystrokes >= 15) {
      stored.bestCpmByPack[key] = summary.cpm;
      persistStored(true);
    }

    if (window.VkatConnect && typeof window.VkatConnect.trackTypingRound === 'function') {
      window.VkatConnect.trackTypingRound({
        packId: appState.packId,
        level: appState.level,
        roundMode: appState.roundMode,
        cpm: summary.cpm,
        wpm: summary.wpm,
        accuracy: summary.accuracy,
        layoutErrors: summary.layoutErrors,
        completedSnippets: summary.completedSnippets,
        rawKeystrokes: summary.rawKeystrokes
      });
    }

    if (dom.editorShell) dom.editorShell.hidden = true;
    if (dom.keyboardPanel) dom.keyboardPanel.hidden = true;
    if (dom.summaryCard) dom.summaryCard.hidden = false;

    const packLabel = getPackTitle(appState.packId);
    if (dom.summarySub) {
      dom.summarySub.textContent = `${packLabel} · фрагментов: ${summary.completedSnippets} · нажатий: ${summary.rawKeystrokes}`;
    }
    if (dom.sumCpm) dom.sumCpm.textContent = String(summary.cpm);
    if (dom.sumWpm) dom.sumWpm.textContent = String(summary.wpm);
    if (dom.sumAcc) dom.sumAcc.textContent = `${summary.accuracy}%`;
    if (dom.sumLayout) dom.sumLayout.textContent = String(summary.layoutErrors);

    if (dom.summaryWeak) {
      dom.summaryWeak.innerHTML = '';
      if (summary.topMissed && summary.topMissed.length) {
        const lbl = document.createElement('span');
        lbl.textContent = 'промахи раунда:';
        dom.summaryWeak.appendChild(lbl);
        summary.topMissed.forEach(item => {
          const badge = document.createElement('span');
          badge.className = 'keycap is-orange';
          badge.textContent = `${item.label} ×${item.count}`;
          dom.summaryWeak.appendChild(badge);
        });
      } else {
        const clean = document.createElement('span');
        clean.textContent = '✓ без промахов';
        dom.summaryWeak.appendChild(clean);
      }
    }

    renderHeaderMetrics(summary);
    renderBottomBar(summary);
    renderControls();
  }

  // ─── Каретка и рендер кода ────────────────────────────────────────────────

  function markTypingActivity() {
    if (!dom.caret) return;
    dom.caret.classList.add('is-typing');
    clearIdleTimer();
    typingIdleTimer = setTimeout(() => {
      if (dom.caret) dom.caret.classList.remove('is-typing');
    }, 650);
  }

  function positionCaret(instant) {
    if (!appState.active || !dom.caret || !dom.caret.parentElement) return;
    if (!activeCursorEl) {
      dom.caret.style.opacity = '0';
      return;
    }

    if (dom.codeLines && (dom.codeLines.scrollHeight > dom.codeLines.clientHeight || dom.codeLines.scrollWidth > dom.codeLines.clientWidth)) {
      const linesRect = dom.codeLines.getBoundingClientRect();
      const preRect = activeCursorEl.getBoundingClientRect();
      if (preRect.bottom > linesRect.bottom - 14) {
        dom.codeLines.scrollTop += preRect.bottom - (linesRect.bottom - 14);
      } else if (preRect.top < linesRect.top + 8) {
        dom.codeLines.scrollTop -= (linesRect.top + 8) - preRect.top;
      }
      if (preRect.right > linesRect.right - 20) {
        dom.codeLines.scrollLeft += preRect.right - (linesRect.right - 20);
      } else if (preRect.left < linesRect.left + 28) {
        dom.codeLines.scrollLeft -= (linesRect.left + 28) - preRect.left;
      }
    }

    const stageRect = dom.caret.parentElement.getBoundingClientRect();
    const curRect = activeCursorEl.getBoundingClientRect();
    if (!curRect.height) return;

    const x = Math.round(curRect.left - stageRect.left);
    const y = Math.round(curRect.top - stageRect.top);
    const h = Math.max(20, Math.round(curRect.height));

    if (instant) {
      dom.caret.classList.add('is-instant');
    }
    dom.caret.style.opacity = '';
    dom.caret.style.height = `${h}px`;
    dom.caret.style.transform = `translate3d(${x}px, ${y}px, 0)`;

    if (instant) {
      void dom.caret.offsetWidth;
      requestAnimationFrame(() => {
        if (dom.caret) dom.caret.classList.remove('is-instant');
      });
    }
  }

  function renderCode(instantCaret) {
    if (!dom.codeLines || !session) return;
    const st = session.getState();
    const chars = st.chars;
    const pos = st.pos;

    activeCursorEl = null;
    dom.codeLines.innerHTML = '';

    let lineNum = 1;
    let currentLineFound = false;

    function createLineEl(num) {
      const row = document.createElement('div');
      row.className = 'code-line';
      const numEl = document.createElement('span');
      numEl.className = 'line-num';
      numEl.textContent = String(num);
      const bodyEl = document.createElement('span');
      bodyEl.className = 'line-chars';
      row.appendChild(numEl);
      row.appendChild(bodyEl);
      return { row, numEl, bodyEl };
    }

    let currentLine = createLineEl(lineNum);
    let colInLine = 0;
    let inLeadingIndent = true;

    for (let i = 0; i < chars.length; i++) {
      const cell = chars[i];
      const isCursor = i === pos;
      if (isCursor && !currentLineFound) {
        currentLine.numEl.classList.add('is-current-line');
        currentLineFound = true;
      }

      if (cell.expected === '\n') {
        const nl = document.createElement('span');
        nl.className = 'ch ch-nl';
        if (cell.state === 'err') nl.classList.add('ch-err');
        if (isCursor) {
          nl.classList.add('ch-cur');
          activeCursorEl = nl;
        }
        nl.textContent = '↵';
        currentLine.bodyEl.appendChild(nl);

        dom.codeLines.appendChild(currentLine.row);
        lineNum += 1;
        colInLine = 0;
        inLeadingIndent = true;
        currentLine = createLineEl(lineNum);
        continue;
      }

      if (cell.expected !== ' ') {
        inLeadingIndent = false;
      }

      const span = document.createElement('span');
      span.className = 'ch';

      if (cell.expected === ' ') {
        const isIndentHead = appState.tabAsSpaces && inLeadingIndent && (colInLine % 4 === 0);
        if (cell.state === 'err') {
          span.classList.add('ch-space-err');
          span.textContent = '·';
        } else if (isIndentHead) {
          if (cell.state === 'ok' || cell.state === 'fixed') {
            span.classList.add('ch-tab-ok');
            span.textContent = ' ';
          } else {
            span.classList.add('ch-tab-pending');
            span.textContent = '⇥';
          }
        } else {
          if (appState.tabAsSpaces && inLeadingIndent && (colInLine % 4 === 0)) {
            span.classList.add('ch-tab-guide');
          }
          span.classList.add(cell.state === 'ok' || cell.state === 'fixed' ? 'ch-space-ok' : 'ch-space-pending');
          span.textContent = ' ';
        }
      } else {
        span.textContent = cell.expected;
        if (cell.state === 'ok') span.classList.add('ch-ok');
        else if (cell.state === 'fixed') span.classList.add('ch-fixed');
        else if (cell.state === 'autoclosed') span.classList.add('ch-autoclosed');
        else if (cell.state === 'err') span.classList.add('ch-err');
        else span.classList.add('ch-pending');
      }

      if (isCursor) {
        span.classList.add('ch-cur');
        activeCursorEl = span;
      }

      currentLine.bodyEl.appendChild(span);
      colInLine += 1;
    }

    if (pos >= chars.length) {
      if (!currentLineFound) currentLine.numEl.classList.add('is-current-line');
      const eof = document.createElement('span');
      eof.className = 'ch ch-cur ch-eof';
      eof.innerHTML = '&nbsp;';
      activeCursorEl = eof;
      currentLine.bodyEl.appendChild(eof);
    }
    dom.codeLines.appendChild(currentLine.row);
    positionCaret(Boolean(instantCaret));
  }

  function renderHeaderMetrics(metrics) {
    if (dom.metricCpm) dom.metricCpm.textContent = String(metrics.cpm);
    if (dom.metricAcc) dom.metricAcc.textContent = `${metrics.accuracy}%`;
    if (dom.metricErr) dom.metricErr.textContent = String(metrics.errorKeystrokes);

    const limitSec = timedLimitSec();
    if (dom.metricTimer) {
      if (limitSec > 0) {
        const leftSec = Math.max(0, Math.ceil((limitSec * 1000 - metrics.elapsedMs) / 1000));
        dom.metricTimer.textContent = formatDuration(leftSec);
        dom.metricTimer.classList.add('is-accent');
      } else {
        const sec = Math.floor(metrics.elapsedMs / 1000);
        dom.metricTimer.textContent = formatDuration(sec);
        dom.metricTimer.classList.remove('is-accent');
      }
    }

    if (dom.hudBest) {
      const best = stored.bestCpmByPack[bestKey()] || 0;
      dom.hudBest.textContent = best > 0 ? `рекорд: ${best} cpm` : 'рекорд: —';
    }

    if (dom.progressFill) {
      let pct = 0;
      if (limitSec > 0) {
        pct = Math.min(100, (metrics.elapsedMs / (limitSec * 1000)) * 100);
      } else {
        pct = metrics.snippetProgress * 100;
      }
      dom.progressFill.style.width = `${pct.toFixed(1)}%`;
    }

    if (dom.statusHint) {
      dom.statusHint.textContent = '';
      dom.statusHint.classList.remove('is-error');
      if (dom.editorShell) dom.editorShell.classList.remove('has-layout-error');

      if (escPendingConfirm) {
        dom.statusHint.textContent = 'нажми Esc ещё раз, чтобы сбросить текущий замер';
      } else if (metrics.lastError && metrics.lastError.layoutMismatch) {
        dom.statusHint.classList.add('is-error');
        if (dom.editorShell) dom.editorShell.classList.add('has-layout-error');
        dom.statusHint.textContent = '× включена раскладка RU — переключи на EN (Alt+Shift / Win+Space)';
      } else if (metrics.hasOpenErrors && metrics.nextChar === null) {
        dom.statusHint.classList.add('is-error');
        dom.statusHint.textContent = '× в строке остались ошибки — исправь через Backspace';
      }
    }

    if (keyboard && appState.showKeyboard) {
      keyboard.highlight(metrics.keyHint, metrics.canTabIndent);
    }
  }

  function renderBottomBar(metrics) {
    if (dom.bottomMode) {
      dom.bottomMode.textContent = `python · ${getPackTitle(appState.packId)}`;
    }
    if (dom.bottomStep) {
      const limit = timedLimitSec();
      const modeText = limit > 0 ? `замер ${formatDuration(limit)}` : 'без времени';
      dom.bottomStep.textContent = `${modeText} · пройдено фрагментов: ${metrics.completedSnippets}`;
    }
  }

  function renderControls() {
    if (dom.modeTabs) {
      const tabs = dom.modeTabs.querySelectorAll('.mode-tab');
      tabs.forEach((/** @type {HTMLElement} */ btn) => {
        btn.classList.toggle('is-active', btn.dataset.pack === appState.packId);
      });
    }

    if (dom.roundBtns) {
      dom.roundBtns.forEach((/** @type {HTMLElement} */ btn) => {
        btn.classList.toggle('is-active', btn.dataset.typingRound === appState.roundMode);
      });
    }

    if (dom.levelBtns) {
      dom.levelBtns.forEach((/** @type {HTMLElement} */ btn) => {
        btn.classList.toggle('is-active', btn.dataset.typingLevel === appState.level);
      });
    }

    if (dom.strictBtn) {
      dom.strictBtn.classList.toggle('is-toggle-on', appState.strictMode);
    }
    if (dom.tabBtn) {
      dom.tabBtn.classList.toggle('is-toggle-on', appState.tabAsSpaces);
    }
    if (dom.pairsBtn) {
      dom.pairsBtn.classList.toggle('is-toggle-on', appState.autoPairs);
    }
    if (dom.kbBtn) {
      dom.kbBtn.classList.toggle('is-active', appState.showKeyboard);
      dom.kbBtn.textContent = appState.showKeyboard ? 'клавиатура: вкл' : 'клавиатура: выкл';
    }
    if (dom.btnFinishNow) {
      dom.btnFinishNow.hidden = appState.roundMode !== 'free' || appState.roundFinished;
    }
  }

  // ─── События ──────────────────────────────────────────────────────────────

  function applyResult(res, rawChar) {
    if (!res || !appState.active) return;
    markTypingActivity();

    if (res.spamIgnored) {
      if (keyboard && appState.showKeyboard) keyboard.flashError(rawChar);
      return;
    }

    if (keyboard && appState.showKeyboard) {
      if (res.correct === false) keyboard.flashError(rawChar);
      else if (res.correct === true) keyboard.flashPress(rawChar);
    }
    ensureTimerRunning();

    if (res.snippetDone) {
      loadNextSnippet();
      return;
    }
    renderCode(false);
    if (res.correct === false && activeCursorEl) {
      activeCursorEl.classList.remove('is-err-pulse');
      void activeCursorEl.offsetWidth;
      activeCursorEl.classList.add('is-err-pulse');
    }
    const metrics = session.getMetrics(Date.now());
    renderHeaderMetrics(metrics);
    renderBottomBar(metrics);
  }

  function setupEvents() {
    if (dom.btnBack) {
      dom.btnBack.addEventListener('click', () => {
        if (window.VkatApp) {
          window.VkatApp.showScreen(appState.previousScreen || 'start');
        }
      });
    }

    if (dom.editorShell) {
      dom.editorShell.addEventListener('mousedown', (e) => {
        e.preventDefault();
        focusInput();
      });
    }

    if (dom.hiddenInput) {
      dom.hiddenInput.addEventListener('focus', () => {
        appState.focused = true;
        if (dom.editorShell) dom.editorShell.classList.add('is-focused');
        if (dom.focusBanner) dom.focusBanner.hidden = true;
      });

      dom.hiddenInput.addEventListener('blur', () => {
        appState.focused = false;
        repeatBlocked = false;
        if (dom.editorShell) dom.editorShell.classList.remove('is-focused');
        if (dom.focusBanner && appState.active && !appState.roundFinished) {
          dom.focusBanner.hidden = false;
        }
      });

      dom.hiddenInput.addEventListener('paste', (e) => {
        e.preventDefault();
      });

      dom.hiddenInput.addEventListener('keyup', () => {
        repeatBlocked = false;
      });

      dom.hiddenInput.addEventListener('keydown', (e) => {
        if (!appState.active || appState.roundFinished || !session) return;

        // Глушим автоповтор при зажатой клавише (пробел, буквы, Tab, Enter),
        // оставляя удержание только для Backspace.
        if (e.repeat && e.key !== 'Backspace') {
          e.preventDefault();
          repeatBlocked = true;
          return;
        }
        repeatBlocked = false;

        if (e.key === 'Escape') {
          e.preventDefault();
          const m = session.getMetrics(Date.now());
          if (!escPendingConfirm && m.elapsedMs > 5000 && m.rawKeystrokes > 10) {
            escPendingConfirm = true;
            renderHeaderMetrics(m);
            escConfirmTimer = setTimeout(() => {
              escPendingConfirm = false;
              if (session && appState.active) renderHeaderMetrics(session.getMetrics(Date.now()));
            }, 2200);
            return;
          }
          startRound();
          return;
        }
        clearEscConfirm();

        if (e.ctrlKey && e.key === 'Enter') {
          e.preventDefault();
          loadNextSnippet();
          return;
        }
        if (e.key === 'Tab') {
          e.preventDefault();
          applyResult(session.handleTab(Date.now()), '\t');
          return;
        }
        if (e.key === 'Enter') {
          e.preventDefault();
          applyResult(session.handleEnter(Date.now()), '\n');
          return;
        }
        if (e.key === 'Backspace') {
          e.preventDefault();
          if (session.handleBackspace()) {
            renderCode(false);
            const metrics = session.getMetrics(Date.now());
            renderHeaderMetrics(metrics);
            renderBottomBar(metrics);
          }
        }
      });

      dom.hiddenInput.addEventListener('input', () => {
        const val = dom.hiddenInput.value;
        dom.hiddenInput.value = '';
        if (repeatBlocked || !val || !appState.active || appState.roundFinished || !session) return;
        for (const ch of val) {
          if (ch === '\n' || ch === '\r') {
            applyResult(session.handleEnter(Date.now()), '\n');
          } else {
            applyResult(session.handleChar(ch, Date.now()), ch);
          }
        }
      });
    }

    if (dom.modeTabs) {
      dom.modeTabs.addEventListener('click', (e) => {
        const target = /** @type {HTMLElement|null} */ (e.target);
        const btn = target ? /** @type {HTMLElement|null} */ (target.closest('.mode-tab')) : null;
        if (!btn) return;
        const nextPack = btn.dataset.pack;
        if (!nextPack) return;
        appState.packId = nextPack;
        saveSettings({ packId: nextPack });
        startRound();
      });
    }

    if (dom.roundBtns) {
      dom.roundBtns.forEach((/** @type {HTMLElement} */ btn) => {
        btn.addEventListener('click', () => {
          appState.roundMode = btn.dataset.typingRound || '60s';
          saveSettings({ roundMode: appState.roundMode });
          startRound();
        });
      });
    }

    if (dom.levelBtns) {
      dom.levelBtns.forEach((/** @type {HTMLElement} */ btn) => {
        btn.addEventListener('click', () => {
          appState.level = btn.dataset.typingLevel || 'full';
          saveSettings({ level: appState.level });
          startRound();
        });
      });
    }

    if (dom.strictBtn) {
      dom.strictBtn.addEventListener('click', () => {
        appState.strictMode = !appState.strictMode;
        saveSettings({ strictMode: appState.strictMode });
        if (session) session.setOptions({ strictMode: appState.strictMode });
        renderControls();
        focusInput();
      });
    }

    if (dom.tabBtn) {
      dom.tabBtn.addEventListener('click', () => {
        appState.tabAsSpaces = !appState.tabAsSpaces;
        saveSettings({ tabAsSpaces: appState.tabAsSpaces });
        if (session) session.setOptions({ tabAsSpaces: appState.tabAsSpaces });
        renderControls();
        renderCode(true);
        if (session) renderHeaderMetrics(session.getMetrics(Date.now()));
        focusInput();
      });
    }

    if (dom.pairsBtn) {
      dom.pairsBtn.addEventListener('click', () => {
        appState.autoPairs = !appState.autoPairs;
        saveSettings({ autoPairs: appState.autoPairs });
        if (session) session.setOptions({ autoPairs: appState.autoPairs });
        renderControls();
        focusInput();
      });
    }

    if (dom.kbBtn) {
      dom.kbBtn.addEventListener('click', () => {
        appState.showKeyboard = !appState.showKeyboard;
        saveSettings({ showKeyboard: appState.showKeyboard });
        if (dom.keyboardPanel && !appState.roundFinished) {
          dom.keyboardPanel.hidden = !appState.showKeyboard;
        }
        renderControls();
        if (session && appState.showKeyboard) {
          renderHeaderMetrics(session.getMetrics(Date.now()));
        }
        focusInput();
      });
    }

    if (dom.btnRestart) {
      dom.btnRestart.addEventListener('click', startRound);
    }

    if (dom.btnSkip) {
      dom.btnSkip.addEventListener('click', () => {
        if (appState.roundFinished || !session) return;
        loadNextSnippet();
        focusInput();
      });
    }

    if (dom.btnFinishNow) {
      dom.btnFinishNow.addEventListener('click', completeRound);
    }

    if (dom.btnSummaryRepeat) {
      dom.btnSummaryRepeat.addEventListener('click', startRound);
    }

    if (dom.codeLines) {
      dom.codeLines.addEventListener('scroll', () => positionCaret(true));
    }
    window.addEventListener('resize', () => {
      if (appState.active) positionCaret(true);
    });
  }

  // ─── Жизненный цикл экрана (как у VkatSandbox) ────────────────────────────

  function enter(prevScreen) {
    appState.active = true;
    if (prevScreen && prevScreen !== 'typing') {
      appState.previousScreen = prevScreen;
    }

    const startWithData = (raw) => {
      if (!appState.active) return;
      stored = parseStoredDraft(raw);
      applySettingsFromStored();
      startRound();
      const docFonts = /** @type {any} */ (document).fonts;
      if (typeof document !== 'undefined' && docFonts && docFonts.ready) {
        docFonts.ready.then(() => {
          if (appState.active) positionCaret(true);
        });
      }
    };

    if (window.VkatStorage) {
      window.VkatStorage.flushSync();
      window.VkatStorage.load()
        .then(data => startWithData(data && data.drafts ? data.drafts[TYPING_DRAFT_KEY] : null))
        .catch(() => startWithData(null));
    } else {
      startWithData(null);
    }
  }

  function leave() {
    appState.active = false;
    repeatBlocked = false;
    stopTimer();
    clearEscConfirm();
    clearIdleTimer();
    if (dom.hiddenInput && appState.focused) {
      dom.hiddenInput.blur();
    }
    if (window.VkatStorage) {
      window.VkatStorage.flushSync();
    }
  }

  function init() {
    cacheDom();
    if (dom.keyboardPanel && window.TypingKeyboard) {
      keyboard = window.TypingKeyboard.create(dom.keyboardPanel);
    }
    setupEvents();
  }

  window.VkatTyping = {
    init,
    enter,
    leave,
    startRound,
    _state: appState
  };

  window.Vkat.define('typing', window.VkatTyping);
})(typeof window !== 'undefined' ? window : globalThis);
