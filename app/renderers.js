/**
 * вкат.py — Рендереры типов учебных элементов и UI курса
 *
 * Модуль содержит чистые функции отрисовки каждого типа шага,
 * а также вспомогательный рендер навигационных элементов:
 *
 *   renderTheoryView(task)   — теория (блоки p / code / list / table / note)
 *   renderCodeView(task)     — задание на написание кода с редактором
 *   renderPredictView(task)  — предсказание вывода программы
 *   renderQuizView(task)     — проверочный вопрос с вариантами ответа
 *
 *   renderStageCards()       — карточки этапов курса
 *   renderStepDots(topic)    — точки шагов в боттомбаре
 *   renderCourseTree()       — выдвижное дерево тем/этапов
 *   renderVisual(topic)      — SVG-схема-иллюстрация темы
 *   fitVisual()              — подстройка размера схемы под контейнер
 *
 * Зависимости (глобальные):
 *   window.VkatApp.dom           — кэш DOM-элементов
 *   window.VkatApp.state         — состояние приложения
 *   window.PythonHighlighter     — подсветка синтаксиса (highlighter.js)
 *   window.Glyphs                — SVG-иллюстрации тем (glyphs.js)
 */

(function (window) {
  'use strict';

  // ─── Утилиты ──────────────────────────────────────────────────────────────────

  let hintCloseTimer = null;
  let hintCloseCleanup = null;
  let lastBankViewKey = null;

  function cancelHintClose(hintContent) {
    if (hintCloseTimer) {
      clearTimeout(hintCloseTimer);
      hintCloseTimer = null;
    }
    if (hintCloseCleanup && hintContent && typeof hintContent.removeEventListener === 'function') {
      hintContent.removeEventListener('animationend', hintCloseCleanup);
    }
    hintCloseCleanup = null;
    if (hintContent && hintContent.classList) {
      hintContent.classList.remove('is-closing');
    }
  }

  function animateEl(el, cls, fallbackMs = 240) {
    if (window.VkatApp && typeof window.VkatApp.animate === 'function') {
      window.VkatApp.animate(el, cls, [cls], fallbackMs);
    }
  }

  function animateTaskTransition(rightPane) {
    const dom = window.VkatApp.dom;
    if (!dom.screenLesson || dom.screenLesson.classList.contains('screen-enter')) return;
    const explainPane = dom.mainPanes ? dom.mainPanes.querySelector('.pane-explain') : null;
    animateEl(explainPane, 'motion-panel-in', 240);
    animateEl(rightPane, 'motion-panel-in', 240);
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderCodeExample({ code, output }) {
    const highlighted = window.PythonHighlighter
      ? window.PythonHighlighter.highlightCode(code)
      : escapeHtml(code);
    const outputPanel = output !== undefined && output !== ''
      ? `<div class="example-output"><div class="example-output-label">Вывод</div><pre class="out">${escapeHtml(String(output))}</pre></div>`
      : '';
    return `<div class="example-code">${highlighted}</div>${outputPanel}`;
  }

  function bankButton(label, open) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', open);
    return button;
  }

  function renderSolutionBank(taskId, topicId) {
    const { dom, state } = window.VkatApp;
    const solution = state.solutionsByTask.get(taskId);
    const topics = state.topics.map(topic => ({
      topic, tasks: topic.items.filter(task => state.solutionsByTask.has(task.id))
    })).filter(group => group.tasks.length);
    const current = topics.find(({ topic, tasks }) =>
      solution ? tasks.some(task => task.id === taskId) : topic.id === topicId);
    const countLabel = n => n + ' ' + pluralize(n, 'разбор', 'разбора', 'разборов');

    dom.solutionBankPath.replaceChildren();
    dom.solutionBankPath.hidden = !current;
    if (current) {
      dom.solutionBankPath.append(bankButton('Банк решений', () => renderSolutionBank()), ' / ');
      if (solution) {
        dom.solutionBankPath.append(bankButton(current.topic.title,
          () => renderSolutionBank(null, current.topic.id)));
      } else {
        dom.solutionBankPath.append(current.topic.title);
      }
    }

    const title = solution?.title || current?.topic.title || 'Банк решений';
    const task = current?.tasks.find(item => item.id === taskId);
    const context = solution ? task?.title !== title && task?.title
      : state.stages.find(stage => stage.id === current?.topic.stageId)?.title;
    const contextLabel = document.getElementById('solution-bank-context');
    contextLabel.textContent = context || '';
    contextLabel.hidden = !context;
    dom.solutionBankTitle.textContent = title;
    dom.solutionBankCount.textContent = solution ? '' : current ? countLabel(current.tasks.length)
      : topics.length + ' ' + pluralize(topics.length, 'тема', 'темы', 'тем') + ' · ' + countLabel(state.solutionsByTask.size);
    dom.solutionBankList.replaceChildren();
    dom.solutionBankList.hidden = Boolean(solution);
    dom.solutionBankArticle.hidden = !solution;
    dom.solutionBankArticle.replaceChildren();
    dom.screenSolutionBank.scrollTop = 0;
    window.scrollTo(0, 0);
    dom.solutionBankTitle.focus({ preventScroll: true });

    const nextBankKey = solution ? ('sol:' + taskId) : current ? ('topic:' + current.topic.id) : 'root';
    const shouldAnimateBank = dom.screenSolutionBank &&
      !dom.screenSolutionBank.classList.contains('screen-enter') &&
      lastBankViewKey !== nextBankKey;
    lastBankViewKey = nextBankKey;

    if (!current) {
      dom.solutionBankList.classList.remove('solution-task-list');
      for (const { topic, tasks } of topics) {
        const card = bankButton('', () => renderSolutionBank(null, topic.id));
        card.className = 'solution-topic-card';
        card.innerHTML = `<span class="solution-topic-diagram" aria-hidden="true">${window.Glyphs.draw(topic.id)}</span>
          <span class="solution-topic-body"><strong>${escapeHtml(topic.title)}</strong>
          <span class="solution-topic-meta">${countLabel(tasks.length)}<span aria-hidden="true">→</span></span></span>`;
        dom.solutionBankList.append(card);
      }
      if (shouldAnimateBank) {
        animateEl(dom.solutionBankTitle?.parentElement, 'motion-panel-in', 240);
        animateEl(dom.solutionBankList, 'motion-panel-in', 240);
      }
      return;
    }

    if (!solution) {
      dom.solutionBankList.classList.add('solution-task-list');
      for (const task of current.tasks) {
        const button = bankButton('', () => renderSolutionBank(task.id));
        const lessonStep = current.topic.items.indexOf(task) + 1;
        const stepLabel = document.createElement('span');
        stepLabel.className = 'solution-task-step';
        stepLabel.textContent = 'Шаг ' + lessonStep;
        const taskTitle = document.createElement('strong');
        taskTitle.textContent = task.title;
        const arrow = document.createElement('span');
        arrow.setAttribute('aria-hidden', 'true');
        arrow.className = 'solution-task-arrow';
        arrow.textContent = '→';
        button.append(stepLabel, taskTitle, arrow);
        dom.solutionBankList.append(button);
      }
      if (shouldAnimateBank) {
        animateEl(dom.solutionBankTitle?.parentElement, 'motion-panel-in', 240);
        animateEl(dom.solutionBankList, 'motion-panel-in', 240);
      }
      return;
    }

    dom.solutionBankArticle.innerHTML = `
      <div class="solution-explanation">
        <p class="solution-intro">${escapeHtml(solution.intro)}</p>
        <ol class="solution-steps">
          ${solution.steps.map(step => `<li><h2>${escapeHtml(step.title)}</h2><p>${escapeHtml(step.text)}</p></li>`).join('')}
        </ol>
      </div>
      <section class="solution-code" aria-labelledby="solution-code-title">
        <h2 id="solution-code-title">Решение целиком</h2>
        <div class="example">${renderCodeExample(solution)}</div>
      </section>`;
    if (current) {
      const back = bankButton('← К задачам темы', () => renderSolutionBank(null, current.topic.id));
      back.className = 'btn-ghost-sm solution-topic-back';
      dom.solutionBankArticle.append(back);
    }
    if (shouldAnimateBank) {
      animateEl(dom.solutionBankTitle?.parentElement, 'motion-panel-in', 240);
      animateEl(dom.solutionBankArticle, 'motion-panel-in', 240);
    }
  }

  function pluralize(n, one, two, five) {
    n = Math.abs(n) % 100;
    const n1 = n % 10;
    if (n > 10 && n < 20) return five;
    if (n1 > 1 && n1 < 5) return two;
    if (n1 === 1) return one;
    return five;
  }

  // ─── Рендер: Теория ───────────────────────────────────────────────────────────

  /**
   * Рендерит страницу теории: заголовок + массив блоков.
   *
   * Поддерживаемые типы блоков (task.blocks[]):
   *   { type: 'p',     html }           — абзац с HTML-разметкой
   *   { type: 'code',  code, output? }  — блок кода с опциональным выводом
   *   { type: 'list',  items[] }        — маркированный список
   *   { type: 'table', head[], rows[] } — таблица
   *   { type: 'note',  html }           — плашка-предупреждение
   */
  function renderTheoryView(task) {
    if (window.CodeHints && typeof window.CodeHints.close === 'function') {
      window.CodeHints.close();
    }

    const dom = window.VkatApp.dom;
    dom.paneTheory.style.display = 'block';
    dom.paneTheory.scrollTop = 0;
    dom.mainPanes.style.display = 'none';

    dom.theoryTitle.textContent = task.title;

    let html = '';
    (task.blocks || []).forEach(block => {
      if (block.type === 'p') {
        html += `<p class="theory-block-p">${block.html}</p>`;
      } else if (block.type === 'code') {
        html += `<div class="theory-block-code">${renderCodeExample(block)}</div>`;
      } else if (block.type === 'list') {
        html += `<ul class="theory-block-list">${(block.items || []).map(li => `<li>${li}</li>`).join('')}</ul>`;
      } else if (block.type === 'table') {
        const headHtml = (block.head || []).map(h => `<th>${h}</th>`).join('');
        const rowsHtml = (block.rows || []).map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('');
        html += `<table class="theory-block-table"><thead><tr>${headHtml}</tr></thead><tbody>${rowsHtml}</tbody></table>`;
      } else if (block.type === 'note') {
        html += `<div class="theory-block-note">${block.html}</div>`;
      }
    });

    dom.theoryContent.innerHTML = html;

    if (window.CodeHints && typeof window.CodeHints.attach === 'function') {
      window.CodeHints.attach(dom.theoryContent);
    }
    if (dom.screenLesson && !dom.screenLesson.classList.contains('screen-enter')) {
      animateEl(dom.paneTheory.querySelector('.theory-layout'), 'motion-panel-in', 240);
    }
  }

  // ─── Рендер: Predict (предсказание вывода) ────────────────────────────────────

  /**
   * Рендерит задание типа predict.
   * Поля задания: title, explanation[], code, expectedOutput?
   */
  function renderPredictView(task) {
    if (window.CodeHints && typeof window.CodeHints.close === 'function') {
      window.CodeHints.close();
    }

    const dom = window.VkatApp.dom;
    const state = window.VkatApp.state;

    dom.paneTheory.style.display = 'none';
    dom.mainPanes.style.display = 'grid';
    dom.paneCode.style.display = 'none';
    dom.hintContent.parentElement.hidden = true;
    dom.paneQuiz.style.display = 'none';
    dom.panePredict.style.display = 'block';

    // Левая колонка
    dom.explainLabel.textContent = 'предсказание вывода';
    dom.explainTitle.textContent = task.title;
    dom.taskBadge.style.display = 'none';

    if (Array.isArray(task.explanation) && task.explanation.length > 0) {
      dom.explainContent.innerHTML = task.explanation.map(p => `<p>${p}</p>`).join('');
    } else {
      dom.explainContent.innerHTML = '<p>Внимательно изучи код программы и определи точный текст, который будет выведен в консоль при запуске.</p>';
    }

    dom.exampleBox.style.display = 'none';
    dom.taskBox.style.display = 'none';

    // Правая колонка
    const highlighted = window.PythonHighlighter ? window.PythonHighlighter.highlightCode(task.code) : escapeHtml(task.code);
    dom.predictCodeView.innerHTML = highlighted;

    // Входные данные stdin для predict (если есть)
    if (dom.predictStdinBox && dom.predictStdinView) {
      if (typeof task.stdin === 'string' && task.stdin.length > 0) {
        dom.predictStdinBox.style.display = 'block';
        dom.predictStdinView.textContent = task.stdin;
      } else {
        dom.predictStdinBox.style.display = 'none';
        dom.predictStdinView.textContent = '';
      }
    }

    // Восстанавливаем сохраненный черновик ответа
    dom.predictInput.value = state.codeDrafts[task.id] || '';
    dom.predictResultBox.classList.remove('visible');
    dom.btnPredictNext.style.display = 'none';
    dom.btnPredictCheck.disabled = false;
    dom.btnPredictCheck.textContent = 'Проверить';

    requestAnimationFrame(() => dom.predictInput.focus());
    animateTaskTransition(dom.panePredict);
  }

  // ─── Рендер: Quiz (проверочный вопрос) ───────────────────────────────────────

  /**
   * Рендерит задание типа quiz.
   * Поля задания: title, question, code?, options[], correct (0-indexed)
   */
  function renderQuizView(task) {
    if (window.CodeHints && typeof window.CodeHints.close === 'function') {
      window.CodeHints.close();
    }

    const dom = window.VkatApp.dom;
    const state = window.VkatApp.state;

    dom.paneTheory.style.display = 'none';
    dom.mainPanes.style.display = 'grid';
    dom.paneCode.style.display = 'none';
    dom.hintContent.parentElement.hidden = true;
    dom.panePredict.style.display = 'none';
    dom.paneQuiz.style.display = 'block';

    // Левая колонка
    dom.explainLabel.textContent = 'проверочный вопрос';
    dom.explainTitle.textContent = task.title;
    dom.taskBadge.style.display = 'none';
    dom.explainContent.innerHTML = '<p>Выбери один верный вариант ответа из списка предложенных и нажми «Проверить».</p>';
    dom.exampleBox.style.display = 'none';
    dom.taskBox.style.display = 'none';

    // Правая колонка
    dom.quizQuestion.textContent = task.question;

    if (task.code) {
      dom.quizCodeView.style.display = 'block';
      dom.quizCodeView.innerHTML = window.PythonHighlighter ? window.PythonHighlighter.highlightCode(task.code) : escapeHtml(task.code);
    } else {
      dom.quizCodeView.style.display = 'none';
    }

    state.selectedQuizOption = null;
    dom.quizOptions.innerHTML = '';

    (task.options || []).forEach((opt, idx) => {
      const optEl = document.createElement('div');
      optEl.className = 'quiz-option';
      optEl.innerHTML = `
        <span class="quiz-option-radio"></span>
        <span>${escapeHtml(opt)}</span>
      `;
      optEl.addEventListener('click', () => {
        state.selectedQuizOption = idx;
        dom.quizOptions.querySelectorAll('.quiz-option').forEach((el, i) => {
          el.classList.toggle('selected', i === idx);
        });
      });
      dom.quizOptions.appendChild(optEl);
    });

    dom.quizResultBox.classList.remove('visible');
    dom.btnQuizNext.style.display = 'none';
    dom.btnQuizCheck.disabled = false;
    dom.btnQuizCheck.textContent = 'Проверить';
    animateTaskTransition(dom.paneQuiz);
  }

  // ─── Рендер: Code (редактор кода) ────────────────────────────────────────────

  /**
   * Рендерит задание типа code.
   * Поля задания: title, tier?, kind?, explanation[], assignment,
   *               starterCode?, example?, hints[], optional?
   */
  function renderCodeView(task, makeupDraft = undefined) {
    if (window.CodeHints && typeof window.CodeHints.close === 'function') {
      window.CodeHints.close();
    }

    const dom = window.VkatApp.dom;
    const state = window.VkatApp.state;

    dom.paneTheory.style.display = 'none';
    dom.mainPanes.style.display = 'grid';
    dom.panePredict.style.display = 'none';
    dom.paneQuiz.style.display = 'none';
    dom.paneCode.style.display = 'flex';
    dom.paneCode.scrollTop = 0;

    // Левая панель
    dom.explainLabel.textContent = 'объяснение';
    dom.explainTitle.textContent = task.title;

    // Подпись редактора: при починке подсказывает контекст отладки
    if (dom.codePaneLabel) {
      dom.codePaneLabel.textContent = task.kind === 'fix' ? 'исправь ошибку в коде' : 'твой код';
    }

    // Метки tier / fix
    let badgeHtml = '';
    const tier = task.tier || 'main';
    if (tier === 'warmup') {
      badgeHtml += '<span class="badge-tier">разминка</span>';
    } else if (tier === 'star') {
      badgeHtml += '<span class="badge-tier badge-star">★ задача</span>';
    }
    if (task.kind === 'fix') {
      badgeHtml += '<span class="badge-fix">починка</span>';
    }

    if (badgeHtml) {
      dom.taskBadge.style.display = 'inline-block';
      dom.taskBadge.outerHTML = `<span id="task-badge">${badgeHtml}</span>`;
      dom.taskBadge = document.getElementById('task-badge');
    } else {
      dom.taskBadge.style.display = 'none';
    }

    dom.explainContent.innerHTML = (task.explanation || []).map(p => `<p>${p}</p>`).join('');

    if (task.example) {
      dom.exampleBox.style.display = 'block';
      dom.exampleBox.innerHTML = renderCodeExample(task.example);
    } else {
      dom.exampleBox.style.display = 'none';
    }

    dom.taskBox.style.display = 'block';
    const isMakeup = makeupDraft !== undefined;
    dom.taskContent.innerHTML = `<p>${isMakeup ? escapeHtml(task.assignment) : task.assignment || ''}</p>`;

    // Кнопка "Пропустить" для необязательных заданий (star / optional)
    if (task.optional || task.tier === 'star') {
      dom.btnSkip.style.display = 'inline-block';
    } else {
      dom.btnSkip.style.display = 'none';
    }

    // Панель ввода stdin: показывается только если у задания объявлен stdin или tests с stdin
    const hasStdin = task.stdin !== undefined || (Array.isArray(task.tests) && task.tests.some(t => t.stdin !== undefined));
    if (dom.stdinPanel) {
      if (hasStdin) {
        dom.stdinPanel.style.display = 'block';
        if (dom.stdinEditor) {
          const savedStdin = state.codeDrafts[task.id + '_stdin'];
          dom.stdinEditor.value = savedStdin !== undefined ? savedStdin : (task.stdin || '');
        }
      } else {
        dom.stdinPanel.style.display = 'none';
        if (dom.stdinEditor) dom.stdinEditor.value = '';
      }
    }

    // Редактор: подстановка черновика или начального кода
    const savedCode = isMakeup ? makeupDraft : state.codeDrafts[task.id];
    dom.editor.value = savedCode !== undefined ? savedCode : (task.starterCode || '');
    if (dom.highlighter) {
      dom.highlighter.update();
    }
    window.VkatRenderers.updateLineNumbers();

    // Лестница подсказок hints[]
    setupHints(task, isMakeup);

    // Зона результата
    dom.resultBox.classList.remove('visible');
    dom.improveBox.classList.remove('visible');
    dom.errorExplain.style.display = 'none';
    dom.btnNext.style.display = 'none';

    requestAnimationFrame(() => dom.editor.focus());
    animateTaskTransition(dom.paneCode);
  }

  // ─── Подсказки ────────────────────────────────────────────────────────────────

  /**
   * Настраивает лестницу подсказок.
   * hints[] может содержать строки или объекты { text?, code? }.
   */
  function setupHints(task, isMakeup = false) {
    const dom = window.VkatApp.dom;
    const state = window.VkatApp.state;
    const rawHints = task.shortHint ? [task.shortHint] : task.hints || (task.hint ? [{ code: task.hint }] : []);
    const hints = rawHints.map(h => typeof h === 'string' ? { text: h } : h);
    const hasSolution = !isMakeup && state.solutionsByTask.has(task.id);
    dom.lessonSolutionLink.hidden = !hasSolution;
    dom.hintContent.parentElement.hidden = !hasSolution && !hints.length;

    state.revealedHintsCount = 0;
    cancelHintClose(dom.hintContent);
    dom.hintContent.innerHTML = '';
    dom.hintContent.classList.remove('visible');
    dom.hintToggle.setAttribute('aria-expanded', 'false');

    if (hints.length === 0) {
      dom.hintToggle.style.display = 'none';
      return;
    }

    dom.hintToggle.style.display = 'inline-block';
    const hideLabel = hints.length === 1 ? 'Скрыть подсказку' : 'Скрыть подсказки';
    const showLabel = hasSolution ? 'Показать подсказку' : `Показать подсказку (1 из ${hints.length})`;
    dom.hintToggle.textContent = showLabel;

    dom.hintToggle.onclick = () => {
      cancelHintClose(dom.hintContent);
      if (isMakeup && !dom.hintContent.classList.contains('visible')) {
        window.Vkat.get('makeups').openedHint();
      }
      if (state.revealedHintsCount < hints.length) {
        const wasVisible = dom.hintContent.classList.contains('visible');
        state.revealedHintsCount++;
        renderHintsList(hints, state.revealedHintsCount, !hasSolution, isMakeup);
        dom.hintContent.classList.add('visible');
        if (wasVisible && dom.hintContent.lastElementChild) {
          animateEl(dom.hintContent.lastElementChild, 'is-new', 240);
        }

        if (state.revealedHintsCount < hints.length) {
          dom.hintToggle.textContent = `Следующая подсказка (${state.revealedHintsCount + 1} из ${hints.length})`;
        } else {
          dom.hintToggle.textContent = hideLabel;
        }
      } else {
        const willShow = !dom.hintContent.classList.contains('visible');
        if (willShow) {
          dom.hintContent.classList.add('visible');
          dom.hintToggle.textContent = hideLabel;
        } else {
          dom.hintContent.classList.remove('visible');
          dom.hintToggle.textContent = hasSolution ? showLabel : 'Показать подсказки';
          const reduce = window.VkatApp && typeof window.VkatApp.prefersReducedMotion === 'function' && window.VkatApp.prefersReducedMotion();
          if (!reduce) {
            dom.hintContent.classList.add('is-closing');
            const finishClose = (e) => {
              if (e && e.target !== dom.hintContent) return;
              cancelHintClose(dom.hintContent);
              fitVisual();
            };
            hintCloseCleanup = finishClose;
            dom.hintContent.addEventListener('animationend', finishClose);
            hintCloseTimer = setTimeout(() => finishClose(null), 150);
          }
        }
      }
      const expanded = dom.hintContent.classList.contains('visible');
      dom.hintToggle.setAttribute('aria-expanded', String(expanded));
      fitVisual();
      if (expanded) dom.hintContent.lastElementChild?.scrollIntoView({ block: 'nearest' });
    };
  }

  function renderHintsList(hints, count, showIndex, plainText = false) {
    const dom = window.VkatApp.dom;
    let html = '';
    for (let i = 0; i < count; i++) {
      const h = hints[i];
      html += `<div class="hint-step">`;
      if (showIndex) {
        html += `<div class="hint-index">подсказка ${i + 1} из ${hints.length}</div>`;
      }
      if (h.text) {
        html += `<div>${plainText ? escapeHtml(h.text) : h.text}</div>`;
      }
      if (h.code) {
        const highlighted = window.PythonHighlighter ? window.PythonHighlighter.highlightCode(h.code) : escapeHtml(h.code);
        html += `<pre class="hint-code">${highlighted}</pre>`;
      }
      html += `</div>`;
    }
    dom.hintContent.innerHTML = html;
  }

  // ─── Стартовый экран: карточки этапов ────────────────────────────────────────

  // Линейные пиктограммы в цветах терминала. В каждой паре второй контур — акцент.
  const stageIcons = {
    start: ['M2 5H42V33H2Z M2 12H42 M7 8.5H10 M13 8.5H16', 'M10 18L15 22L10 26 M19 26H29'],
    core: ['M3 4H35V29H3Z M3 11H35 M9 33H40V9', 'M16 16L11 20L16 24 M22 16L27 20L22 24'],
    practice: ['M8 3H36V34H8Z M22 11H31 M22 19H31 M22 27H30', 'M12 10L15 13L19 8 M12 18L15 21L19 16 M12 27H18'],
    oop: ['M22 13V19 M10 24V19H34V24 M3 24H17V34H3Z M27 24H41V34H27Z', 'M14 3H30V13H14Z'],
    modules: ['M2 6H17V20H2Z M27 18H42V32H27Z', 'M22 9H34V14 M30 10L34 14L38 10 M22 29H10V24 M6 28L10 24L14 28'],
    guided: ['M9 4H3V32H9 M35 4H41V32H35 M12 10H15 M21 10H24 M30 10H33 M12 26H15 M21 26H24 M30 26H33', 'M10 18H35']
  };

  function stageIcon(id) {
    const [base, accent] = stageIcons[id] || stageIcons.start;
    return `<svg width="44" height="38" viewBox="0 0 44 38" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
      <path d="${base}"/><path d="${accent}" stroke="var(--brand-orange)"/>
    </svg>`;
  }

  function renderStageCards(container, advanced) {
    const state = window.VkatApp.state;
    if (!container) return;
    container.innerHTML = '';

    const mainStageIds = ['start', 'core', 'practice'];
    state.stages.filter(stage => mainStageIds.includes(stage.id) !== advanced).forEach(stage => {
      const stageTopics = state.topics.filter(t => t.stageId === stage.id);
      const topicsCount = stageTopics.length;
      const progress = window.VkatApp.getStageProgress(stage.id);

      const hasAnyCompleted = stageTopics.some(t => t.items.some(it => state.completedTasks.has(it.id)));
      const isCompleted = progress.total > 0 && progress.completed === progress.total;
      const btnText = !hasAnyCompleted ? 'Начать' : (isCompleted ? 'Повторить' : 'Продолжить');

      const card = document.createElement('div');
      card.className = 'stage-card';

      card.innerHTML = `
        <div class="stage-card-header">
          ${stageIcon(stage.id)}
          <span class="stage-card-meta">${topicsCount} ${pluralize(topicsCount, 'тема', 'темы', 'тем')}</span>
        </div>
        <h2 class="stage-card-title">${stage.title}</h2>
        <p class="stage-card-desc">${stage.description}</p>
        ${stage.note ? `<details class="stage-info"><summary>Подробнее</summary><p>${stage.note}</p></details>` : ''}
        <div class="stage-progress">
          <div class="stage-card-progress-label">
            <span>${progress.completed} из ${progress.total} ${pluralize(progress.total, 'задания', 'заданий', 'заданий')}</span>
            <span>${isCompleted ? '✓ Пройдено' : progress.percent + '%'}</span>
          </div>
          <div class="stage-track" aria-hidden="true"><div style="width: ${progress.percent}%"></div></div>
        </div>
        <div class="stage-card-actions">
          <button class="stage-card-btn" data-stage="${stage.id}" aria-label="${btnText} · ${stage.title}">${btnText} →</button>
        </div>
      `;

      const btn = card.querySelector('.stage-card-btn');
      btn.addEventListener('click', () => {
        window.VkatApp.startOrContinueStage(stage.id);
      });

      container.appendChild(card);
    });
  }

  // ─── Точки шагов в боттомбаре ────────────────────────────────────────────────

  function renderStepDots(topic) {
    const dom = window.VkatApp.dom;
    const state = window.VkatApp.state;
    const items = topic.items || [];
    const canReuse = dom.stepDots.dataset &&
      dom.stepDots.dataset.topicId === topic.id &&
      dom.stepDots.children.length === items.length;
    if (!canReuse) {
      dom.stepDots.innerHTML = '';
      if (dom.stepDots.dataset) dom.stepDots.dataset.topicId = topic.id;
    }
    items.forEach((item, idx) => {
      const dot = canReuse ? /** @type {HTMLElement} */ (dom.stepDots.children[idx]) : document.createElement('span');
      const isDone = state.completedTasks.has(item.id);
      const isCurrent = idx === state.currentTaskIndex;
      const type = item.type || 'code';

      dot.classList.toggle('done', isDone);
      dot.classList.toggle('current', isCurrent);

      if (!canReuse) {
        if (type === 'theory') {
          dot.classList.add('theory-dot');
          dot.title = `Теория: ${item.title}`;
        } else if (item.tier === 'star') {
          dot.classList.add('star-dot');
          dot.title = `★ ${item.title}`;
        } else {
          dot.title = item.title;
        }

        dot.addEventListener('click', () => {
          window.VkatApp.selectTask(state.currentTopicIndex, idx);
        });

        dom.stepDots.appendChild(dot);
      }
    });
  }

  // ─── Дерево курса (выдвижная панель) ─────────────────────────────────────────

  const expandedTreeTopics = new Set();
  let lastAutoExpandedTopicId = null;

  function syncTreeToolbarState(allTopics) {
    const dom = window.VkatApp.dom;
    if (!dom.btnTreeToggleAll) return;
    const allExpanded = allTopics.length > 0 && allTopics.every(t => expandedTreeTopics.has(t.id));
    dom.btnTreeToggleAll.textContent = allExpanded ? 'свернуть лишние' : 'развернуть все';
    dom.btnTreeToggleAll.setAttribute('aria-pressed', String(allExpanded));
  }

  function findNextRecommendedTask(state) {
    const curTopic = state.topics[state.currentTopicIndex];
    if (curTopic) {
      for (let k = state.currentTaskIndex + 1; k < curTopic.items.length; k++) {
        const it = curTopic.items[k];
        if (!window.VkatApp.isOptional(it) && !state.completedTasks.has(it.id)) {
          return it.id;
        }
      }
      for (let t = state.currentTopicIndex + 1; t < state.topics.length; t++) {
        if (state.topics[t].stageId !== curTopic.stageId) break;
        for (const it of state.topics[t].items) {
          if (!window.VkatApp.isOptional(it) && !state.completedTasks.has(it.id)) {
            return it.id;
          }
        }
      }
    }
    for (const t of state.topics) {
      for (const it of t.items) {
        if (window.VkatApp.isRequired(it) && !state.completedTasks.has(it.id)) {
          return it.id;
        }
      }
    }
    return null;
  }

  function toggleAllTreeTopics() {
    const state = window.VkatApp.state;
    const currentTopic = state.topics[state.currentTopicIndex];
    const allExpanded = state.topics.length > 0 && state.topics.every(t => expandedTreeTopics.has(t.id));
    expandedTreeTopics.clear();
    if (allExpanded) {
      if (currentTopic) expandedTreeTopics.add(currentTopic.id);
    } else {
      state.topics.forEach(t => expandedTreeTopics.add(t.id));
    }
    renderCourseTree({ preserveScroll: true });
  }

  function scrollTreeToCurrent() {
    const dom = window.VkatApp.dom;
    const state = window.VkatApp.state;
    if (!dom.treeBody) return;
    const currentTopic = state.topics[state.currentTopicIndex];
    if (currentTopic && !expandedTreeTopics.has(currentTopic.id)) {
      expandedTreeTopics.add(currentTopic.id);
      renderCourseTree({ preserveScroll: true });
    }
    const target = dom.treeBody.querySelector('.tree-task-node.current')
      || dom.treeBody.querySelector('.tree-topic-row.current');
    if (target) {
      const bodyRect = dom.treeBody.getBoundingClientRect();
      const targetRect = target.getBoundingClientRect();
      const stageHeader = target.closest('.tree-stage')?.querySelector('.tree-stage-header');
      const topicRow = target.closest('.tree-topic')?.querySelector('.tree-topic-row');
      const anchorEl = (stageHeader && (targetRect.bottom - stageHeader.getBoundingClientRect().top) <= dom.treeBody.clientHeight - 24)
        ? stageHeader
        : (topicRow && (targetRect.bottom - topicRow.getBoundingClientRect().top) <= dom.treeBody.clientHeight - 24)
          ? topicRow
          : null;

      if (anchorEl) {
        dom.treeBody.scrollTop += (anchorEl.getBoundingClientRect().top - bodyRect.top) - 12;
      } else {
        dom.treeBody.scrollTop += (targetRect.top - bodyRect.top) - Math.round(dom.treeBody.clientHeight * 0.45);
      }
      if (typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    }
  }

  function renderCourseTree(options = {}) {
    const dom = window.VkatApp.dom;
    const state = window.VkatApp.state;
    if (!dom.treeBody) return;

    const prevScrollTop = options.preserveScroll ? dom.treeBody.scrollTop : 0;
    const currentTopic = state.topics[state.currentTopicIndex];

    // При смене текущей темы (или первом открытии) гарантированно раскрываем текущую тему
    if (currentTopic && (options.ensureCurrent || lastAutoExpandedTopicId !== currentTopic.id || expandedTreeTopics.size === 0)) {
      expandedTreeTopics.add(currentTopic.id);
      lastAutoExpandedTopicId = currentTopic.id;
    }

    // Общий подсчет обязательных элементов курса
    let allRequiredTotal = 0;
    let allRequiredDone = 0;
    state.topics.forEach(t => {
      t.items.forEach(it => {
        if (window.VkatApp.isRequired(it)) {
          allRequiredTotal++;
          if (state.completedTasks.has(it.id)) allRequiredDone++;
        }
      });
    });

    const allPercent = allRequiredTotal > 0 ? Math.round((allRequiredDone / allRequiredTotal) * 100) : 0;
    const allRemaining = Math.max(0, allRequiredTotal - allRequiredDone);
    if (dom.treeProgressSummary) {
      dom.treeProgressSummary.textContent = allRemaining === 0 && allRequiredTotal > 0
        ? `обязательные задания · ${allRequiredDone}/${allRequiredTotal} ✓`
        : `обязательные · ${allRequiredDone}/${allRequiredTotal} · осталось ${allRemaining}`;
    }
    if (dom.treeOverallFill) {
      dom.treeOverallFill.style.width = `${allPercent}%`;
    }
    if (dom.btnTreeCurrent) {
      if (currentTopic && currentTopic.items && currentTopic.items[state.currentTaskIndex]) {
        dom.btnTreeCurrent.hidden = false;
        dom.btnTreeCurrent.textContent = `${currentTopic.title} · шаг ${state.currentTaskIndex + 1}/${currentTopic.items.length}`;
        dom.btnTreeCurrent.title = 'Прокрутить к текущему заданию';
      } else {
        dom.btnTreeCurrent.hidden = true;
      }
    }
    syncTreeToolbarState(state.topics);

    const nextTaskId = findNextRecommendedTask(state);
    dom.treeBody.innerHTML = '';

    state.stages.forEach((stage, stageIndex) => {
      const stageTopics = state.topics
        .map((t, idx) => ({ topic: t, globalIdx: idx }))
        .filter(item => item.topic.stageId === stage.id);

      if (stageTopics.length === 0) return;

      const progress = window.VkatApp.getStageProgress(stage.id);
      const stageDone = progress.total > 0 && progress.completed === progress.total;
      const stageRemaining = Math.max(0, progress.total - progress.completed);
      const isCurrentStage = Boolean(currentTopic && currentTopic.stageId === stage.id);

      const stageSection = document.createElement('section');
      stageSection.className = `tree-stage${stageIndex === 0 ? ' is-first' : ''}${isCurrentStage ? ' is-current' : ''}${stageDone ? ' is-done' : ''}`;
      stageSection.setAttribute('aria-label', stage.title);

      const stageHeader = document.createElement('div');
      stageHeader.className = 'tree-stage-header';
      const stageMetaText = stageDone
        ? `✓ ${progress.completed}/${progress.total}`
        : progress.completed > 0
          ? `${progress.completed}/${progress.total} · ост. ${stageRemaining}`
          : `0/${progress.total}`;
      stageHeader.innerHTML = `
        <div class="tree-stage-head-row">
          <span class="tree-stage-name">${escapeHtml(stage.title)}</span>
          <span class="tree-stage-progress">${stageMetaText}</span>
        </div>
        <div class="tree-progress-bar" aria-hidden="true">
          <div class="tree-progress-fill" style="width: ${progress.percent}%"></div>
        </div>
      `;
      stageSection.appendChild(stageHeader);

      stageTopics.forEach(({ topic, globalIdx }) => {
        const topicEl = document.createElement('div');
        const isCurrentTopic = globalIdx === state.currentTopicIndex;
        const isExpanded = expandedTreeTopics.has(topic.id);
        const required = topic.items.filter(window.VkatApp.isRequired);
        const topicDoneCount = required.filter(it => state.completedTasks.has(it.id)).length;
        const topicTotal = required.length;
        const topicPct = topicTotal > 0 ? Math.round((topicDoneCount / topicTotal) * 100) : 0;
        const isTopicAllDone = topicDoneCount === topicTotal && topicTotal > 0;

        topicEl.className = `tree-topic${isCurrentTopic ? ' current' : ''}${isTopicAllDone ? ' completed' : ''}${isExpanded ? ' expanded' : ''}`;
        topicEl.dataset.topicId = topic.id;

        const row = document.createElement('button');
        row.type = 'button';
        row.className = `tree-topic-row${isCurrentTopic ? ' current' : ''}${isTopicAllDone ? ' completed' : ''}`;
        row.setAttribute('aria-expanded', String(isExpanded));

        const badgeText = !topicTotal ? 'теория' : isTopicAllDone ? `✓ ${topicDoneCount}/${topicTotal}` : `${topicDoneCount}/${topicTotal}`;
        row.innerHTML = `
          <span class="tree-topic-left">
            <span class="tree-topic-chevron" aria-hidden="true">${isExpanded ? '▾' : '▸'}</span>
            <span class="tree-topic-name">${escapeHtml(topic.title)}</span>
          </span>
          <span class="tree-topic-right">
            <span class="tree-topic-meter" aria-hidden="true"><span class="tree-topic-meter-fill" style="width: ${topicPct}%"></span></span>
            <span class="tree-topic-badge ${isTopicAllDone ? 'completed' : ''}">${badgeText}</span>
          </span>
        `;

        const tasksContainer = document.createElement('div');
        tasksContainer.className = 'tree-tasks-container';
        tasksContainer.hidden = !isExpanded;

        topic.items.forEach((task, kIdx) => {
          const isDone = state.completedTasks.has(task.id);
          const isCurrent = isCurrentTopic && kIdx === state.currentTaskIndex;
          const isNext = !isCurrent && !isDone && task.id === nextTaskId;
          const type = task.type || 'code';

          const iconChar = isDone ? '✓' : (isCurrent ? '●' : '○');
          let typeTag = '';
          if (type === 'theory') {
            typeTag = '<span class="tree-item-type-tag">теория</span>';
          } else if (type === 'predict') {
            typeTag = '<span class="tree-item-type-tag">прогноз</span>';
          } else if (type === 'quiz') {
            typeTag = '<span class="tree-item-type-tag">тест</span>';
          } else if (task.tier === 'star') {
            typeTag = '<span class="tree-item-type-tag">★</span>';
          }

          const stateTag = isCurrent
            ? '<span class="tree-item-state-tag is-current">сейчас</span>'
            : isNext
              ? '<span class="tree-item-state-tag is-next">далее</span>'
              : '';

          const taskNode = document.createElement('button');
          taskNode.type = 'button';
          taskNode.className = `tree-task-node${isCurrent ? ' current' : ''}${isDone ? ' completed' : ''}${isNext ? ' next' : ''}`;
          if (isCurrent) taskNode.setAttribute('aria-current', 'step');
          taskNode.innerHTML = `
            <span class="tree-task-icon ${isDone ? 'done' : (isCurrent ? 'current' : 'pending')}" aria-hidden="true">${iconChar}</span>
            <span class="tree-task-title"><span class="tree-task-num">${kIdx + 1}.</span> ${escapeHtml(task.title)}</span>
            <span class="tree-task-tags">${stateTag}${typeTag}</span>
          `;

          taskNode.addEventListener('click', () => {
            window.VkatApp.selectTask(globalIdx, kIdx);
          });

          tasksContainer.appendChild(taskNode);
        });

        row.addEventListener('click', () => {
          const nowExpanded = !expandedTreeTopics.has(topic.id);
          if (nowExpanded) expandedTreeTopics.add(topic.id);
          else expandedTreeTopics.delete(topic.id);
          row.setAttribute('aria-expanded', String(nowExpanded));
          const chevron = row.querySelector('.tree-topic-chevron');
          if (chevron) chevron.textContent = nowExpanded ? '▾' : '▸';
          topicEl.classList.toggle('expanded', nowExpanded);
          tasksContainer.hidden = !nowExpanded;
          if (nowExpanded) animateEl(tasksContainer, 'is-expanding', 180);
          syncTreeToolbarState(state.topics);
        });

        topicEl.appendChild(row);
        topicEl.appendChild(tasksContainer);
        stageSection.appendChild(topicEl);
      });

      dom.treeBody.appendChild(stageSection);
    });

    // Практика и инструменты (пет-проекты и песочница)
    const extrasSection = document.createElement('section');
    extrasSection.className = 'tree-stage tree-extras';
    extrasSection.setAttribute('aria-label', 'Проекты и песочница');

    const extrasHeader = document.createElement('div');
    extrasHeader.className = 'tree-stage-header';
    extrasHeader.innerHTML = `
      <div class="tree-stage-head-row">
        <span class="tree-stage-name">Проекты и песочница</span>
        <span class="tree-stage-progress">отдельно</span>
      </div>
    `;
    extrasSection.appendChild(extrasHeader);

    if (window.PET_MODULE) {
      const pm = window.PET_MODULE;
      const petBtn = document.createElement('button');
      petBtn.type = 'button';
      petBtn.className = 'tree-extra-item';
      petBtn.innerHTML = `
        <span class="tree-extra-name"><span class="tree-extra-mark" aria-hidden="true">●</span> ${escapeHtml(pm.title)}</span>
        <span class="tree-stage-progress">${pm.steps.length} шага</span>
      `;
      petBtn.addEventListener('click', () => {
        window.VkatApp.closeTreeDrawer(false);
        window.VkatApp.showScreen('pet');
      });
      extrasSection.appendChild(petBtn);
    }

    if (window.LIFE_MODULE) {
      const lm = window.LIFE_MODULE;
      const lifeBtn = document.createElement('button');
      lifeBtn.type = 'button';
      lifeBtn.className = 'tree-extra-item';
      lifeBtn.innerHTML = `
        <span class="tree-extra-name"><span class="tree-extra-mark" aria-hidden="true">★</span> ${escapeHtml(lm.title)}</span>
        <span class="tree-stage-progress">${lm.steps.length} шага</span>
      `;
      lifeBtn.addEventListener('click', () => {
        window.VkatApp.closeTreeDrawer(false);
        window.VkatApp.showScreen('projects');
      });
      extrasSection.appendChild(lifeBtn);
    }

    const sandboxBtn = document.createElement('button');
    sandboxBtn.type = 'button';
    sandboxBtn.className = 'tree-extra-item';
    sandboxBtn.innerHTML = `
      <span class="tree-extra-name"><span class="tree-extra-mark is-muted" aria-hidden="true">//</span> Песочница Python</span>
      <span class="tree-stage-progress">свободный код</span>
    `;
    sandboxBtn.addEventListener('click', () => {
      window.VkatApp.closeTreeDrawer(false);
      window.VkatApp.showScreen('sandbox');
    });
    extrasSection.appendChild(sandboxBtn);

    dom.treeBody.appendChild(extrasSection);

    if (options.preserveScroll) {
      dom.treeBody.scrollTop = prevScrollTop;
    }
  }

  // ─── SVG-схема темы ───────────────────────────────────────────────────────────

  /**
   * Отрисовывает SVG-глиф: либо точечный глиф для текущего задания (task.glyph или task.id),
   * либо общую схему темы (topic.id).
   */
  function renderVisual(topic, currentTask) {
    const targets = [document.getElementById('visual'), document.getElementById('theory-visual')];
    if (!window.Glyphs) return;

    // Сначала ищем специализированный глиф для конкретного шага, иначе — глиф темы
    const taskKey = currentTask && (currentTask.glyph || currentTask.id);
    const key = (taskKey && window.Glyphs.caption(taskKey)) ? taskKey : topic.id;

    const html = window.Glyphs.render(key);
    const label = window.Glyphs.caption(key);

    targets.forEach(el => {
      if (!el) return;
      if (!html) { el.hidden = true; el.innerHTML = ''; delete el.dataset.glyphKey; return; }
      el.hidden = false;
      el.classList.remove('is-open');            // на каждом шаге начинаем со «свёрнуто, если не влезло»
      el.setAttribute('aria-label', 'Схема: ' + label);
      if (el.dataset.glyphKey !== key) {
        el.innerHTML = html;
        el.dataset.glyphKey = key;
      }
    });
  }

  /**
   * Схема в левой панели либо помещается целиком, либо сворачивается в одну строку
   * (подпись + «показать»). Никаких обрезанных наполовину фигур под сгибом панели.
   * Ученик может раскрыть её вручную — тогда панель просто прокручивается.
   */
  function visualFits(el, pane) {
    // нижняя граница схемы в координатах содержимого панели; допускаем заезд в нижний отступ панели
    const bottom = el.getBoundingClientRect().bottom - pane.getBoundingClientRect().top + pane.scrollTop;
    return bottom <= pane.clientHeight - 16;
  }

  function fitVisual() {
    const el = document.getElementById('visual');
    if (!el || el.hidden) return;
    const pane = el.parentElement;
    if (!pane || pane.offsetParent === null) return;   // панель сейчас не на экране
    if (el.classList.contains('is-open')) return;      // раскрыта вручную
    el.classList.remove('is-collapsed', 'is-fit-hidden');
    if (!visualFits(el, pane)) {
      el.classList.add('is-collapsed');                // целиком не влезла — одна строка
      if (!visualFits(el, pane)) el.classList.add('is-fit-hidden');   // и строка не влезла — прячем
    }
    syncVisualToggle(el);
  }

  function syncVisualToggle(el) {
    const cap = el.querySelector('.visual-cap');
    if (!cap) return;
    const toggleable = (el.classList.contains('is-collapsed') && !el.classList.contains('is-fit-hidden'))
      || el.classList.contains('is-open');
    if (toggleable) {
      cap.setAttribute('role', 'button');
      cap.setAttribute('tabindex', '0');
      cap.setAttribute('aria-expanded', el.classList.contains('is-open') ? 'true' : 'false');
    } else {
      cap.removeAttribute('role');
      cap.removeAttribute('tabindex');
      cap.removeAttribute('aria-expanded');
    }
  }

  function toggleVisual(el) {
    if (el.classList.contains('is-collapsed')) {
      el.classList.remove('is-collapsed');
      el.classList.add('is-open');
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      requestAnimationFrame(() => el.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }));
    } else if (el.classList.contains('is-open')) {
      el.classList.remove('is-open');
      el.classList.add('is-collapsed');
    }
    syncVisualToggle(el);
  }

  (function bindVisualToggle() {
    const el = document.getElementById('visual');
    if (!el) return;
    el.addEventListener('click', (e) => {
      const t = /** @type {HTMLElement} */ (e.target);
      if (t.closest('.visual-cap')) toggleVisual(el);
    });
    el.addEventListener('keydown', (e) => {
      const t2 = /** @type {HTMLElement} */ (e.target);
      if ((e.key === 'Enter' || e.key === ' ') && t2.closest('.visual-cap')) {
        e.preventDefault();
        toggleVisual(el);
      }
    });
  })();

  function updateLineNumbers() {
    const dom = window.VkatApp.dom;
    if (!dom.lineNumbers) return;
    const lines = (dom.editor.value || '').split('\n').length;
    let html = '';
    for (let i = 1; i <= lines; i++) {
      html += i + '\n';
    }
    dom.lineNumbers.textContent = html;
  }

  // ─── Инициализация ResizeObserver и FontFace для fitVisual ───────────────────

  window.addEventListener('resize', fitVisual);
  if (window.ResizeObserver) {
    const paneEl = document.getElementById('visual') && document.getElementById('visual').parentElement;
    if (paneEl) new ResizeObserver(fitVisual).observe(paneEl);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitVisual);

  // ─── Экспорт публичного API ───────────────────────────────────────────────────

  window.VkatRenderers = {
    renderTheoryView,
    renderSolutionBank,
    renderCodeView,
    renderPredictView,
    renderQuizView,
    renderStageCards,
    renderStepDots,
    renderCourseTree,
    toggleAllTreeTopics,
    scrollTreeToCurrent,
    renderVisual,
    fitVisual,
    updateLineNumbers
  };

  window.Vkat.define('renderers', window.VkatRenderers);
})(window);
