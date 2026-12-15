/**
 * Тесты финала этапа (nextTask / showFinishScreenForStage) и модалки переполнения квоты.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

function makeStubEl(id) {
  const listeners = new Map();
  return {
    id,
    style: { display: 'none' },
    className: '',
    textContent: '',
    innerHTML: '',
    value: '',
    dataset: {},
    disabled: false,
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    },
    children: [],
    childNodes: [],
    setAttribute() {},
    getAttribute() { return null; },
    removeAttribute() {},
    appendChild(n) { this.children.push(n); return n; },
    append() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    matches() { return false; },
    closest() { return null; },
    focus() {},
    getBoundingClientRect() { return { width: 800, height: 600, top: 0, left: 0, right: 800, bottom: 600 }; },
    getContext() { return { clearRect() {}, fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {}, arc() {}, fillText() {}, scale() {}, save() {}, restore() {} }; },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    _emit(type, ev) {
      (listeners.get(type) || []).forEach(fn => fn(ev || { target: this }));
    }
  };
}

const elements = new Map();
function getStub(id) {
  if (!elements.has(id)) elements.set(id, makeStubEl(id));
  return elements.get(id);
}

const eventBus = new Map();
const localStore = new Map();
const sessionStore = new Map();

const context = {
  console,
  TextEncoder,
  Uint8Array,
  setTimeout,
  clearTimeout,
  setInterval,
  clearInterval,
  requestAnimationFrame: () => 0,
  localStorage: {
    getItem: k => localStore.has(k) ? localStore.get(k) : null,
    setItem: (k, v) => localStore.set(k, String(v)),
    removeItem: k => localStore.delete(k),
    clear: () => localStore.clear()
  },
  sessionStorage: {
    getItem: k => sessionStore.has(k) ? sessionStore.get(k) : null,
    setItem: (k, v) => sessionStore.set(k, String(v)),
    removeItem: k => sessionStore.delete(k),
    clear: () => sessionStore.clear()
  },
  CustomEvent: class CustomEvent {
    constructor(type, init) { this.type = type; this.detail = init && init.detail; }
  },
  Event: class Event { constructor(type) { this.type = type; } },
  addEventListener: (type, fn) => {
    if (!eventBus.has(type)) eventBus.set(type, []);
    eventBus.get(type).push(fn);
  },
  removeEventListener: (type, fn) => {
    if (eventBus.has(type)) eventBus.set(type, eventBus.get(type).filter(f => f !== fn));
  },
  dispatchEvent: (ev) => {
    (eventBus.get(ev.type) || []).slice().forEach(fn => fn(ev));
    return true;
  },
  location: { search: '', pathname: '/' }
};
context.window = context;
context.globalThis = context;
context.document = {
  readyState: 'complete',
  currentScript: null,
  body: makeStubEl('body'),
  fonts: null,
  getElementById: id => getStub(id),
  querySelector: () => null,
  querySelectorAll: () => [],
  createElement: () => makeStubEl('created'),
  addEventListener: (type, fn) => context.addEventListener(type, fn),
  removeEventListener: (type, fn) => context.removeEventListener(type, fn)
};

function load(relPath) {
  const code = fs.readFileSync(path.join(__dirname, '..', relPath), 'utf8');
  vm.runInNewContext(code, context, { filename: relPath });
}

load('app/kernel.js');
load('content/manifest.js');
context.window.VKAT_MANIFEST.content.forEach(load);
context.window.VKAT_MANIFEST.app.forEach(load);

const app = context.window.VkatApp;
const state = app.state;

context.window.VkatLife = { init: () => {}, enter: () => {}, leave: () => {} };
context.window.VkatPet = { init: () => {}, enter: () => {}, leave: () => {} };
context.window.VkatSandbox = { init: () => {}, enter: () => {}, leave: () => {} };
context.window.VkatTyping = { init: () => {}, enter: () => {}, leave: () => {} };
context.window.VkatSolutionBank = { init: () => {}, open: () => {} };
context.window.VkatGridWarp = { init: () => null };

// Запускаем startApp через DOMContentLoaded (инициализируются DOM-ссылки, курс и слушатель квоты)
context.dispatchEvent(new context.Event('DOMContentLoaded'));

// Заглушки рендера и телеметрии для изолированной проверки навигации
const stageCompleteCalls = [];

context.window.VkatRenderers.renderTheoryView = () => {};
context.window.VkatRenderers.renderPredictView = () => {};
context.window.VkatRenderers.renderQuizView = () => {};
context.window.VkatRenderers.renderCodeView = () => {};
context.window.VkatRenderers.renderVisual = () => {};
context.window.VkatRenderers.fitVisual = () => {};
context.window.VkatRenderers.renderStepDots = () => {};
context.window.VkatRenderers.renderStages = () => {};
context.window.VkatRenderers.renderCourseTree = () => {};
context.window.VkatConnect = {
  refreshLocation: () => {},
  trackScreen: () => {},
  trackStageComplete: (stageId) => { stageCompleteCalls.push(stageId); },
  trackItemComplete: () => {},
  sessionEnd: () => {}
};

// Находим последнюю тему и последний шаг этапа start
const startTopicIndices = state.topics
  .map((t, i) => ({ t, i }))
  .filter(x => x.t.stageId === 'start');
const firstStartIdx = startTopicIndices[0].i;
const lastStartIdx = startTopicIndices[startTopicIndices.length - 1].i;
const lastStartTopic = state.topics[lastStartIdx];

let passed = 0;
function test(name, fn) {
  fn();
  console.log(`  ✓ ${name}`);
  passed++;
}

test('nextTask на последнем шаге при 0 решённых переводит на первый незакрытый шаг, финал не открывается', () => {
  state.completedTasks.clear();
  state.currentTopicIndex = lastStartIdx;
  state.currentTaskIndex = lastStartTopic.items.length - 1;
  getStub('screen-finish').classList._set.delete('active');

  app.nextTask();

  assert.strictEqual(getStub('screen-finish').classList.contains('active'), false, 'screen-finish не должен стать active');
  assert.strictEqual(stageCompleteCalls.length, 0, 'trackStageComplete не должен вызываться');
  assert.strictEqual(state.currentTopicIndex, firstStartIdx);
  assert.strictEqual(state.currentTaskIndex, 0);
});

test('nextTask переходит на финал, когда закрыты все обязательные шаги (необязательные могут быть открыты)', () => {
  state.completedTasks.clear();
  startTopicIndices.forEach(({ t }) => {
    t.items.forEach((it) => {
      if (!it.optional && it.tier !== 'star') {
        state.completedTasks.add(it.id);
      }
    });
  });
  state.currentTopicIndex = lastStartIdx;
  state.currentTaskIndex = lastStartTopic.items.length - 1;
  getStub('screen-finish').classList._set.delete('active');

  app.nextTask();

  assert.strictEqual(getStub('screen-finish').classList.contains('active'), true, 'screen-finish должен открыться');
  assert.deepStrictEqual(stageCompleteCalls, ['start'], 'trackStageComplete должен вызваться 1 раз');
});

test('повторный показ финала этапа в той же сессии не отправляет trackStageComplete повторно', () => {
  state.currentTopicIndex = lastStartIdx;
  state.currentTaskIndex = lastStartTopic.items.length - 1;
  app.nextTask();
  assert.deepStrictEqual(stageCompleteCalls, ['start'], 'повторная отправка не должна происходить');
});

test('событие vkat-storage-quota открывает модалку предупреждения #modal-storage-quota', () => {
  const modal = getStub('modal-storage-quota');
  modal.style.display = 'none';
  context.dispatchEvent(new context.CustomEvent('vkat-storage-quota', {
    detail: { key: 'test', message: 'quota' }
  }));
  assert.strictEqual(modal.style.display, 'flex');
});

console.log(`\nИТОГ test_stage_finish: ${passed} пройдено, 0 ошибок.`);
