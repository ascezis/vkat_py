# D3. Подписи у полей ввода

> **Волна 2 · дорожка D (оболочка и UX)** · пункт FINALIZE: P1-17 · ориентир: 0,5 ч · ветка `agent/D3` · порт: 8814 · старт после слияния волны 1
>
> Сначала прочитай [`README.md`](README.md) и `docs/design-system.md`. Строки — на момент v3.11.0 плюс ветка аудита.

## Что не так

В `index.html` 19 полей ввода (`<input>`, `<textarea>`, `<select>`); у 11 нет ни `<label>`, ни `aria-label` — скринридер
их не озвучивает. Placeholder подписью не считается. Хороший образец в том же файле — `pet-dictionary-code`
с `aria-label`. Полей, создаваемых из JavaScript, нет (проверено поиском).

Где искать в `index.html`: строки 79 `input-import-file`, 93 `input-profile-name`, 102 `input-profile-pin`,
108 `check-migrate-legacy`, 145 `input-modal-pin`, 314 `code-editor`, 340 `stdin-editor`, 388 `predict-input`,
505 `sandbox-code-editor`, 515 `sandbox-stdin-editor`, 636, 990 `life-speed-slider`, 1038 `life-code-editor`,
1180 `pet-code-editor`, 1193 `pet-stdin-input`, 1218 `pet-dictionary-code`.

## Что сделать

1. Инвентаризация: статически по `index.html` и вживую на каждом экране —
   `document.querySelectorAll('input, textarea, select')`. Список полей без подписей — в отчёт.
2. Каждому полю без подписи — `aria-label` по-русски: коротко и теми же словами, что видит зрячий ученик (из
   placeholder или заголовка блока). Если рядом уже есть текстовая подпись — связать через `<label for>`.
3. Визуально ничего не меняется. Если нужна скрытая подпись — по дизайн-системе.
4. Проверка `dev/test_input_labels.js`: статический разбор `index.html` — у каждого поля ввода есть `aria-label`,
   `aria-labelledby` или связанный `<label for>`.

## Файлы

Можно: `index.html` — только атрибуты подписей у полей; новый `dev/test_input_labels.js`.
Нельзя: `index.html` вне атрибутов полей — в этой же волне блок бутстрапа правит H3; `app/*.js`.

## Проверка

- `node dev/test_input_labels.js`, пять гейтов из README.
- Вживую: на каждом экране в консоли
  `[...document.querySelectorAll('input, textarea, select')].filter(el => !el.labels?.length && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby'))`
  возвращает пустой массив.
- Экраны выглядят как раньше, в том числе на 360 px.

## Готово, когда

- [ ] У всех полей ввода есть подпись для скринридера.
- [ ] Визуальных изменений нет.
- [ ] Тест зелёный, пять гейтов зелёные.

## Отчёт

По шаблону из README. Отдельно: таблица «поле → подпись».
