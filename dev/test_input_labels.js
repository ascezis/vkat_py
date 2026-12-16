/**
 * Статическая проверка доступности полей ввода в index.html:
 * у каждого <input>, <textarea>, <select> есть непустой aria-label,
 * aria-labelledby или связанный <label for="..."> (либо обёртка <label>...</label>).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

// Собираем все <label for="...">
const labelForIds = new Set();
const labelForRe = /<label\b[^>]*\bfor\s*=\s*["']([^"']+)["'][^>]*>/gi;
let lm;
while ((lm = labelForRe.exec(html)) !== null) {
  labelForIds.add(lm[1]);
}

// Собираем интервалы <label>...</label>, чтобы учесть вложенные поля
const labelRanges = [];
const labelBlockRe = /<label\b[^>]*>[\s\S]*?<\/label>/gi;
let lb;
while ((lb = labelBlockRe.exec(html)) !== null) {
  labelRanges.push([lb.index, lb.index + lb[0].length]);
}

const fieldRe = /<(input|textarea|select)\b([^>]*)>/gi;
let total = 0;
const missing = [];
let fm;

while ((fm = fieldRe.exec(html)) !== null) {
  total++;
  const tag = fm[1].toLowerCase();
  const attrs = fm[2] || '';
  const idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
  const id = idMatch ? idMatch[1] : `(без id #${total})`;

  const hasAriaLabel = /\baria-label\s*=\s*["'][^"']+["']/i.test(attrs);
  const hasAriaLabelledBy = /\baria-labelledby\s*=\s*["'][^"']+["']/i.test(attrs);
  const hasForLabel = idMatch && labelForIds.has(idMatch[1]);
  const isWrappedInLabel = labelRanges.some(([s, e]) => fm.index >= s && fm.index < e);

  if (!hasAriaLabel && !hasAriaLabelledBy && !hasForLabel && !isWrappedInLabel) {
    missing.push(`<${tag} id="${id}">`);
  }
}

console.log(`Всего полей ввода в index.html: ${total}`);
console.log(`Полей без подписи: ${missing.length}${missing.length ? ' -> ' + missing.join(', ') : ''}`);

if (total === 0 || missing.length > 0) {
  process.exit(1);
}
console.log('✓ У каждого поля ввода в index.html есть подпись для скринридера.');
