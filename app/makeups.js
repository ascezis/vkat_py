// Локальная выдача. Встроенный редактор остаётся общим, курс и его позиция не меняются.
(function (window) {
  'use strict';

  const contract = window.Vkat.get('makeupContract');
  let session = null;
  let task = null;
  let item = null;
  let timer;
  let lastActivity = 0;
  let countedUntil = 0;
  let remainder = 0;
  let dirty = false;
  const byId = id => document.getElementById(id);

  function createRecord(assignment) {
    const { assignmentId, revision, template } = assignment;
    const items = template.tasks.map(source => ({
      taskId: source.id, code: source.starterCode, passed: false,
      attempts: 0, hintsOpened: 0, activeSeconds: 0
    }));
    return {
      assignment, index: 0,
      progress: {
        schemaVersion: 1, kind: 'progress', assignmentId, revision,
        sequence: 0, updatedAt: new Date().toISOString(), items
      }
    };
  }

  function summary(record) {
    const items = record.progress.items;
    return 'Решено ' + items.filter(entry => entry.passed).length + ' из ' + items.length;
  }

  function showLibrary() {
    const dialog = /** @type {HTMLDialogElement} */ (byId('makeup-library'));
    const list = byId('makeup-list');
    const error = byId('makeup-error');
    error.textContent = '';
    list.replaceChildren();
    try {
      const records = window.VkatStorage.listMakeups();
      for (const record of records) {
        const { assignment } = record;
        const button = document.createElement('button');
        button.className = 'btn-tree-toggle';
        const title = document.createElement('strong');
        title.textContent = assignment.template.title;
        button.append(title, assignment.studentLabel + ' · раунд ' + assignment.revision + ' · ' + summary(record));
        button.addEventListener('click', () => openRecord(record));
        list.append(button);
      }
    } catch {
      error.textContent = 'Не удалось прочитать отработки этого профиля.';
    }
    dialog.showModal();
  }

  async function importFile(file) {
    const profileId = window.VkatStorage.getActiveProfileSync().id;
    const dialog = /** @type {HTMLDialogElement} */ (byId('makeup-library'));
    const error = byId('makeup-error');
    const button = /** @type {HTMLButtonElement} */ (byId('makeup-import'));
    button.disabled = true;
    error.textContent = '';
    try {
      if (!/\.vkat$/i.test(file.name)) throw new Error('Выберите файл с расширением .vkat.');
      if (file.size > contract.maxBytes) throw new Error('Файл превышает 2 МиБ.');
      const bytes = await file.arrayBuffer();
      if (!dialog.open || window.VkatStorage.getActiveProfileSync()?.id !== profileId) return;
      const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
      const assignment = contract.parse(text);
      if (!window.VkatApp.state.topics.some(topic => topic.id === assignment.template.topicId)) {
        throw new Error('Тема этой отработки отсутствует в текущей версии ВКАТа.');
      }
      const existing = window.VkatStorage.listMakeups().find(record =>
        record.assignment.assignmentId === assignment.assignmentId && record.assignment.revision === assignment.revision);
      if (existing) {
        if (!contract.samePacket(existing.assignment, assignment)) {
          throw new Error('У этой выдачи уже есть другой комплект. Уточните файл у преподавателя.');
        }
        dialog.close();
        if (await window.Vkat.get('modals').confirm('Отработка уже открывалась. Продолжить с сохранённого места?', { okText: 'Продолжить' })) {
          openRecord(existing);
        } else {
          showLibrary();
        }
        return;
      }
      const record = createRecord(assignment);
      window.VkatStorage.saveMakeup(profileId, record, null);
      openRecord(record);
    } catch (err) {
      if (err instanceof SyntaxError || err instanceof TypeError) {
        error.textContent = 'Не удалось прочитать файл. Нужен пакет .vkat в формате JSON UTF-8.';
      } else {
        error.textContent = err instanceof DOMException ? 'Не удалось открыть или сохранить файл. Проверьте свободное место.' : err.message;
      }
    } finally {
      button.disabled = false;
    }
  }

  function openRecord(record) {
    const dialog = /** @type {HTMLDialogElement} */ (byId('makeup-library'));
    dialog.close();
    session = { record, profileId: window.VkatStorage.getActiveProfileSync().id };
    const { assignment } = record;
    byId('makeup-title').textContent = assignment.template.title + ' · ' + assignment.studentLabel;
    window.VkatApp.showScreen('makeup');
    render();
  }

  function render() {
    const { record } = session;
    const { index, assignment } = record;
    item = record.progress.items[index];
    task = contract.toTask(assignment.template.tasks[index], assignment.allowHints);
    window.VkatRenderers.renderCodeView(task, item.code);
    const dom = window.VkatApp.dom;
    dom.explainLabel.textContent = 'отработка · задание ' + (index + 1);
    if (assignment.dueAt) {
      dom.explainContent.textContent = 'Срок сдачи · ' + new Date(assignment.dueAt).toLocaleString('ru-RU');
    }
    dom.editor.scrollTop = 0;
    dom.editor.scrollLeft = 0;
    const select = /** @type {HTMLSelectElement} */ (byId('makeup-task'));
    select.replaceChildren(...assignment.template.tasks.map((source, i) => new Option('', String(i))));
    select.selectedIndex = index;
    remainder = 0;
    lastActivity = countedUntil = performance.now();
    refresh();
  }

  function complete() {
    return session.record.progress.items.every(entry => entry.passed);
  }

  function refresh(message = '') {
    const { record } = session;
    const status = byId('makeup-status');
    status.classList.toggle('error', !!message);
    status.textContent = summary(record) + ' · ' + (message || (dirty ? 'Сохранение…' : 'Сохранено'));
    const select = /** @type {HTMLSelectElement} */ (byId('makeup-task'));
    record.progress.items.forEach((entry, i) => {
      const title = record.assignment.template.tasks[i].title;
      const label = (entry.passed ? '✓ ' : '') + (i + 1) + '. ' + title;
      if (select.options[i].textContent !== label) select.options[i].textContent = label;
    });
    window.VkatApp.dom.btnNext.style.display = item.passed && !complete() ? 'inline-block' : 'none';
  }

  function accountTime() {
    if (!session || !lastActivity) return;
    const now = performance.now();
    remainder += Math.max(0, Math.min(now, lastActivity + 60000) - countedUntil);
    countedUntil = now;
    if (remainder >= 1000) {
      item.activeSeconds += Math.floor(remainder / 1000);
      remainder %= 1000;
      dirty = true;
    }
  }

  function activity() {
    if (!session || document.hidden) return;
    accountTime();
    lastActivity = countedUntil = performance.now();
  }

  function save() {
    clearTimeout(timer);
    accountTime();
    if (!dirty) return;
    const { record, profileId } = session;
    const progress = record.progress;
    const previous = progress.sequence;
    progress.sequence++;
    progress.updatedAt = new Date().toISOString();
    try {
      window.VkatStorage.saveMakeup(profileId, record, previous);
      dirty = false;
      refresh();
    } catch (err) {
      progress.sequence = previous;
      refresh(err instanceof DOMException ? 'Не сохранено. Проверьте свободное место.' : err.message);
    }
  }

  function edit(code) {
    if (!session || item.code === code) return;
    item.code = code;
    item.passed = false;
    window.VkatApp.dom.resultBox.classList.remove('visible');
    dirty = true;
    refresh();
    clearTimeout(timer);
    timer = setTimeout(save, 350);
  }

  function checked(passed) {
    item.attempts++;
    item.passed = passed;
    dirty = true;
    save();
  }

  function openedHint() {
    item.hintsOpened++;
    dirty = true;
    save();
  }

  function selectTask(index) {
    accountTime();
    session.record.index = index;
    dirty = true;
    render();
    save();
  }

  function next() {
    const { index, progress } = session.record;
    const after = progress.items.findIndex((entry, i) => i > index && !entry.passed);
    const pending = after >= 0 ? after : progress.items.findIndex(entry => !entry.passed);
    if (pending >= 0) selectTask(pending);
  }

  function leave() {
    save();
    window.VkatApp.dom.screenLesson.classList.remove('makeup-mode');
    session = task = item = null;
    dirty = false;
  }

  function init() {
    const input = /** @type {HTMLInputElement} */ (byId('makeup-file'));
    byId('btn-makeups').addEventListener('click', showLibrary);
    byId('makeup-import').addEventListener('click', () => input.click());
    input.addEventListener('change', () => {
      const file = input.files[0];
      input.value = '';
      if (file) importFile(file);
    });
    byId('makeup-home').addEventListener('click', async () => {
      save();
      if (dirty && !await window.Vkat.get('modals').confirm('Изменения не сохранены. Выйти и потерять их?')) return;
      window.VkatApp.showScreen('start');
      byId('btn-makeups').focus();
    });
    const select = /** @type {HTMLSelectElement} */ (byId('makeup-task'));
    select.addEventListener('change', () => selectTask(select.selectedIndex));
    for (const event of ['pointerdown', 'keydown', 'input']) {
      window.VkatApp.dom.screenLesson.addEventListener(event, activity);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && session) {
        save();
        lastActivity = 0;
      }
    });
    window.addEventListener('pagehide', () => { if (session) save(); });
  }

  window.Vkat.define('makeups', { init, leave, edit, checked, openedHint, complete, next, get task() { return task; } });
})(window);
