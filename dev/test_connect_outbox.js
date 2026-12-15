/**
 * Регрессии клиентской телеметрии CONNECT.
 * Запуск: node dev/test_connect_outbox.js
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const appDir = path.join(__dirname, '..', 'app');
const endpoint = 'http://teacher.invalid';
const settleFetch = () => new Promise(resolve => setImmediate(resolve));

function createHarness(initialOutbox = []) {
  const task = { id: 'step-a', type: 'code', title: 'Проверка кода' };
  const state = {
    topics: [
      { id: 'topic-a', stageId: 'core', title: 'Тема A', items: [task, { id: 'extra-a', optional: true }] },
      { id: 'topic-b', stageId: 'core', title: 'Тема Б', items: [{ id: 'step-b' }] }
    ],
    stages: [{ id: 'core', title: 'Основной курс' }],
    currentTopicIndex: 0,
    currentTaskIndex: 0,
    completedTasks: new Set(['step-a', 'step-b', 'old-step'])
  };
  let outbox = structuredClone(initialOutbox);
  const responses = new Map();
  const requests = [];
  const timeouts = new Map();
  const dictionaryView = { hidden: true };
  const context = vm.createContext({
    VKAT_CONNECT_ENDPOINT: endpoint,
    VkatApp: {
      state,
      getCurrentTask: () => state.topics[state.currentTopicIndex]?.items[state.currentTaskIndex]
    },
    VkatLife: { _state: { module: { steps: [{ id: 'life-1' }, { id: 'life-2' }, { id: 'life-3' }] }, currentStepIndex: 0 } },
    VkatPet: { _state: { module: { steps: [{ id: 'pet-1' }, { id: 'pet-2' }] }, currentStepIndex: 0 } },
    PetDictionaryLab: { exercises: [{ id: 'dict-1' }] },
    document: {
      getElementById: id => id === 'pet-dictionary-view' ? dictionaryView : null,
      addEventListener: () => {},
      removeEventListener: () => {}
    },
    VkatStorage: {
      getOutbox: () => structuredClone(outbox),
      setOutbox: items => { outbox = structuredClone(items); }
    },
    async fetch(url, options) {
      const body = JSON.parse(options.body);
      requests.push({ url, options, body });
      const status = responses.get(body.itemId) ?? 200;
      if (status === 'network') throw new Error('Сеть недоступна');
      return { status, ok: status >= 200 && status < 300 };
    },
    setInterval: () => 1,
    clearInterval: () => {},
    setTimeout(callback, delay) {
      const handle = Symbol();
      timeouts.set(handle, { callback, delay });
      return handle;
    },
    clearTimeout: handle => timeouts.delete(handle)
  });
  context.window = context;
  for (const file of ['kernel.js', 'connect.js']) {
    vm.runInContext(fs.readFileSync(path.join(appDir, file), 'utf8'), context, { filename: file });
  }
  const connect = context.VkatConnect;
  return {
    connect,
    state,
    task,
    requests,
    responses,
    dictionaryView,
    start: () => connect.sessionStart('test-profile', 'Ученик'),
    queuedIds: () => outbox.map(item => item.data.itemId),
    async flushAfterSuccess() {
      await settleFetch();
      const scheduled = [...timeouts.entries()].find(([, timer]) => timer.delay === 0);
      assert.ok(scheduled, 'Успешная отправка должна запланировать досыл очереди');
      timeouts.delete(scheduled[0]);
      scheduled[1].callback();
      await settleFetch();
    }
  };
}

test('Пульс считает выполненные и все шаги одной текущей темы', () => {
  const { connect, state, requests, start } = createHarness();
  start();
  connect.trackScreen('lesson');
  state.currentTopicIndex = 1;
  connect.refreshLocation();
  const heartbeats = requests
    .map(request => request.body)
    .filter(body => body.kind === 'heartbeat' && body.location.screen === 'task');
  assert.deepEqual(heartbeats.map(({ topicId, completed, total }) => [topicId, completed, total]), [
    ['topic-a', 1, 2],
    ['topic-b', 1, 1]
  ]);
});

test('Пульс пет-проектов считает шаги проекта и лаборатории словаря', () => {
  const { connect, state, requests, start, dictionaryView } = createHarness();
  for (const id of ['life-1', 'life-2', 'pet-1']) state.completedTasks.add(id);
  start();
  connect.trackScreen('life');
  connect.trackScreen('pet');
  dictionaryView.hidden = false;
  connect.refreshLocation();
  const projectHeartbeats = requests
    .map(request => request.body)
    .filter(body => ['life', 'pet', 'pet_dict'].includes(body.topicId));
  assert.deepEqual(projectHeartbeats.map(({ topicId, completed, total }) => [topicId, completed, total]), [
    ['life', 2, 3],
    ['pet', 1, 2],
    ['pet_dict', 0, 1]
  ]);
});

test('Класс берётся из исключения, а успешная попытка не добавляет ошибок', async () => {
  const { connect, task, requests, start } = createHarness();
  start();
  connect.trackCheck(task, { passed: true, errorText: 'NameError: обычный вывод', code: 'print("NameError: обычный вывод")' });
  connect.trackCheck(task, {
    passed: false,
    errorText: 'Traceback (most recent call last):\n  File "<student>", line 1\nTypeError: в сообщении есть NameError'
  });
  connect.trackCheck(task, { passed: false, errorText: 'expected an indented block', isSyntaxError: true });
  connect.trackCheck(task, { passed: false, errorText: 'IndentationError: expected an indented block', isSyntaxError: true });
  await connect.trackStageComplete('core');

  const attempts = requests.map(request => request.body).filter(body => body.kind === 'attempt');
  assert.deepEqual(attempts.map(({ passed, errorClass }) => [passed, errorClass]), [
    [true, null],
    [false, 'TypeError'],
    [false, 'SyntaxError'],
    [false, 'IndentationError']
  ]);
  assert.equal(attempts[0].finalCode, 'print("NameError: обычный вывод")');
  assert.equal(attempts.some(body => Object.hasOwn(body, 'errorText')), false);
  const report = requests.find(request => request.url === endpoint + '/report').body;
  assert.equal(report.protocol, 'vkat-connect/v1');
  assert.deepEqual(report.summary, { totalItems: 2, completedItems: 1, totalAttempts: 4 });
  assert.deepEqual(report.solutions[0].errorsEncountered, ['TypeError', 'SyntaxError', 'IndentationError']);
});

test('Для многострочного сообщения и цепочки исключений класс определяется по traceback', () => {
  const { connect, task, requests, start } = createHarness();
  start();
  connect.trackCheck(task, {
    passed: false,
    errorText: [
      'Traceback (most recent call last):',
      '  File "<student>", line 1',
      'RuntimeError: сообщение в две строки',
      'ValueError: продолжение сообщения'
    ].join('\n')
  });
  connect.trackCheck(task, {
    passed: false,
    errorText: [
      'Traceback (most recent call last):',
      '  File "<student>", line 1',
      'TypeError: первоначальная ошибка',
      '',
      'The above exception was the direct cause of the following exception:',
      '',
      'Traceback (most recent call last):',
      '  File "<student>", line 5',
      'ValueError: итоговая ошибка'
    ].join('\n')
  });
  const attempts = requests.map(request => request.body).filter(body => body.kind === 'attempt');
  assert.deepEqual(attempts.map(({ errorClass }) => errorClass), ['RuntimeError', 'ValueError']);
});

const deliveryCases = [
  { status: 201, retry: false },
  { status: 400, retry: false },
  { status: 404, retry: false },
  { status: 422, retry: false },
  { status: 401, retry: true },
  { status: 403, retry: true },
  { status: 408, retry: true },
  { status: 429, retry: true },
  { status: 500, retry: true },
  { status: 503, retry: true },
  { status: 'network', retry: true }
].map(item => ({ ...item, id: `attempt-${item.status}` }));
const expectedQueued = deliveryCases.filter(item => item.retry).map(item => item.id);

test('Первая отправка сохраняет в очереди только события для повторной доставки', async () => {
  const { connect, responses, start, queuedIds } = createHarness();
  start();
  for (const { id, status } of deliveryCases) {
    responses.set(id, status);
    connect.trackCheck({ id }, { passed: false });
  }
  await settleFetch();
  assert.deepEqual(queuedIds().sort(), [...expectedQueued].sort());
});

test('Досыл удаляет из очереди принятые и окончательно отклонённые события', async () => {
  const backlog = deliveryCases.map(({ id }) => ({
    url: endpoint + '/event',
    data: { kind: 'attempt', itemId: id },
    ts: 1
  }));
  const { connect, requests, responses, start, queuedIds, flushAfterSuccess } = createHarness(backlog);
  for (const { id, status } of deliveryCases) responses.set(id, status);
  start();
  await settleFetch();
  assert.deepEqual(queuedIds(), expectedQueued);

  responses.clear();
  await connect.trackStageComplete('core');
  await flushAfterSuccess();
  assert.deepEqual(queuedIds(), []);
  const deliveredIds = requests.map(request => request.body).filter(body => body.kind === 'attempt').map(body => body.itemId);
  assert.deepEqual(deliveredIds, [...deliveryCases.map(({ id }) => id), ...expectedQueued]);
});
