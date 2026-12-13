"""
Сравнение вывода с эталоном: что засчитывается, а что нет.

Проверяет _match_output из боевого Python-бутстрапа (index.html,
script#vkat-checker-python) на таблице случаев — отдельно для обычного режима
и для strict=True (флаг задания strictOutput).

Запуск: python -X utf8 dev/test_match_output.py
Код возврата: 0 — всё прошло, 1 — есть расхождения.
"""

import ast
import json
import os
import re
import sys

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

with open(os.path.join(ROOT, 'index.html'), encoding='utf-8') as f:
    html = f.read()
m = re.search(r'<script type="text/x-python" id="vkat-checker-python">(.*?)</script>', html, re.S)
if not m:
    print('Python-бутстрап чекера не найден в index.html')
    sys.exit(1)

BOOTSTRAP_SRC = m.group(1)
ast.parse(BOOTSTRAP_SRC)
_ns = {'__name__': '_vkat_match_test'}
exec(compile(BOOTSTRAP_SRC, '<checker-bootstrap>', 'exec'), _ns)
_match_output = _ns['_match_output']
_run_task_tests = _ns['_run_task_tests']

# ── Таблица случаев ─────────────────────────────────────────────────────────
# (вывод, эталон, обычный режим, strict, что проверяем)
CASES = [
    # Точное совпадение и нормализация концов строк — в обоих режимах
    ("Привет", "Привет", True, True, "точное совпадение"),
    ("Привет\n", "Привет", True, True, "завершающий перевод строки"),
    ("  Привет  ", "Привет", True, True, "пробелы по краям вывода"),
    ("a \nb", "a\nb", True, True, "пробелы в конце строк"),
    ("\n\n1\n2\n\n", "1\n2", True, True, "пустые строки по краям"),
    ("Сумма: 3.140", "Сумма: 3.14", True, True, "форматирование дробного в тексте"),
    ("3.14", "3.1400", True, True, "форматирование дробного"),

    # Целые равны только точно — в обоих режимах
    ("31", "30", False, False, "целое с ошибкой"),
    ("151", "150", False, False, "целое с ошибкой 1 %"),
    ("1024", "1014", False, False, "целое с ошибкой около 1 %"),
    ("900", "909", False, False, "целое с ошибкой около 1 %"),
    ("Итог: 151", "Итог: 150", False, False, "целое внутри строки"),
    ("3.5", "3.4", False, False, "дробные различаются"),

    # True и False — не числа
    ("True", "1", False, False, "True не равно 1"),
    ("1", "True", False, False, "1 не равно True"),
    ("False", "0", False, False, "False не равно 0"),

    # Совсем другой вывод
    ("42", "55", False, False, "другое значение"),
    ("15\n6\n21", "21", False, False, "лишние строки"),

    # Обучательные смягчения — только в обычном режиме
    ("Привет  мир", "Привет мир", True, False, "двойные пробелы"),
    ("привет", "Привет", True, False, "регистр"),
    ("Привет!", "Привет", True, False, "знак в конце строки"),
    ("звездочки", "звёздочки", True, False, "ё и е"),
    ("Ответ: 55", "55", True, False, "префикс «Ответ:»"),
    ("4.0", "4", True, False, "дробное равно целому"),
    ("150.0", "150", True, False, "сумма дробная"),
    ("3.3333333333333335", "3.33", True, False, "округление дробного"),
    ('{"b": 2, "a": 1}', '{"a": 1, "b": 2}', True, False, "порядок ключей словаря"),
    ("{2, 1}", "{1, 2}", True, False, "порядок элементов множества"),
    ('["apple", "banana"]', "['apple', 'banana']", True, False, "вид кавычек в списке"),
    ("[['.', '.', '.'], ['.', 'x', '.'], ['.', '.', '.']]",
     "[['.', '.', '.'], ['.', 'X', '.'], ['.', '.', '.']]", True, False, "регистр внутри списка"),
]

# ── Прогон ──────────────────────────────────────────────────────────────────
passed = 0
failed = 0

for actual, expected, want_plain, want_strict, what in CASES:
    for strict, want in ((False, want_plain), (True, want_strict)):
        mode = 'strict' if strict else 'обычный'
        try:
            got, _tip = _match_output(actual, expected, strict)
        except Exception as e:  # noqa
            got = 'исключение: %s' % e
        if got is want:
            passed += 1
        else:
            failed += 1
            print("  × [%s] %s: %r vs %r — получено %s, ожидалось %s" % (mode, what, actual, expected, got, want))

# Совет показывается ученику только когда смягчение сработало в обычном режиме
for actual, expected, what in (
    ("Привет.", "Привет", "совет про точку"),
    ("привет", "Привет", "совет про регистр"),
    ("Ответ: 55", "55", "совет про префикс"),
):
    ok, tip = _match_output(actual, expected, False)
    if ok and tip:
        passed += 1
    else:
        failed += 1
        print("  × [обычный] %s: зачтено=%s, совет=%r" % (what, ok, tip))

# Тесты задания (tests[].stdout) слушаются флаг strict
code_float = 'a = float(input())\nb = float(input())\nprint(a + b)\n'
code_int = 'a = int(input())\nb = int(input())\nprint(a + b)\n'
tests = json.dumps([{"stdin": "15\n27", "stdout": "42"}])
for code, strict, want, what in (
    (code_int, True, True, "int(): целая сумма проходит в strict"),
    (code_float, True, False, "float(): дробная сумма отклонена в strict"),
    (code_float, False, True, "float(): в обычном режиме вид числа не важен"),
):
    res = json.loads(_run_task_tests(tests, user_code=code, strict=strict))
    if res.get("passed") is want:
        passed += 1
    else:
        failed += 1
        print("  × [тесты задания] %s: получено %s" % (what, res))

print("ИТОГ: %d пройдено, %d ошибок." % (passed, failed))
sys.exit(1 if failed else 0)
