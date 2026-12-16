/**
 * Выгрузка заданий курса из того же манифеста, который читает index.html.
 * По умолчанию выгружает задачи по коду. --include-predict добавляет прогнозы.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');
const context = vm.createContext({ window: {} });

function load(file) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}

load('content/manifest.js');
context.window.VKAT_MANIFEST.content.forEach(load);

const includePredict = process.argv.includes('--include-predict');
const tasks = context.window.COURSE_TOPICS
  .flatMap(topic => topic.items ?? topic.tasks ?? [])
  .filter(task => (task.type ?? 'code') === 'code' || (includePredict && task.type === 'predict'));

process.stdout.write(JSON.stringify(tasks));
