/**
 * Тест обратной совместимости старого профиля.
 * Проверяет:
 * 1. Сохранение завершения базы (100% / isCompleted === true)
 * 2. Сохранение текущего шага и позиции
 * 3. Сохранение пройденных ID
 * 4. Сохранение черновиков
 * 5. Наличие обеих тем Практикума в каталоге
 */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const sessionStorageStore = new Map();
const localStorageStore = new Map();

const context = {
  console: console,
  TextEncoder: TextEncoder,
  Uint8Array: Uint8Array,
  setTimeout: setTimeout,
  clearTimeout: clearTimeout,
  setInterval: setInterval,
  clearInterval: clearInterval,
  localStorage: {
    getItem: (k) => localStorageStore.get(k) || null,
    setItem: (k, v) => localStorageStore.set(k, String(v)),
    removeItem: (k) => localStorageStore.delete(k),
    clear: () => localStorageStore.clear()
  },
  sessionStorage: {
    getItem: (k) => sessionStorageStore.get(k) || null,
    setItem: (k, v) => sessionStorageStore.set(k, String(v)),
    removeItem: (k) => sessionStorageStore.delete(k),
    clear: () => sessionStorageStore.clear()
  },
  crypto: globalThis.crypto,
  CustomEvent: globalThis.CustomEvent,
  addEventListener: () => {}
};
context.window = context;
context.globalThis = context;
context.document = {
  getElementById: () => null,
  addEventListener: () => {}
};

function load(rel) {
  const code = fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');
  vm.runInNewContext(code, context, { filename: rel });
}

load('content/manifest.js');
context.window.VKAT_MANIFEST.content.forEach(load);
load('app/kernel.js');
load('app/storage.js');
load('app/app.js');

// Симулируем старый профиль ученика, который прошёл базу (start) ДО появления var_5 и l2_io_input
const startTopics = context.window.COURSE_STAGES.find(s => s.id === 'start').topics;
const allStartTopics = context.window.COURSE_TOPICS.filter(t => startTopics.includes(t.id));

// Снимок прогресса до появления необязательного задания var_5.
const oldCompletedIds = [
  'var_1', 'var_2', 'var_3', 'var_4',
  'cond_1', 'cond_2', 'cond_3', 'cond_4',
  'loop_1', 'loop_2', 'loop_3', 'loop_4', 'loop_5',
  'fn_1', 'fn_2', 'fn_3', 'fn_4', 'fn_5',
  'ld_1', 'ld_2', 'ld_3', 'ld_4',
  'str_1', 'str_2', 'str_3', 'str_4'
];

const oldProfileData = {
  schema: 2,
  completed: oldCompletedIds,
  drafts: {
    'var_1': 'print("вкат в python")',
    'var_4': 'price_str = "120"\nprice = int(price_str) + 30\nprint(price)',
    'cond_1': '# мой черновик условий'
  },
  position: {
    topicId: 'strings',
    itemId: 'str_4'
  },
  updated: 1700000000000
};

// Записываем старый профиль в хранилище
const profileId = 'prof_old_student';
context.localStorage.setItem('vkat_profiles', JSON.stringify([
  { id: profileId, name: 'Старый Ученик', created: 1690000000000, lastActive: 1700000000000 }
]));
context.localStorage.setItem('vkat_p:' + profileId, JSON.stringify(oldProfileData));
context.sessionStorage.setItem('vkat_active_profile', profileId);

// Проверяем загрузку через VkatStorage
async function run() {
  const app = context.window.VkatApp;
  app.state.topics = allStartTopics.map(topic => ({
    ...topic,
    stageId: 'start',
    items: topic.items ?? topic.tasks
  }));
  await app.loadStorage();

  console.log('=== Проверка обратной совместимости старого профиля ===');

  // 1. Пройденные ID сохранены
  const idsOk = oldCompletedIds.every(id => app.state.completedTasks.has(id));
  console.log(idsOk ? '  ✓ Все старые пройденные ID сохранены' : '  × ОШИБКА: часть ID потеряна');

  // 2. Черновики сохранены
  const draftsOk = Object.entries(oldProfileData.drafts).every(([id, code]) => app.state.codeDrafts[id] === code);
  console.log(draftsOk ? '  ✓ Все черновики задач сохранены без изменений' : '  × ОШИБКА: черновики повреждены');

  // 3. Текущий шаг сохранён
  const posOk = app.state.topics[app.state.currentTopicIndex]?.id === oldProfileData.position.topicId &&
    app.getCurrentTask()?.id === oldProfileData.position.itemId;
  console.log(posOk ? '  ✓ Текущая позиция и шаг профиля сохранены' : '  × ОШИБКА: позиция сброшена');

  // 4. Проверка вычисления прогресса этапа start
  const { completed: completedRequired, total: totalRequired, percent } = app.getStageProgress('start');
  const isBaseCompleted = totalRequired > 0 && completedRequired === totalRequired;

  console.log(`  Прогресс базы (start): ${completedRequired} из ${totalRequired} (${percent}%)`);
  console.log(isBaseCompleted ? '  ✓ Базовый этап остаётся 100% ЗАВЕРШЁННЫМ (isCompleted === true)' : '  × ОШИБКА: база потеряла статус завершённой');

  // 5. Обе темы Практикума остаются в каталоге
  const practiceTopics = context.window.COURSE_STAGES.find(s => s.id === 'practice').topics;
  console.log(`  Темы практикума: ${practiceTopics.join(', ')}`);
  const hasPracticeTopics = ['l2_algorithms', 'l2_io_input'].every(id =>
    practiceTopics.includes(id) && context.window.COURSE_TOPICS.some(topic => topic.id === id));
  console.log(hasPracticeTopics ? '  ✓ Обе темы Практикума есть в каталоге' : '  × ОШИБКА: потеряна тема Практикума');

  if (idsOk && draftsOk && posOk && isBaseCompleted && hasPracticeTopics) {
    console.log('\nУСПЕХ: Все 5 критериев обратной совместимости старого профиля соблюдены!');
  } else {
    console.error('\nОШИБКА обратной совместимости!');
    process.exit(1);
  }
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
