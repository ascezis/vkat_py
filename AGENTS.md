# Правила для агентов вкат.py

## Редакторы Python

Каждое новое поле для ввода Python-кода, включая задания пет-проектов и песочницы, должно использовать существующие `app/highlighter.js` (`PythonHighlighter`) и `app/autocomplete.js` (`CodeIntelliSense`). Подключайте слой подсветки, окно автодополнения и номера строк по образцу редакторов курса. При программной смене кода обновляйте подсветку и номера строк; при вводе и прокрутке сохраняйте синхронизацию слоёв. Проверяйте работу автодополнения, Tab и запуска с клавиатуры, а также вид на узком экране. Не оставляйте новый редактор обычным `textarea` без этих возможностей.

Проект работает без сборки и внешних зависимостей. Перед коммитом запускайте `node dev/run_js_validation.js` и профильные тесты затронутого модуля.

## Профильные тесты

| Область | Проверки |
|---|---|
| Чекер, воркер, Python-бутстрап | `node dev/test_checker_core.js`, `node dev/test_worker_queue.js`, `node dev/test_friendly_errors.js`, `python -X utf8 dev/test_match_output.py`, `python -X utf8 dev/test_raises.py`, `python -X utf8 dev/test_blocked_imports.py` |
| Предсказание вывода | `node dev/test_predict_output.js` |
| Редактор и доступность | `node dev/test_editor_indent.js`, `node dev/test_input_labels.js`, `node dev/test_h4_accessibility.js` |
| Диалоги уведомления и подтверждения | `node dev/test_no_native_dialogs.js` |
| Профили, финал этапа и телеметрия | `node dev/test_old_profile.js`, `node dev/test_stage_finish.js`, `node dev/test_connect_outbox.js` |
| Шпаргалка | `node dev/test_cheatsheet.js` |

Полный набор гейтов и браузерная самопроверка описаны в [руководстве по разработке](docs/CONTRIBUTING.md#локальные-проверки).
