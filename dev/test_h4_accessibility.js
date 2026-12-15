/**
 * Проверки доступности H4:
 * 1) первый интерактивный элемент в <body> — ссылка skip-link (#skip-link);
 * 2) у каждого экрана (.screen) в index.html есть <h1>, уровни заголовков не перескакивают;
 * 3) читаемый текст (группа (а) в app/styles.css) имеет font-size >= 12px.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const assert = require('assert');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'app', 'styles.css'), 'utf8');

let passed = 0;
function test(name, fn) {
  fn();
  console.log(`  ✓ ${name}`);
  passed++;
}

test('Первая ссылка в <body> — #skip-link', () => {
  const bodyMatch = html.match(/<body>([\s\S]*?)<\/body>/i);
  assert.ok(bodyMatch, 'body найден');
  const firstTag = bodyMatch[1].trim().match(/^<([a-z0-9]+)\b([^>]*)>/i);
  assert.ok(firstTag && firstTag[1].toLowerCase() === 'a', 'первый элемент в body — <a>');
  assert.ok(/\bid=["']skip-link["']/i.test(firstTag[2]), 'ссылка имеет id="skip-link"');
});

test('Каждый из 10 экранов имеет хотя бы один <h1> и без перескоков уровней', () => {
  const lines = html.split('\n');
  const screens = [];
  let cur = null;
  for (let i = 0; i < lines.length; i++) {
    const sm = lines[i].match(/<div\s+id="(screen-[^"]+)"\s+class="screen"/);
    if (sm) {
      cur = { id: sm[1], headings: [] };
      screens.push(cur);
    }
    const hm = lines[i].match(/<h([1-6])\b/gi);
    if (hm && cur) {
      for (const tag of hm) cur.headings.push(Number(tag.slice(2)));
    }
  }
  assert.strictEqual(screens.length, 10, 'ожидалось 10 экранов');
  for (const s of screens) {
    assert.ok(s.headings.includes(1), `экран ${s.id} должен содержать h1`);
    let maxLevel = 1;
    for (const lvl of s.headings) {
      assert.ok(lvl <= maxLevel + 1, `перескок заголовка на экране ${s.id}: ${s.headings.join(',')}`);
      if (lvl > maxLevel) maxLevel = lvl;
    }
  }
});

test('Читаемые текстовые классы группы (а) в app/styles.css не мельче 12px', () => {
  const groupASelectors = [
    '.autocomplete-desc', '.stdin-panel-hint', '.projects-note',
    '.stage-card-note', '.form-hint', '.start-note',
    '.intro-demo-hint', '.life-hint-meta', '.visual-cap'
  ];
  const cssLines = css.split('\n');
  let braceDepth = 0;
  let curSel = '';
  let block = [];
  for (let i = 0; i < cssLines.length; i++) {
    const stripped = cssLines[i].replace(/\/\*.*?\*\//g, '').trim();
    if (stripped.includes('{')) {
      const before = stripped.split('{')[0].trim();
      if (braceDepth === 0) { curSel = before; block = []; }
      else if (before) curSel += ' ' + before;
      braceDepth += (stripped.match(/\{/g) || []).length;
    }
    if (braceDepth > 0) block.push(cssLines[i]);
    if (stripped.includes('}')) {
      braceDepth -= (stripped.match(/\}/g) || []).length;
      if (braceDepth <= 0) {
        braceDepth = 0;
        if (groupASelectors.some(g => curSel.includes(g))) {
          for (const bl of block) {
            const fm = bl.match(/font-size:\s*(\d+(?:\.\d+)?)px/i);
            if (fm) {
              assert.ok(parseFloat(fm[1]) >= 12, `${curSel} имеет font-size ${fm[1]}px < 12px`);
            }
          }
        }
        curSel = '';
        block = [];
      }
    }
  }
});

console.log(`\nИТОГ test_h4_accessibility: ${passed} пройдено, 0 ошибок.`);
