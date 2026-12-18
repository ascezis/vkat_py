// Локальная выдача. Встроенный редактор остаётся общим, курс и его позиция не меняются.
(function (window) {
  'use strict';

  const contract = window.Vkat.get('makeupContract');
  const sync = window.Vkat.get('makeupSync');
  let session = null;
  let task = null;
  let item = null;
  let timer;
  let lastActivity = 0;
  let countedUntil = 0;
  let remainder = 0;
  let dirty = false;
  let linkKey;
  let linkRequest = 0;
  const credentials = new Map();
  const byId = id => document.getElementById(id);
  const recordKey = assignment => assignment.assignmentId + ':' + assignment.revision;

  function resumeProfileSync() {
    const profile = window.VkatStorage.getActiveProfileSync();
    if (!profile) return;
    const savedKeys = window.VkatStorage.getMakeupCredentials(profile.id);
    for (const [id, key] of Object.entries(savedKeys)) {
      credentials.set(profile.id + ':' + id, key);
    }
    if (Object.keys(savedKeys).length) {
      try {
        for (const record of window.VkatStorage.listMakeups()) queue(profile.id, record);
      } catch {
        // Ошибка чтения профиля отображается при открытии списка отработок.
      }
    }
  }

  async function openPersonalAssignment() {
    if (!linkKey) return;
    const key = linkKey;
    const request = ++linkRequest;
    const status = byId('makeup-link-status');
    const retry = byId('makeup-retry');
    retry.hidden = true;
    status.textContent = 'Загружаем выданную отработку…';
    window.VkatApp.showScreen('makeup-entry');
    try {
      if (!window.VkatStorage.getActiveProfileSync()) await window.VkatProfiles.selectGuestProfile();
      const profile = window.VkatStorage.getActiveProfileSync();
      const savedKeys = window.VkatStorage.getMakeupCredentials(profile.id);
      const records = window.VkatStorage.listMakeups();
      const saved = records.find(record => savedKeys[recordKey(record.assignment)] === key);
      const assignment = await fetchAssignment(key, saved);
      if (request !== linkRequest || window.VkatStorage.getActiveProfileSync()?.id !== profile.id) return;
      const previous = records.find(record =>
        recordKey(record.assignment) === recordKey(assignment));
      if (previous && !contract.samePacket(previous.assignment, assignment)) {
        throw new Error('У этой выдачи уже есть другой комплект. Уточни ссылку у преподавателя.');
      }
      const record = previous || createRecord(assignment);
      if (!previous) window.VkatStorage.saveMakeup(profile.id, record, null);
      credentials.set(profile.id + ':' + recordKey(assignment), key);
      window.VkatStorage.saveMakeupCredential(profile.id, recordKey(assignment), key);
      queue(profile.id, record, true);
      openRecord(record);
    } catch (error) {
      if (request !== linkRequest) return;
      status.textContent = error instanceof TypeError || error.name === 'TimeoutError'
        ? 'Сервер отработок недоступен. Попроси файл .vkat или открой ссылку ещё раз позже.'
        : error.message;
      retry.hidden = false;
    }
  }

  async function fetchAssignment(key, saved) {
    let response;
    try {
      response = await fetch('/api/v1/assignment', {
        headers: { Authorization: 'Bearer ' + key },
        signal: AbortSignal.timeout(10000)
      });
    } catch (error) {
      if (saved && (error instanceof TypeError || error.name === 'TimeoutError')) return saved.assignment;
      throw error;
    }
    if (response.status === 503 && saved) return saved.assignment;
    if (response.status === 401 && saved?.report) return saved.assignment;
    if (!response.ok) throw new Error('Ссылка недоступна. Запроси новую ссылку или файл .vkat.');
    const body = await response.text();
    if (new Blob([body]).size > contract.maxBytes) throw new Error('Комплект превышает 2 МиБ.');
    return contract.parse(body);
  }

  function credentialFor(profileId, assignment) {
    return credentials.get(profileId + ':' + recordKey(assignment));
  }

  function queue(profileId, record, immediate = false) {
    sync.queue(profileId, record, credentialFor(profileId, record.assignment), immediate);
  }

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
    const empty = byId('makeup-empty');
    empty.hidden = true;
    try {
      const records = window.VkatStorage.listMakeups();
      empty.hidden = records.length > 0;
      for (const record of records) {
        const { assignment } = record;
        const button = document.createElement('button');
        button.className = 'makeup-record';
        const title = document.createElement('strong');
        title.textContent = assignment.template.title;
        const info = document.createElement('span');
        info.className = 'makeup-record-info';
        info.textContent = assignment.studentLabel + ' · раунд ' + assignment.revision;
        const progress = document.createElement('span');
        progress.className = 'makeup-record-progress';
        progress.textContent = record.receipt ? 'Отчёт принят' : record.report ? 'Отчёт готов' : summary(record);
        const arrow = document.createElement('span');
        arrow.className = 'makeup-record-arrow';
        arrow.textContent = '→';
        arrow.setAttribute('aria-hidden', 'true');
        button.append(title, info, progress, arrow);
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
    byId('makeup-home').hidden = Boolean(linkKey);
    byId('makeup-title').textContent = assignment.template.title;
    byId('makeup-student').textContent = assignment.studentLabel + ' · раунд ' + assignment.revision;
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
    byId('makeup-task-picker').hidden = assignment.template.tasks.length === 1;
    select.selectedIndex = index;
    remainder = 0;
    countedUntil = performance.now();
    lastActivity = record.report ? 0 : countedUntil;
    refresh();
  }

  function complete() {
    return session.record.progress.items.every(entry => entry.passed);
  }

  function refresh(message = '') {
    const { record } = session;
    const status = byId('makeup-status');
    const items = record.progress.items;
    const progress = /** @type {HTMLProgressElement} */ (byId('makeup-progress'));
    progress.max = items.length;
    progress.value = items.filter(entry => entry.passed).length;
    const count = byId('makeup-count');
    const label = summary(record);
    if (count.textContent !== label) count.textContent = label;
    status.classList.toggle('error', !!message);
    const saveStatus = message || (record.receipt ? 'Отчёт принят' : record.report ? 'Готов к отправке' :
      dirty ? 'Сохранение…' : 'Сохранено');
    if (status.textContent !== saveStatus) status.textContent = saveStatus;
    const syncStatus = byId('makeup-sync-status');
    const delivery = record.receipt ? '' : sync.status(session.profileId, record.assignment) || '';
    if (syncStatus.textContent !== delivery) syncStatus.textContent = delivery;
    syncStatus.hidden = !delivery;
    const select = /** @type {HTMLSelectElement} */ (byId('makeup-task'));
    record.progress.items.forEach((entry, i) => {
      const title = record.assignment.template.tasks[i].title;
      const label = (entry.passed ? '✓ ' : '') + (i + 1) + '. ' + title;
      if (select.options[i].textContent !== label) select.options[i].textContent = label;
    });
    const dom = window.VkatApp.dom;
    dom.btnNext.style.display = item.passed && !complete() ? 'inline-block' : 'none';
    dom.editor.readOnly = Boolean(record.report);
    dom.btnRun.hidden = Boolean(record.report);
    const submit = byId('makeup-submit');
    submit.hidden = !complete();
    const credential = credentialFor(session.profileId, record.assignment);
    const send = byId('makeup-send');
    send.hidden = !complete() || !credential || Boolean(record.receipt);
    send.textContent = record.report ? 'Повторить отправку' : 'Отправить преподавателю';
    submit.textContent = record.report || !send.hidden ? 'Скачать отчёт' : 'Сдать отработку';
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
    if (!session || session.record.report || document.hidden) return;
    accountTime();
    lastActivity = countedUntil = performance.now();
  }

  function save() {
    clearTimeout(timer);
    accountTime();
    if (!dirty) return true;
    const { record, profileId } = session;
    const progress = record.progress;
    const previous = progress.sequence;
    progress.sequence++;
    progress.updatedAt = new Date().toISOString();
    try {
      window.VkatStorage.saveMakeup(profileId, record, previous);
      dirty = false;
      refresh();
      queue(profileId, record);
      return true;
    } catch (err) {
      progress.sequence = previous;
      refresh(err instanceof DOMException ? 'Не сохранено. Проверьте свободное место.' : err.message);
      return false;
    }
  }

  function edit(code) {
    if (!session || session.record.report || item.code === code) return;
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
    if (session.record.report) return;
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
    const dom = window.VkatApp.dom;
    dom.screenLesson.classList.remove('makeup-mode');
    dom.editor.readOnly = false;
    dom.btnRun.hidden = false;
    byId('makeup-submit').hidden = true;
    byId('makeup-send').hidden = true;
    session = task = item = null;
    dirty = false;
  }

  function prepareReport() {
    if (!session || !complete() || window.VkatApp.state.isChecking) return;
    const { record } = session;
    const { assignmentId, revision } = record.assignment;
    if (!record.report) {
      accountTime();
      const report = {
        schemaVersion: 1, kind: 'report', assignmentId, revision,
        reportId: reportId(), submittedAt: new Date().toISOString(),
        items: record.progress.items.map(entry => ({ ...entry }))
      };
      if (report.items.some(entry => !entry.code.trim() || [...entry.code].length > 32768)) {
        refresh('Код каждого решения должен содержать от 1 до 32 768 символов.');
        return;
      }
      if (reportBlob(report).size > contract.maxBytes) {
        refresh('Отчёт превышает 2 МиБ. Сократи решения и проверь их снова.');
        return;
      }
      record.report = report;
      lastActivity = 0;
      dirty = true;
      if (!save()) {
        delete record.report;
        lastActivity = countedUntil = performance.now();
        return;
      }
      byId('autocomplete-popup').style.display = 'none';
    }

    return record.report;
  }

  function submitReport() {
    const report = prepareReport();
    if (!report) return;
    const record = session.record;
    const url = URL.createObjectURL(reportBlob(report));
    const link = document.createElement('a');
    link.href = url;
    link.download = record.assignment.template.templateId + '-' + record.report.reportId + '.vkat-report';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    byId('makeup-submit').focus();
  }

  function sendReport() {
    if (!session || !prepareReport()) return;
    queue(session.profileId, session.record, true);
  }

  function syncChanged(profileId, assignment, receipt) {
    if (session?.profileId !== profileId || recordKey(session.record.assignment) !== recordKey(assignment)) return;
    if (receipt && receipt.reportId === session.record.report?.reportId) {
      session.record.receipt = receipt;
      if (document.activeElement === byId('makeup-send')) byId('makeup-submit').focus();
    }
    refresh();
  }

  function reportBlob(report) {
    return new Blob([JSON.stringify(report, null, 2) + '\n'], { type: 'application/json' });
  }

  function reportId() {
    // getRandomValues доступен и в локальной сети при запуске по HTTP.
    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
  }

  function readLink() {
    const fragment = /^#makeup=([A-Za-z0-9_-]{43})$/.exec(window.location.hash);
    if (!fragment || !/^https?:$/.test(window.location.protocol)) return false;
    linkKey = fragment[1];
    window.VkatStorage.writePersonalMakeupLink(linkKey);
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    return true;
  }

  function init() {
    sync.init(syncChanged);
    if (!readLink() && /^https?:$/.test(window.location.protocol)) {
      const savedKey = window.VkatStorage.readPersonalMakeupLink();
      if (savedKey && /^[A-Za-z0-9_-]{43}$/.test(savedKey)) linkKey = savedKey;
    }
    window.addEventListener('hashchange', () => {
      if (!readLink()) return;
      openPersonalAssignment();
    });
    byId('makeup-retry').addEventListener('click', openPersonalAssignment);
    const input = /** @type {HTMLInputElement} */ (byId('makeup-file'));
    byId('btn-makeups').addEventListener('click', showLibrary);
    byId('makeup-import').addEventListener('click', () => input.click());
    byId('makeup-submit').addEventListener('click', submitReport);
    byId('makeup-send').addEventListener('click', sendReport);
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

  window.Vkat.define('makeups', {
    init, resumeProfileSync, openPersonalAssignment, leave, edit, checked, openedHint, complete, next,
    get isPersonalLink() { return Boolean(linkKey); },
    get task() { return task; }
  });
})(window);
