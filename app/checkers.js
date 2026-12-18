/**
 * вкат.py — Проверка учебных заданий (логика «Проверить»)
 *
 * Три независимых обработчика — по одному на каждый тип проверяемого задания:
 *
 *   runCheck()        — code: отправляет код в Pyodide через CodeChecker,
 *                       показывает результат, отмечает задание пройденным.
 *   runPredictCheck() — predict: сравнивает ответ ученика с фактическим выводом
 *                       (или с полем expectedOutput), засчитывает после первой отправки.
 *   runQuizCheck()    — quiz: сверяет выбранный вариант с task.correct,
 *                       разрешает повторную попытку при ошибке.
 *
 * Зависимости (глобальные):
 *   window.VkatApp.dom           — кэш DOM-элементов
 *   window.VkatApp.state         — состояние приложения
 *   window.VkatApp.getCurrentTask()        — текущий элемент
 *   window.VkatApp.saveStorage()           — сохранение прогресса
 *   window.VkatApp.updateCourseProgress()  — обновление прогресс-бара
 *   window.VkatRenderers.renderStepDots()  — обновление точек шагов
 *   window.CodeChecker           — движок Pyodide (checker.js)
 */

(function (window) {
  'use strict';

  // ─── Утилита: показать результат на экране ──────────────────────────────────
  // На ноутбуках 1366×768 результат проверки оказывался ниже видимой области панели.
  // Показываем блок целиком, если он помещается (иначе — хотя бы строку результата),
  // чтобы кнопки «Проверить / Следующее» остались на виду.
  function revealResult(box) {
    if (!box || !box.scrollIntoView) return;
    const pane = box.closest('.pane');
    const fits = pane && box.offsetHeight < pane.clientHeight - 100;
    const target = fits ? box : (box.querySelector('.result-row') || box);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => target.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' }));
  }

  // ─── Утилита: нормализация строки вывода ────────────────────────────────────

  function normalize(str) {
    if (!str) return '';
    return str
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(line => line.trimEnd())
      .join('\n')
      .trim();
  }

  // ─── Интеллектуальное сопоставление ответа в predict ───────────────────────

  /**
   * Сравнивает ответ ученика в predict с фактическим выводом программы.
   * Учитывает:
   *  - внешние кавычки вокруг строк ("hello" vs hello)
   *  - русскую десятичную запятую (3,33 vs 3.33)
   *  - регистр ключевых слов (true -> True, false -> False, none -> None)
   *  - букву «ё» / «е» (звёздочки vs звездочки)
   *  - концевые знаки препинания (. ! ?)
   *  - разделители элементов (запятые или пробелы вместо переносов строк)
   *  - регистр букв при совпадении текста
   */
  function fuzzyPredictMatch(userVal, actualVal) {
    if (userVal === actualVal) return { match: true, tip: null };

    const u = (userVal || '').replace(/\r\n/g, '\n').trim();
    const a = (actualVal || '').replace(/\r\n/g, '\n').trim();
    if (u === a) return { match: true, tip: null };
    if (!u && a) return { match: false, tip: null };

    // 1. Снятие внешних кавычек (если ученик ввёл "text" или 'text')
    const stripQuotes = s => s.replace(/^["']|["']$/g, '').trim();
    if (stripQuotes(u) === stripQuotes(a)) {
      return {
        match: true,
        tip: 'Подсказка: функция print() выводит текст строки без кавычек.'
      };
    }

    // 2. Десятичная запятая: 3,33 -> 3.33 (если в эталоне есть дробные числа с точкой)
    const hasDecimal = /\d\.\d/.test(a);
    const normDecimal = s => (hasDecimal ? s.replace(/(\d),(\d)/g, '$1.$2') : s);
    if (hasDecimal && normDecimal(u) === a) {
      return {
        match: true,
        tip: 'Подсказка: в Python десятичные дроби пишутся через точку, а не запятую.'
      };
    }

    // 3. Булевы константы и None (регистронезависимо)
    const normKeywords = s =>
      s.replace(/\btrue\b/gi, 'True').replace(/\bfalse\b/gi, 'False').replace(/\bnone\b/gi, 'None');
    if (normKeywords(u) === normKeywords(a)) {
      return { match: true, tip: null };
    }

    // 4. Буква «ё» / «е»
    const normYo = s => s.replace(/ё/g, 'е').replace(/Ё/g, 'Е');
    if (normYo(u) === normYo(a)) {
      return { match: true, tip: null };
    }

    // 5. Концевой знак препинания (. ! ?)
    const stripDot = s => s.replace(/[.!?]+$/, '').trim();
    if (stripDot(u) === stripDot(a) || normYo(stripDot(u)) === normYo(stripDot(a))) {
      return { match: true, tip: null };
    }

    // 6. Токенизация и сравнение (запятые/переносы строк между элементами)
    const tokenize = s =>
      normYo(normKeywords(normDecimal(stripQuotes(s))))
        .replace(/[;,]/g, ' ')
        .replace(/[()]/g, ' ')
        .replace(/\[\s*/g, '[')
        .replace(/\s*\]/g, ']')
        .trim()
        .split(/\s+/)
        .filter(Boolean);

    const uTokens = tokenize(u);
    const aTokens = tokenize(a);
    if (uTokens.length > 0 && uTokens.length === aTokens.length) {
      const integerToken = /^[+-]?\d+$/;
      const decimalKey = token => {
        const parts = token.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i);
        if (!parts) return null;
        const [, sign, whole, fraction = '', exponent = '0'] = parts;
        if (!whole && !fraction) return null;
        const digits = (whole + fraction).replace(/^0+/, '');
        if (!digits) return '0';
        const significant = digits.replace(/0+$/, '');
        const power = Number(exponent) - fraction.length + digits.length - significant.length;
        return Number.isSafeInteger(power) ? `${sign === '-' ? '-' : ''}${significant}e${power}` : null;
      };
      const allTokensMatch = uTokens.every((tok, idx) => {
        const aTok = aTokens[idx];
        if (tok === aTok) return true;
        if (stripQuotes(tok) === stripQuotes(aTok)) return true;

        // Сравниваем целый эталон без округления Number, в том числе при записи через e.
        if (integerToken.test(aTok)) return decimalKey(tok) === decimalKey(aTok);

        const numU = Number(tok);
        const numA = Number(aTok);
        if (!Number.isFinite(numU) || !Number.isFinite(numA)) return false;
        return Math.abs(numU - numA) <= Math.abs(numA) * 1e-6;
      });
      if (allTokensMatch) {
        return {
          match: true,
          tip: 'Совет: значения совпали по смыслу! В следующий раз разделяй их так же, как выводит программа.'
        };
      }
    }

    // 7. Регистронезависимое совпадение
    if (normYo(stripQuotes(stripDot(u))).toLowerCase() === normYo(stripQuotes(stripDot(a))).toLowerCase()) {
      return { match: true, tip: 'Совет: обрати внимание на регистр букв.' };
    }

    return { match: false, tip: null };
  }

  // ─── Проверка Code ────────────────────────────────────────────────────────────

  /**
   * Запускает код ученика без зачёта (ручной запуск с экспериментальным stdin).
   * Выводит результат или ошибку в консоль.
   * Не засчитывает задачу, не отправляет телеметрию успешного решения, не открывает кнопку «Дальше».
   */
  async function runStudentCode() {
    const dom = window.VkatApp.dom;
    const state = window.VkatApp.state;
    const task = window.VkatApp.getCurrentTask();
    if (!task || state.isChecking) return;

    state.isChecking = true;
    if (dom.btnExec) {
      dom.btnExec.disabled = true;
      dom.btnExec.textContent = 'Запуск...';
    }
    if (dom.btnRun) dom.btnRun.disabled = true;

    try {
      const code = dom.editor.value;
      const customStdin = dom.stdinEditor && dom.stdinPanel && dom.stdinPanel.style.display !== 'none'
        ? dom.stdinEditor.value
        : (task.stdin || null);

      const result = await window.CodeChecker.runCode(code, 7000, customStdin);

      dom.consolePanel.style.display = 'block';
      if (result.error) {
        dom.consolePanel.classList.add('err');
        dom.consoleOut.textContent = result.stdout ? (result.stdout + '\n' + result.error) : result.error;
      } else {
        dom.consolePanel.classList.remove('err');
        dom.consoleOut.textContent = result.stdout || '(программа ничего не вывела)';
      }
    } catch (err) {
      dom.consolePanel.style.display = 'block';
      dom.consolePanel.classList.add('err');
      dom.consoleOut.textContent = String(err);
    } finally {
      state.isChecking = false;
      dom.errorExplain.style.display = 'none';
      dom.improveBox.classList.remove('visible');
      dom.resultBox.classList.add('visible', 'console-only');
      window.VkatApp?.animate?.(dom.resultBox, 'motion-panel-in');
      revealResult(dom.resultBox);
      if (dom.btnExec) {
        dom.btnExec.disabled = false;
        dom.btnExec.textContent = '▶ Запустить';
      }
      if (dom.btnRun) {
        dom.btnRun.disabled = false;
        dom.btnRun.textContent = 'Проверить';
      }
    }
  }

  /**
   * Запускает решение ученика через CodeChecker.checkSolution().
   * При успехе — отмечает задание пройденным и показывает кнопку «Дальше».
   * При ошибке — показывает трассировку и дружелюбное объяснение (FriendlyErrors).
   */
  async function runCheck() {
    const dom = window.VkatApp.dom;
    const state = window.VkatApp.state;
    const makeups = window.Vkat.get('makeups');
    const isMakeup = !!makeups.task;
    const task = makeups.task || window.VkatApp.getCurrentTask();
    if (!task || state.isChecking || (isMakeup && dom.editor.readOnly)) return;
    const code = dom.editor.value;
    const isCurrent = () => isMakeup
      ? makeups.task === task && dom.editor.value === code
      : !makeups.task;

    state.isChecking = true;
    dom.btnRun.disabled = true;
    dom.btnRun.textContent = 'Проверяем...';

    try {
      const result = await window.CodeChecker.checkSolution(code, task, 7000);
      if (!isCurrent()) return;
      if (isMakeup && !result.isSandboxError) makeups.checked(result.passed);

      // Телеметрия CONNECT: попытка решения
      if (!isMakeup && window.VkatConnect) {
        window.VkatConnect.trackCheck(task, {
          passed: result.passed,
          errorText: result.isSyntaxError || result.isRuntimeError || result.failedTest?.type === 'error'
            ? result.stdout : undefined,
          isSyntaxError: result.isSyntaxError,
          code: code
        });
      }

      dom.resultBox.classList.remove('console-only');
      dom.resultBox.classList.add('visible');
      window.VkatApp?.animate?.(dom.resultBox, 'motion-panel-in');
      const trace = document.getElementById('python-trace');
      trace.hidden = true;
      trace.removeAttribute('open');
      dom.improveBox.removeAttribute('open');

      if (result.passed) {
        // Успех
        dom.resultMark.className = 'result-mark ok';
        dom.resultMark.textContent = '✓';
        window.VkatApp?.animate?.(dom.resultMark, 'motion-play');
        dom.resultTitle.className = 'result-title';
        dom.resultTitle.textContent = result.title;
        dom.resultSub.textContent = result.sub;
        dom.errorExplain.style.display = 'none';

        // Отмечаем задачу выполненной
        if (!isMakeup) {
          state.completedTasks.add(task.id);
          window.VkatApp.saveStorage();
          window.VkatApp.updateCourseProgress();
          window.VkatRenderers.renderStepDots(state.topics[state.currentTopicIndex]);
        }

        // Консоль
        if (result.stdout && result.stdout.trim().length > 0) {
          dom.consolePanel.style.display = 'block';
          dom.consolePanel.classList.remove('err');
          dom.consoleOut.textContent = result.stdout;
        } else {
          dom.consolePanel.style.display = 'none';
        }

        // Блок "Как сделать лучше"
        if (result.improveTips && result.improveTips.length > 0) {
          dom.improveBox.classList.add('visible');
          dom.improveContent.innerHTML = result.improveTips.map(tip => `<p>${tip}</p>`).join('');
        } else {
          dom.improveBox.classList.remove('visible');
        }

        // Кнопка перехода к следующему заданию
        if (!isMakeup || !makeups.complete()) {
          dom.btnNext.style.display = 'inline-block';
          window.VkatApp?.animate?.(dom.btnNext, 'motion-reveal');
          dom.btnNext.focus();
        } else {
          dom.resultTitle.textContent = 'Все задания отработки решены';
        }
      } else {
        // Ошибка
        dom.resultMark.className = 'result-mark err';
        dom.resultMark.textContent = '×';
        window.VkatApp?.animate?.(dom.resultMark, 'motion-play');
        dom.resultTitle.className = 'result-title err';
        dom.resultTitle.textContent = result.title;
        dom.resultSub.textContent = result.sub;

        // Понятное объяснение ошибки, если есть
        if (result.friendlyExplain) {
          dom.errorExplain.style.display = 'block';
          dom.errorExplainText.textContent = result.friendlyExplain;
          window.VkatApp?.animate?.(dom.errorExplain, 'motion-reveal');
        } else {
          dom.errorExplain.style.display = 'none';
        }

        // Для ошибок Python stdout содержит саму диагностику. Обычный вывод оставляем видимым.
        const pythonError = result.isRuntimeError || result.isSyntaxError || result.failedTest?.type === 'error';
        if (result.failedTest?.hidden) {
          dom.consolePanel.style.display = 'none';
        } else if (pythonError && result.stdout) {
          const frames = Array.from(result.stdout.matchAll(/File "<student>", line (\d+)/g));
          const line = frames.length ? frames[frames.length - 1][1] : '';
          const reason = result.stdout.trim().split('\n').pop();
          if (result.isRuntimeError) {
            dom.resultSub.textContent = (line ? 'Строка ' + line + ' · ' : '') + reason;
          }
          trace.querySelector('pre').textContent = result.stdout;
          trace.hidden = dom.resultSub.textContent.includes(result.stdout.trim());
          dom.consolePanel.style.display = 'none';
        } else if (result.stdout && result.stdout.trim().length > 0) {
          dom.consolePanel.style.display = 'block';
          dom.consolePanel.classList.add('err');
          dom.consoleOut.textContent = result.stdout;
        } else {
          dom.consolePanel.style.display = 'none';
        }

        dom.improveBox.classList.remove('visible');
        dom.btnNext.style.display = 'none';
      }
    } catch (err) {
      console.error('Ошибка проверки:', err);
      if (!isCurrent()) return;
      dom.resultBox.classList.remove('console-only');
      dom.resultBox.classList.add('visible');
      window.VkatApp?.animate?.(dom.resultBox, 'motion-panel-in');
      dom.resultMark.className = 'result-mark err';
      dom.resultMark.textContent = '×';
      window.VkatApp?.animate?.(dom.resultMark, 'motion-play');
      dom.resultTitle.className = 'result-title err';
      document.getElementById('python-trace').hidden = true;
      dom.resultTitle.textContent = 'Ошибка среды выполнения Python';
      dom.resultSub.textContent = err.message || String(err);
      dom.errorExplain.style.display = 'none';
      dom.consolePanel.style.display = 'none';
      dom.improveBox.classList.remove('visible');
      dom.btnNext.style.display = 'none';
    } finally {
      if (isCurrent()) revealResult(dom.resultBox);
      state.isChecking = false;
      dom.btnRun.disabled = false;
      dom.btnRun.textContent = 'Проверить';
    }
  }

  // ─── Проверка Predict ────────────────────────────────────────────────────────

  /**
   * Запускает проверку предсказания.
   * Приоритет источника ответа: task.expectedOutput → реальный запуск через Pyodide.
   * Засчитывает задание только при верном ответе.
   */
  async function runPredictCheck() {
    const dom = window.VkatApp.dom;
    const state = window.VkatApp.state;
    const task = window.VkatApp.getCurrentTask();
    if (!task) return;

    dom.btnPredictCheck.disabled = true;
    dom.btnPredictCheck.textContent = 'Запускаем...';

    try {
      let actualVal = '';
      if (typeof task.expectedOutput === 'string') {
        actualVal = normalize(task.expectedOutput);
      } else if (window.CodeChecker && typeof window.CodeChecker.runCode === 'function') {
        const runRes = await window.CodeChecker.runCode(task.code, 7000, task.stdin || null);
        actualVal = normalize(runRes.stdout);
      }

      const userVal = normalize(dom.predictInput.value);

      // Сохраняем черновик ответа
      state.codeDrafts[task.id] = dom.predictInput.value;

      dom.predictResultBox.classList.add('visible');
      window.VkatApp?.animate?.(dom.predictResultBox, 'motion-panel-in');
      revealResult(dom.predictResultBox);

      const matchRes = fuzzyPredictMatch(userVal, actualVal);

      // Телеметрия CONNECT: попытка решения predict
      if (window.VkatConnect) {
        window.VkatConnect.trackCheck(task, {
          passed: matchRes.match,
          completed: matchRes.match,
          userAnswer: dom.predictInput.value
        });
      }

      if (matchRes.match) {
        // Успех: отмечаем задачу выполненной только при совпадении ответа
        state.completedTasks.add(task.id);
        window.VkatApp.saveStorage();
        window.VkatApp.updateCourseProgress();
        window.VkatRenderers.renderStepDots(state.topics[state.currentTopicIndex]);

        dom.predictResultMark.className = 'result-mark ok';
        dom.predictResultMark.textContent = '✓';
        window.VkatApp?.animate?.(dom.predictResultMark, 'motion-play');
        dom.predictResultTitle.className = 'result-title';
        dom.predictResultTitle.textContent = matchRes.tip ? 'Ответ засчитан' : 'Ответ совпал';

        let subMsg = `Фактический вывод:\n${actualVal || '(пустая строка)'}`;
        if (matchRes.tip) {
          subMsg += `\n\n${matchRes.tip}`;
        }
        dom.predictResultSub.textContent = subMsg;
        dom.predictExplainContent.textContent = task.explain || '';
        dom.btnPredictNext.style.display = 'inline-block';
        window.VkatApp?.animate?.(dom.btnPredictNext, 'motion-reveal');
        dom.btnPredictNext.focus();
      } else {
        // Ошибка: задание не засчитывается, перейти дальше нельзя
        dom.predictResultMark.className = 'result-mark err';
        dom.predictResultMark.textContent = '×';
        window.VkatApp?.animate?.(dom.predictResultMark, 'motion-play');
        dom.predictResultTitle.className = 'result-title err';
        dom.predictResultTitle.textContent = 'Ответ отличается от фактического вывода';

        let diffMsg = `Твой ответ:\n${userVal || '(пусто)'}\n\nФактический вывод программы:\n${actualVal || '(пусто)'}`;
        if (actualVal.includes('\n') && !userVal.includes('\n')) {
          diffMsg += '\n\nПодсказка: каждый вызов print() выводит значение с новой строки.';
        } else if (
          (userVal.startsWith('"') && userVal.endsWith('"')) ||
          (userVal.startsWith("'") && userVal.endsWith("'"))
        ) {
          const stripped = userVal.slice(1, -1);
          if (stripped === actualVal) {
            diffMsg += '\n\nПодсказка: функция print() выводит текст строки без кавычек.';
          }
        }
        dom.predictResultSub.textContent = diffMsg;
        dom.predictExplainContent.textContent = '';
        dom.btnPredictNext.style.display = 'none';
      }
    } catch (err) {
      console.error('Ошибка в predict:', err);
      dom.predictResultBox.classList.add('visible');
      window.VkatApp?.animate?.(dom.predictResultBox, 'motion-panel-in');
      dom.predictResultMark.className = 'result-mark err';
      dom.predictResultMark.textContent = '×';
      window.VkatApp?.animate?.(dom.predictResultMark, 'motion-play');
      dom.predictResultTitle.className = 'result-title err';
      dom.predictResultTitle.textContent = 'Ошибка при проверке';
      dom.predictResultSub.textContent = err.message || String(err);
      dom.btnPredictNext.style.display = 'none';
    } finally {
      dom.btnPredictCheck.disabled = false;
      dom.btnPredictCheck.textContent = 'Проверить';
    }
  }

  // ─── Проверка Quiz ────────────────────────────────────────────────────────────

  /**
   * Проверяет ответ на вопрос с вариантами.
   * Верный ответ: засчитывает задание, показывает «Дальше».
   * Неверный ответ: сообщение об ошибке, можно попробовать снова.
   */
  async function runQuizCheck() {
    const dom = window.VkatApp.dom;
    const state = window.VkatApp.state;
    const task = window.VkatApp.getCurrentTask();
    if (!task) return;

    if (state.selectedQuizOption === null) {
      await window.Vkat.get('modals').alert('Пожалуйста, выбери вариант ответа.');
      return;
    }

    const isCorrect = state.selectedQuizOption === task.correct;

    // Телеметрия CONNECT: ответ на тест
    if (window.VkatConnect) {
      const options = Array.isArray(task.options) ? task.options : [];
      const chosen = options[state.selectedQuizOption];
      window.VkatConnect.trackCheck(task, {
        passed: isCorrect,
        completed: isCorrect,
        userAnswer: chosen != null ? String(chosen) : String(state.selectedQuizOption)
      });
    }

    dom.quizResultBox.classList.add('visible');
    window.VkatApp?.animate?.(dom.quizResultBox, 'motion-panel-in');
    revealResult(dom.quizResultBox);

    if (isCorrect) {
      dom.quizResultMark.className = 'result-mark ok';
      dom.quizResultMark.textContent = '✓';
      window.VkatApp?.animate?.(dom.quizResultMark, 'motion-play');
      dom.quizResultTitle.className = 'result-title';
      dom.quizResultTitle.textContent = 'Верно!';
      dom.quizResultSub.textContent = 'Правильный вариант выбран.';
      dom.quizExplainContent.textContent = task.explain || '';

      state.completedTasks.add(task.id);
      window.VkatApp.saveStorage();
      window.VkatApp.updateCourseProgress();
      window.VkatRenderers.renderStepDots(state.topics[state.currentTopicIndex]);

      dom.btnQuizNext.style.display = 'inline-block';
      window.VkatApp?.animate?.(dom.btnQuizNext, 'motion-reveal');
      dom.btnQuizNext.focus();
    } else {
      dom.quizResultMark.className = 'result-mark err';
      dom.quizResultMark.textContent = '×';
      window.VkatApp?.animate?.(dom.quizResultMark, 'motion-play');
      dom.quizResultTitle.className = 'result-title err';
      dom.quizResultTitle.textContent = 'Неверно';
      dom.quizResultSub.textContent = 'Подумай ещё и выбери другой вариант ответа.';
      dom.quizExplainContent.textContent = '';
      dom.btnQuizNext.style.display = 'none';
    }
  }

  // ─── Экспорт публичного API ───────────────────────────────────────────────────

  window.VkatCheckers = {
    runCheck,
    runStudentCode,
    runPredictCheck,
    runQuizCheck,
    fuzzyPredictMatch
  };

  window.Vkat.define('checkers', window.VkatCheckers);
})(window);
