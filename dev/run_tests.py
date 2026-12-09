"""
Автономная проверка логики чекера, структуры курса, эталонов и неправильных решений.
Запуск: python dev/run_tests.py
"""

import sys
import io
import ast
import json
import re
import traceback
import math

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')


"""
Автономная проверка логики чекера, структуры курса, эталонов и неправильных решений.
Запуск: python dev/run_tests.py

С Sprint 3 харнесс исполняет ТОТ ЖЕ Python-бутстрап, что и браузер: источник
извлекается из index.html (script#vkat-checker-python) — единого для in-thread
fallback, воркера и этого харнесса (устранение тройного дублирования).
"""

import sys
import io
import os
import ast
import json

if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ── Единый боевой бутстрап чекера из index.html ─────────────────────────────
def load_checker_bootstrap():
    with open(os.path.join(ROOT, 'index.html'), encoding='utf-8') as f:
        html = f.read()
    m = re.search(
        r'<script type="text/x-python" id="vkat-checker-python">(.*?)</script>',
        html, re.S
    )
    if not m:
        raise RuntimeError(
            'Python-бутстрап чекера не найден в index.html (script#vkat-checker-python)'
        )
    return m.group(1)

import re  # noqa: E402  (нужен для регэкспа выше)

BOOTSTRAP_SRC = load_checker_bootstrap()
ast.parse(BOOTSTRAP_SRC)  # боевой Python обязан быть синтаксически корректным

_checker_ns = {'__name__': '_vkat_bootstrap'}
exec(compile(BOOTSTRAP_SRC, '<checker-bootstrap>', 'exec'), _checker_ns)
_checker_mod = _checker_ns['_checker_mod']
analyze_ast = _checker_ns['analyze_ast']
_match_output = _checker_ns['_match_output']
_exec_user_code = _checker_ns['_exec_user_code']
_run_task_tests = _checker_ns['_run_task_tests']

def check_solution(user_code, task, stdin=None):
    """Тот же трёхслойный путь, что и в браузере, поверх боевого бутстрапа."""
    reqs = task.get("astRequirements", {})
    ast_res = json.loads(analyze_ast(user_code, json.dumps(reqs)))
    if ast_res.get("syntax_error"):
        return {"passed": False, "title": "SyntaxError", "sub": ast_res["syntax_error"]}
    if ast_res.get("errors"):
        return {"passed": False, "title": "ASTError", "sub": ast_res["errors"][0]}

    # Ввод для первичного запуска
    first_test_stdin = None
    if task.get("tests") and isinstance(task["tests"], list) and len(task["tests"]) > 0:
        first_test_stdin = task["tests"][0].get("stdin")
    actual_stdin = stdin if stdin is not None else task.get("stdin", first_test_stdin)

    # Слой 1: исполнение с loop-guard и _SAFE_BUILTINS, namespace сохраняется
    _exec_user_code(user_code, save_user_ns=True, stdin=actual_stdin)
    runtime_err = _checker_mod._runtime_err
    out = _checker_mod._captured_output
    if runtime_err:
        return {"passed": False, "title": "RuntimeError", "sub": runtime_err}

    if "expectedOutput" in task:
        matched, _tip = _match_output(out, task["expectedOutput"])
        if not matched and task.get("lenientOutput") and out.strip():
            # Мягкий режим: любой непустой вывод зачитывается (зеркало checker).
            matched = True
        if not matched:
            norm_out = "\n".join([l.rstrip() for l in out.replace("\r\n", "\n").split("\n")]).strip()
            norm_exp = "\n".join([l.rstrip() for l in task["expectedOutput"].replace("\r\n", "\n").split("\n")]).strip()
            return {"passed": False, "title": "OutputMismatch", "sub": f"Expected: {norm_exp}, got: {norm_out}"}

    if task.get("tests"):
        test_res = json.loads(_run_task_tests(json.dumps(task["tests"]), user_code=user_code))
        if not test_res.get("passed"):
            return {"passed": False, "title": "TestFailed", "sub": str(test_res)}

    if task.get("testCode"):
        raw_ns = getattr(_checker_mod, '_user_ns', {})
        trusted = {k: v for k, v in raw_ns.items() if not k.startswith('_')}
        trusted['__builtins__'] = __import__('builtins')
        trusted['_user_ns'] = dict(trusted)
        trusted['sys'] = sys
        trusted['io'] = io
        try:
            exec(compile(task["testCode"], '<testcode>', 'exec'), trusted)
        except Exception as te:
            return {"passed": False, "title": "TestFailed", "sub": str(te)}

    return {"passed": True}

# Тестирование заданий из пилотной темы
print("=== Запуск тестов Python ===")

# Загружаем тему через чтение JS и извлечение данных или ручное определение
# Проверим эталоны и неправильные решения из Appendix A
tasks_data = {
    "l1_fn_c1": {
        "astRequirements": {"require_def": True, "require_return": True},
        "tests": [
            {"call": "double(7)", "returns": 14},
            {"call": "double(0)", "returns": 0},
            {"call": "double(-2)", "returns": -4},
            {"call": "double(2.5)", "returns": 5.0, "hidden": True}
        ],
        "ref": "def double(x):\n    return x * 2\n\nprint(double(7))\nprint(double(double(3)))",
        "wrong": [
            ("print вместо return", "def double(x):\n    print(x * 2)\n\ndouble(7)"),
            ("умножает на 3", "def double(x):\n    return x * 3\n\nprint(double(7))")
        ]
    },
    "l1_fn_f1": {
        "astRequirements": {"require_def": True, "require_return": True},
        "expectedOutput": "21",
        "tests": [
            {"call": "triple(5)", "returns": 15},
            {"call": "triple(0)", "returns": 0},
            {"call": "triple(-1)", "returns": -3, "hidden": True}
        ],
        "ref": "def triple(x):\n    return x * 3\n\nprint(triple(5) + triple(2))",
        "wrong": [
            ("код не изменён", "def triple(x):\n    print(x * 3)\n\nprint(triple(5) + triple(2))"),
            ("и print, и return", "def triple(x):\n    print(x * 3)\n    return x * 3\n\nprint(triple(5) + triple(2))")
        ]
    },
    "l1_fn_c2": {
        "astRequirements": {"require_def": True},
        "tests": [
            {"call": "draw_line(5)", "stdout": "*****"},
            {"call": "draw_line(1)", "stdout": "*"},
            {"call": "draw_line(12)", "stdout": "************", "hidden": True},
            {"call": "draw_line(0)", "stdout": "", "hidden": True}
        ],
        "ref": "def draw_line(n):\n    print('*' * n)\n\ndraw_line(5)\ndraw_line(12)",
        "wrong": [
            ("return вместо print", "def draw_line(n):\n    return '*' * n\n\ndraw_line(5)"),
            ("всегда пять звёздочек", "def draw_line(n):\n    print('*' * 5)\n\ndraw_line(5)")
        ]
    },
    "l1_fn_c3": {
        "astRequirements": {"require_def": True, "require_return": True},
        "tests": [
            {"call": "is_even(4)", "returns": True},
            {"call": "is_even(7)", "returns": False},
            {"call": "is_even(0)", "returns": True},
            {"call": "is_even(-3)", "returns": False, "hidden": True}
        ],
        "ref": "def is_even(n):\n    return n % 2 == 0\n\nprint(is_even(4))\nprint(is_even(7))\nprint(is_even(0))",
        "wrong": [
            ("возвращает остаток, а не bool", "def is_even(n):\n    return n % 2"),
            ("print вместо return", "def is_even(n):\n    print(n % 2 == 0)"),
            ("перепутано условие", "def is_even(n):\n    return n % 2 == 1")
        ]
    },
    "l1_fn_c4": {
        "astRequirements": {"require_def": True, "require_return": True, "require_if": True, "forbid_calls": ["max", "min", "sorted"]},
        "tests": [
            {"call": "max_of_two(3, 5)", "returns": 5},
            {"call": "max_of_two(9, 2)", "returns": 9},
            {"call": "max_of_two(4, 4)", "returns": 4},
            {"call": "max_of_two(-1, -5)", "returns": -1, "hidden": True}
        ],
        "ref": "def max_of_two(a, b):\n    if a > b:\n        return a\n    return b\n\nprint(max_of_two(3, 5))",
        "wrong": [
            ("использует max()", "def max_of_two(a, b):\n    if a > b:\n        return max(a, b)\n    return b"),
            ("забыт второй return", "def max_of_two(a, b):\n    if a > b:\n        return a"),
            ("всегда первое", "def max_of_two(a, b):\n    if a > 0:\n        return a\n    return a")
        ]
    },
    "l1_fn_c5": {
        "astRequirements": {"require_def": True},
        "tests": [
            {"call": "rectangle(5, 3)", "stdout": "#####\n#####\n#####"},
            {"call": "rectangle(4, 2, '@')", "stdout": "@@@@\n@@@@"},
            {"call": "rectangle(1, 1)", "stdout": "#"},
            {"call": "rectangle(3, 1, '*')", "stdout": "***", "hidden": True}
        ],
        "ref": "def rectangle(w, h, symbol='#'):\n    for _ in range(h):\n        print(symbol * w)\n\nrectangle(5, 3)\nrectangle(4, 2, '@')",
        "wrong": [
            ("нет значения по умолчанию", "def rectangle(w, h, symbol):\n    for _ in range(h):\n        print(symbol * w)"),
            ("игнорирует symbol", "def rectangle(w, h, symbol='#'):\n    for _ in range(h):\n        print('#' * w)")
        ]
    },
    "l1_fn_c6": {
        "astRequirements": {"require_def": True, "require_return": True},
        "tests": [
            {"call": "count_vowels('программирование')", "returns": 7},
            {"call": "count_vowels('')", "returns": 0},
            {"call": "count_vowels('Привет')", "returns": 2},
            {"call": "count_vowels('ЁЛКА')", "returns": 2, "hidden": True},
            {"call": "count_vowels('ПРОГРАММА')", "returns": 3, "hidden": True}
        ],
        "ref": "def count_vowels(text):\n    count = 0\n    for ch in text.lower():\n        if ch in 'аеёиоуыэюя':\n            count += 1\n    return count\n\nprint(count_vowels('программирование'))",
        "wrong": [
            ("без ё", "def count_vowels(text):\n    count = 0\n    for ch in text.lower():\n        if ch in 'аеиоуыэюя':\n            count += 1\n    return count"),
            ("без lower()", "def count_vowels(text):\n    count = 0\n    for ch in text:\n        if ch in 'аеёиоуыэюя':\n            count += 1\n    return count"),
            ("print вместо return", "def count_vowels(text):\n    count = 0\n    for ch in text.lower():\n        if ch in 'аеёиоуыэюя':\n            count += 1\n    print(count)")
        ]
    },
    "l1_fn_c7": {
        "astRequirements": {"require_def": True, "require_calls": ["draw_line"]},
        "tests": [
            {"call": "triangle(4)", "stdout": "*\n**\n***\n****"},
            {"call": "triangle(1)", "stdout": "*"},
            {"call": "triangle(3)", "stdout": "*\n**\n***", "hidden": True}
        ],
        "ref": "def draw_line(n):\n    print('*' * n)\n\ndef triangle(n):\n    for i in range(1, n + 1):\n        draw_line(i)\n\ntriangle(4)",
        "wrong": [
            ("не использует draw_line", "def draw_line(n):\n    print('*' * n)\n\ndef triangle(n):\n    for i in range(1, n + 1):\n        print('*' * i)"),
            ("сдвиг на единицу", "def draw_line(n):\n    print('*' * n)\n\ndef triangle(n):\n    for i in range(n):\n        draw_line(i)")
        ]
    },
    "l1_fn_c8": {
        "astRequirements": {"require_def": True, "require_return": True},
        "tests": [
            {"call": "calc(6, 3, '+')", "returns": 9},
            {"call": "calc(6, 3, '-')", "returns": 3},
            {"call": "calc(6, 3, '*')", "returns": 18},
            {"call": "calc(6, 3, '/')", "returns": 2.0},
            {"call": "calc(5, 0, '/')", "returns": "Делить на ноль нельзя"},
            {"call": "calc(7, 2, '/')", "returns": 3.5, "hidden": True}
        ],
        "ref": "def calc(a, b, op):\n    if op == '+':\n        return a + b\n    if op == '-':\n        return a - b\n    if op == '*':\n        return a * b\n    if op == '/':\n        if b == 0:\n            return 'Делить на ноль нельзя'\n        return a / b",
        "wrong": [
            ("нет проверки деления на ноль", "def calc(a, b, op):\n    if op == '+':\n        return a + b\n    if op == '-':\n        return a - b\n    if op == '*':\n        return a * b\n    if op == '/':\n        return a / b"),
            ("print вместо return", "def calc(a, b, op):\n    if op == '+':\n        print(a + b)")
        ]
    },
    "l1_dict_c1": {
        "astRequirements": {"require_def": True, "require_return": True},
        "tests": [
            {"call": 'get_price({"чай": 100, "кофе": 150}, "чай")', "returns": 100},
            {"call": 'get_price({"чай": 100, "кофе": 150}, "сок")', "returns": 0},
            {"call": 'get_price({}, "чай")', "returns": 0, "hidden": True},
            {"call": 'get_price({"чай": 0}, "чай")', "returns": 0, "hidden": True}
        ],
        "ref": "def get_price(prices, name):\n    return prices.get(name, 0)\n\nmenu = {'чай': 100, 'кофе': 150}\nprint(get_price(menu, 'чай'))\nprint(get_price(menu, 'сок'))",
        "wrong": [
            ("квадратные скобки без get", "def get_price(prices, name):\n    return prices[name]"),
            ("print вместо return", "def get_price(prices, name):\n    print(prices.get(name, 0))")
        ]
    },
    "l1_dict_f1": {
        "astRequirements": {"require_def": True, "require_return": True},
        "expectedOutput": "7\n3",
        "tests": [
            {"call": 'add_item({"a": 1}, "a", 2)', "returns": 3},
            {"call": 'add_item({}, "b", 4)', "returns": 4},
            {"call": 'add_item({"x": 0}, "y", 1)', "returns": 1, "hidden": True}
        ],
        "ref": "def add_item(stock, name, count):\n    stock[name] = stock.get(name, 0) + count\n    return stock[name]\n\nstock = {'яблоки': 5}\nprint(add_item(stock, 'яблоки', 2))\nprint(add_item(stock, 'груши', 3))",
        "wrong": [
            ("код не изменён", "def add_item(stock, name, count):\n    stock[name] += count\n    return stock[name]\n\nstock = {'яблоки': 5}\nprint(add_item(stock, 'яблоки', 2))\nprint(add_item(stock, 'груши', 3))"),
            ("не возвращает значение", "def add_item(stock, name, count):\n    stock[name] = stock.get(name, 0) + count\n\nstock = {'яблоки': 5}\nprint(add_item(stock, 'яблоки', 2))\nprint(add_item(stock, 'груши', 3))")
        ]
    },
    "l1_dict_c2": {
        "astRequirements": {"require_def": True, "require_return": True, "forbid_calls": ["Counter"]},
        "tests": [
            {"call": 'count_chars("abca")["a"]', "returns": 2},
            {"call": 'count_chars("abca")["b"]', "returns": 1},
            {"call": 'len(count_chars("abca"))', "returns": 3},
            {"call": 'len(count_chars(""))', "returns": 0, "hidden": True},
            {"call": 'count_chars("aaa")["a"]', "returns": 3, "hidden": True}
        ],
        "ref": "def count_chars(text):\n    result = {}\n    for ch in text:\n        result[ch] = result.get(ch, 0) + 1\n    return result\n\nprint(count_chars('abca'))",
        "wrong": [
            ("использует Counter", "def count_chars(text):\n    return dict(Counter(text))"),
            ("всегда 1", "def count_chars(text):\n    result = {}\n    for ch in text:\n        result[ch] = 1\n    return result")
        ]
    },
    "l1_dict_c3": {
        "astRequirements": {"require_def": True, "require_return": True},
        "tests": [
            {"call": 'total_price({"чай": 100, "кофе": 150}, {"чай": 2, "кофе": 1})', "returns": 350},
            {"call": 'total_price({"чай": 100}, {})', "returns": 0},
            {"call": 'total_price({"чай": 100, "кофе": 150}, {"кофе": 3})', "returns": 450},
            {"call": 'total_price({"a": 1, "b": 2}, {"a": 5, "b": 5})', "returns": 15, "hidden": True}
        ],
        "ref": "def total_price(prices, cart):\n    total = 0\n    for name, qty in cart.items():\n        total += prices[name] * qty\n    return total\n\nprint(total_price({'чай': 100, 'кофе': 150}, {'чай': 2, 'кофе': 1}))",
        "wrong": [
            ("без умножения на количество", "def total_price(prices, cart):\n    total = 0\n    for name in cart:\n        total += prices[name]\n    return total"),
            ("print вместо return", "def total_price(prices, cart):\n    total = 0\n    for name, qty in cart.items():\n        total += prices[name] * qty\n    print(total)")
        ]
    },
    "l1_dict_c4": {
        "astRequirements": {"require_def": True, "require_return": True},
        "tests": [
            {"call": 'len(group_by_length(["a", "bb", "c"])[1])', "returns": 2},
            {"call": 'group_by_length(["a", "bb", "c"])[2][0]', "returns": "bb"},
            {"call": 'len(group_by_length(["a", "bb", "c"]))', "returns": 2},
            {"call": 'len(group_by_length([]))', "returns": 0, "hidden": True},
            {"call": 'group_by_length(["abc", "xyz", "q"])[3][1]', "returns": "xyz", "hidden": True}
        ],
        "ref": "def group_by_length(words):\n    result = {}\n    for word in words:\n        n = len(word)\n        if n not in result:\n            result[n] = []\n        result[n].append(word)\n    return result\n\nprint(group_by_length(['a', 'bb', 'c']))",
        "wrong": [
            ("перезаписывает вместо append", "def group_by_length(words):\n    result = {}\n    for word in words:\n        result[len(word)] = [word]\n    return result"),
            ("возвращает число слов", "def group_by_length(words):\n    return len(words)")
        ]
    },
    "l1_exc_f1": {
        "astRequirements": {},
        "tests": [
            {"call": 'to_number("12")', "returns": 12},
            {"call": 'to_number("abc")', "returns": 0},
            {"call": 'to_number("")', "returns": 0, "hidden": True},
            {"call": 'to_number("-7")', "returns": -7, "hidden": True}
        ],
        "ref": "def to_number(text):\n    try:\n        return int(text)\n    except ValueError:\n        return 0",
        "wrong": [
            ("код не изменён", "def to_number(text):\n    try:\n        return int(text)\n    except ZeroDivisionError:\n        return 0")
        ]
    },
    "l1_exc_c1": {
        "astRequirements": {"require_def": True, "require_return": True, "require_try": True, "forbid_methods": ["isdigit", "isnumeric"]},
        "tests": [
            {"call": 'safe_int("42")', "returns": 42},
            {"call": 'safe_int("abc")', "returns": 0},
            {"call": 'safe_int("3.5", -1)', "returns": -1},
            {"call": 'safe_int("")', "returns": 0},
            {"call": 'safe_int(" 7 ")', "returns": 7, "hidden": True},
            {"call": 'safe_int("-5")', "returns": -5, "hidden": True}
        ],
        "ref": "def safe_int(text, default=0):\n    try:\n        return int(text)\n    except ValueError:\n        return default",
        "wrong": [
            ("без try", "def safe_int(text, default=0):\n    return int(text)"),
            ("использует isdigit", "def safe_int(text, default=0):\n    try:\n        if text.isdigit():\n            return int(text)\n        return default\n    except ValueError:\n        return default")
        ]
    },
    "l1_exc_c2": {
        "astRequirements": {"require_def": True, "require_return": True, "require_try": True},
        "tests": [
            {"call": 'safe_divide(10, 4)', "returns": 2.5},
            {"call": 'str(safe_divide(1, 0))', "returns": "None"},
            {"call": 'safe_divide(0, 5)', "returns": 0},
            {"call": 'safe_divide(-9, 3)', "returns": -3, "hidden": True},
            {"call": 'str(safe_divide(0, 0))', "returns": "None", "hidden": True}
        ],
        "ref": "def safe_divide(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None",
        "wrong": [
            ("без try", "def safe_divide(a, b):\n    if b == 0:\n        return None\n    return a / b")
        ]
    },
    "l1_exc_c3": {
        "astRequirements": {"require_def": True, "require_return": True, "require_try": True},
        "tests": [
            {"call": 'read_value({"a": [1, 2]}, "a", 1)', "returns": 2},
            {"call": 'read_value({"a": [1]}, "b", 0)', "returns": "нет ключа"},
            {"call": 'read_value({"a": [1]}, "a", 5)', "returns": "нет элемента"},
            {"call": 'read_value({"a": []}, "a", 0)', "returns": "нет элемента", "hidden": True},
            {"call": 'read_value({}, "x", 0)', "returns": "нет ключа", "hidden": True}
        ],
        "ref": "def read_value(data, key, index):\n    try:\n        return data[key][index]\n    except KeyError:\n        return 'нет ключа'\n    except IndexError:\n        return 'нет элемента'",
        "wrong": [
            ("перепутаны сообщения", "def read_value(data, key, index):\n    try:\n        return data[key][index]\n    except KeyError:\n        return 'нет элемента'\n    except IndexError:\n        return 'нет ключа'")
        ]
    },
    "l1_exc_c4": {
        "astRequirements": {"require_def": True, "require_return": True, "require_for": True, "require_try": True},
        "tests": [
            {"call": 'sum_valid(["1", "2", "x", "4"])', "returns": 7},
            {"call": 'sum_valid([])', "returns": 0},
            {"call": 'sum_valid(["a", "b"])', "returns": 0},
            {"call": 'sum_valid(["10", "-3", "3.5", ""])', "returns": 7, "hidden": True},
            {"call": 'sum_valid(["5"])', "returns": 5, "hidden": True}
        ],
        "ref": "def sum_valid(items):\n    total = 0\n    for item in items:\n        try:\n            total += int(item)\n        except ValueError:\n            continue\n    return total",
        "wrong": [
            ("без try", "def sum_valid(items):\n    total = 0\n    for item in items:\n        total += int(item)\n    return total")
        ]
    },
    "l1_exc_c5": {
        "astRequirements": {"require_def": True, "require_return": True, "require_try": True, "require_raise": True, "require_calls": ["validate_age"]},
        "tests": [
            {"call": 'validate_age(25)', "returns": 25},
            {"call": 'is_valid_age(30)', "returns": True},
            {"call": 'is_valid_age(-1)', "returns": False},
            {"call": 'is_valid_age(200)', "returns": False},
            {"call": 'is_valid_age(0)', "returns": True, "hidden": True},
            {"call": 'is_valid_age(150)', "returns": True, "hidden": True},
            {"call": 'is_valid_age(151)', "returns": False, "hidden": True}
        ],
        "ref": "def validate_age(age):\n    if age < 0 or age > 150:\n        raise ValueError('Недопустимый возраст')\n    return age\n\ndef is_valid_age(age):\n    try:\n        validate_age(age)\n    except ValueError:\n        return False\n    return True",
        "wrong": [
            ("без raise", "def validate_age(age):\n    return age\n\ndef is_valid_age(age):\n    try:\n        validate_age(age)\n    except ValueError:\n        return False\n    return True")
        ]
    },
    "l1_exc_f2": {
        "astRequirements": {},
        "tests": [
            {"call": 'describe({"a": 1}, "a")', "returns": 1},
            {"call": 'describe({"a": 1}, "b")', "returns": "нет ключа"},
            {"call": 'describe(None, "a")', "returns": "ошибка"},
            {"call": 'describe({}, 5)', "returns": "нет ключа", "hidden": True},
            {"call": 'describe(7, "x")', "returns": "ошибка", "hidden": True}
        ],
        "ref": "def describe(data, key):\n    try:\n        return data[key]\n    except KeyError:\n        return 'нет ключа'\n    except Exception:\n        return 'ошибка'",
        "wrong": [
            ("код не изменён", "def describe(data, key):\n    try:\n        return data[key]\n    except Exception:\n        return 'ошибка'\n    except KeyError:\n        return 'нет ключа'")
        ]
    },
    "l1_exc_c6": {
        "astRequirements": {"require_def": True, "require_return": True, "require_try": True},
        "tests": [
            {"call": 'str(parse_log("5"))', "returns": "['start', 'ok', 'done']"},
            {"call": 'str(parse_log("x"))', "returns": "['start', 'error', 'done']"},
            {"call": 'str(parse_log(""))', "returns": "['start', 'error', 'done']", "hidden": True},
            {"call": 'str(parse_log("-3"))', "returns": "['start', 'ok', 'done']", "hidden": True}
        ],
        "ref": "def parse_log(text):\n    steps = ['start']\n    try:\n        int(text)\n    except ValueError:\n        steps.append('error')\n    else:\n        steps.append('ok')\n    finally:\n        steps.append('done')\n    return steps",
        "wrong": [
            ("код не изменён", "# Напиши функцию parse_log(text) с блоками try / except / else / finally\n")
        ]
    },
    "l1_exc_c7": {
        "astRequirements": {"require_def": True, "require_return": True, "require_for": True, "require_try": True, "forbid_methods": ["isdigit", "isnumeric"]},
        "tests": [
            {"call": 'average_of_valid("1, 2, 3")', "returns": 2},
            {"call": 'average_of_valid("4, x, 6")', "returns": 5},
            {"call": 'str(average_of_valid("a, b"))', "returns": "None"},
            {"call": 'str(average_of_valid(""))', "returns": "None"},
            {"call": 'average_of_valid("10")', "returns": 10, "hidden": True},
            {"call": 'average_of_valid("1,2,x,y,3")', "returns": 2, "hidden": True}
        ],
        "ref": "def average_of_valid(text):\n    numbers = []\n    for part in text.split(','):\n        try:\n            numbers.append(int(part.strip()))\n        except ValueError:\n            continue\n    try:\n        return sum(numbers) / len(numbers)\n    except ZeroDivisionError:\n        return None",
        "wrong": [
            ("код не изменён", "# Напиши функцию average_of_valid(text)\n"),
            ("запрещённый isdigit", "def average_of_valid(text):\n    numbers = []\n    for part in text.split(','):\n        part = part.strip()\n        if part.isdigit():\n            numbers.append(int(part))\n    if not numbers:\n        return None\n    return sum(numbers) / len(numbers)")
        ]
    },
    "l1_sty_f1": {
        "astRequirements": {},
        "tests": [
            {"call": "total([1, 2, 3])", "returns": 6},
            {"call": "total([])", "returns": 0, "hidden": True},
            {"call": "total([-5, 5, 10])", "returns": 10, "hidden": True}
        ],
        "ref": "total_sum = 0\nfor price in [10, 20, 30]:\n    total_sum += price\n\ndef total(prices):\n    return sum(prices)",
        "wrong": [
            ("затенённая sum не исправлена", "sum = 0\nfor price in [10, 20, 30]:\n    sum += price\n\ndef total(prices):\n    return sum(prices)")
        ]
    },
    "l1_sty_c1": {
        "astRequirements": {"require_def": True, "require_return": True},
        "tests": [
            {"call": "ticket_price(5)", "returns": 0},
            {"call": "ticket_price(10)", "returns": 200},
            {"call": "ticket_price(30)", "returns": 400},
            {"call": "ticket_price(70)", "returns": 150},
            {"call": "str(ticket_price(-1))", "returns": "None", "hidden": True},
            {"call": "ticket_price(7)", "returns": 200, "hidden": True},
            {"call": "ticket_price(17)", "returns": 200, "hidden": True},
            {"call": "ticket_price(18)", "returns": 400, "hidden": True},
            {"call": "ticket_price(64)", "returns": 400, "hidden": True},
            {"call": "ticket_price(65)", "returns": 150, "hidden": True},
            {"call": "ticket_price(0)", "returns": 0, "hidden": True}
        ],
        "ref": "def ticket_price(age):\n    if age < 0:\n        return None\n    if age < 7:\n        return 0\n    if age < 18:\n        return 200\n    if age >= 65:\n        return 150\n    return 400",
        "wrong": [
            ("неверная граница возраста", "def ticket_price(age):\n    if age < 0:\n        return None\n    if age <= 7:\n        return 0\n    if age < 18:\n        return 200\n    if age >= 65:\n        return 150\n    return 400")
        ]
    },
    "l1_sty_c2": {
        "astRequirements": {"require_def": True, "require_return": True},
        "tests": [
            {"call": 'line_total("Яблоко", 50, 3)', "returns": "Яблоко: 150 руб."},
            {"call": 'line_total("Хлеб", 40, 2)', "returns": "Хлеб: 80 руб."},
            {"call": 'line_total("Чай", 0, 5)', "returns": "Чай: 0 руб.", "hidden": True}
        ],
        "ref": "def line_total(name, price, quantity):\n    return f'{name}: {price * quantity} руб.'\n\nfor name, price, qty in [('Яблоко', 50, 3), ('Хлеб', 40, 2), ('Молоко', 90, 1)]:\n    print(line_total(name, price, qty))",
        "wrong": [
            ("нет 'руб.'", "def line_total(name, price, quantity):\n    return f'{name}: {price * quantity}'")
        ]
    },
    "l1_sty_c3": {
        "astRequirements": {"require_def": True, "require_return": True},
        "tests": [
            {"call": "is_leap_year(2000)", "returns": True},
            {"call": "is_leap_year(1900)", "returns": False},
            {"call": "is_leap_year(2024)", "returns": True},
            {"call": "is_leap_year(2023)", "returns": False},
            {"call": "is_leap_year(2100)", "returns": False, "hidden": True},
            {"call": "is_leap_year(1600)", "returns": True, "hidden": True},
            {"call": "is_leap_year(4)", "returns": True, "hidden": True},
            {"call": "is_leap_year(1)", "returns": False, "hidden": True}
        ],
        "ref": "def is_leap_year(year):\n    if year % 400 == 0:\n        return True\n    if year % 100 == 0:\n        return False\n    return year % 4 == 0",
        "wrong": [
            ("без исключения на 100", "def is_leap_year(year):\n    return year % 4 == 0")
        ]
    },
    "l1_sty_f2": {
        "astRequirements": {},
        "tests": [
            {"call": 'to_int("42")', "returns": 42},
            {"call": 'to_int("abc")', "returns": 0},
            {"call": 'to_int("-3")', "returns": -3, "hidden": True},
            {"call": 'to_int("")', "returns": 0, "hidden": True}
        ],
        "ref": "def to_int(text):\n    try:\n        return int(text)\n    except ValueError:\n        return 0",
        "wrong": [
            ("опечатка txt не исправлена", "def to_int(text):\n    try:\n        return int(txt)\n    except:\n        return 0")
        ]
    },
    "l1_sty_c4": {
        "astRequirements": {"require_def": True, "require_return": True},
        "tests": [
            {"call": "str(add_bonus([50, 70]))", "returns": "[60, 80]"},
            {"call": "str((s := [1, 2], add_bonus(s), s)[2])", "returns": "[1, 2]"},
            {"call": "str(add_bonus([]))", "returns": "[]", "hidden": True},
            {"call": "str((s := [5], add_bonus(s), s)[1])", "returns": "[15]", "hidden": True}
        ],
        "ref": "def add_bonus(scores):\n    return [s + 10 for s in scores]",
        "wrong": [
            ("мутирует исходный список", "def add_bonus(scores):\n    for i in range(len(scores)):\n        scores[i] += 10\n    return scores")
        ]
    }
,
    'l1_list_c1': {
        "astRequirements": {},
        "expectedOutput": '7 4.0 5 3',
        "ref": 'grades = [4, 5, 3, 5, 4, 2, 5]\n\nprint(len(grades), sum(grades) / len(grades), max(grades), grades.count(5))',
        "wrong": [('код не изменён', 'grades = [4, 5, 3, 5, 4, 2, 5]\n\n# Выведи: количество, среднее, максимум, число пятёрок')]
    },
    'l1_list_c2': {
        "astRequirements": {},
        "tests": [{'call': 'str(reverse_list([1, 2, 3, 4]))', 'returns': '[4, 3, 2, 1]'}, {'call': 'str(reverse_list([]))', 'returns': '[]'}, {'call': 'str(reverse_list([5]))', 'returns': '[5]', 'hidden': True}, {'call': 'str(reverse_list(["a", "b", "c"]))', 'returns': "['c', 'b', 'a']", 'hidden': True}],
        "ref": 'def reverse_list(a):\n    return a[::-1]\n\nprint(reverse_list([1, 2, 3, 4]))',
        "wrong": [('код не изменён', '# Напиши функцию reverse_list(a) без метода reverse()')]
    },
    'l1_list_c3': {
        "astRequirements": {},
        "tests": [{'call': 'str(even_odd([1, 2, 3, 4, 5]))', 'returns': '([2, 4], [1, 3, 5])'}, {'call': 'str(even_odd([2, 4]))', 'returns': '([2, 4], [])'}, {'call': 'str(even_odd([]))', 'returns': '([], [])', 'hidden': True}, {'call': 'str(even_odd([7]))', 'returns': '([], [7])', 'hidden': True}],
        "ref": 'def even_odd(nums):\n    evens = []\n    odds = []\n    for x in nums:\n        if x % 2 == 0:\n            evens.append(x)\n        else:\n            odds.append(x)\n    return evens, odds\n\nprint(even_odd(list(range(1, 21))))',
        "wrong": [('код не изменён', '# Напиши функцию even_odd(nums)')]
    },
    'l1_list_c4': {
        "astRequirements": {},
        "tests": [{'call': 'str(desc_and_sum("3 1 2"))', 'returns': '([3, 2, 1], 6)'}, {'call': 'str(desc_and_sum("10"))', 'returns': '([10], 10)'}, {'call': 'str(desc_and_sum("5 5 -1"))', 'returns': '([5, 5, -1], 9)', 'hidden': True}],
        "ref": 'def desc_and_sum(line):\n    nums = [int(x) for x in line.split()]\n    return sorted(nums, reverse=True), sum(nums)\n\nprint(desc_and_sum("3 1 2"))',
        "wrong": [('код не изменён', '# Напиши функцию desc_and_sum(line)')]
    },
    'l1_list_c5': {
        "astRequirements": {},
        "tests": [{'call': 'str(unique_ordered([1, 2, 2, 3, 1, 4, 3]))', 'returns': '[1, 2, 3, 4]'}, {'call': 'str(unique_ordered([]))', 'returns': '[]'}, {'call': 'str(unique_ordered([3, 1, 3, 2]))', 'returns': '[3, 1, 2]', 'hidden': True}],
        "ref": 'def unique_ordered(items):\n    result = []\n    for x in items:\n        if x not in result:\n            result.append(x)\n    return result\n\nprint(unique_ordered([1, 2, 2, 3, 1, 4, 3]))',
        "wrong": [('код не изменён', '# Напиши функцию unique_ordered(items)')]
    },
    'l1_list_c6': {
        "astRequirements": {},
        "tests": [{'call': 'second_max([4, 9, 1, 9, 7])', 'returns': 7}, {'call': 'second_max([1, 2])', 'returns': 1}, {'call': 'second_max([5, 5, 3])', 'returns': 3, 'hidden': True}, {'call': 'second_max([-1, -5, -3])', 'returns': -3, 'hidden': True}],
        "ref": 'def second_max(nums):\n    unique = list(set(nums))\n    first = max(unique)\n    unique.remove(first)\n    return max(unique)\n\nprint(second_max([4, 9, 1, 9, 7]))',
        "wrong": [('код не изменён', '# Напиши функцию second_max(nums) без sort() и sorted()')]
    },
    'l1_list_c7': {
        "astRequirements": {},
        "tests": [{'call': 'str(shift_right([1, 2, 3, 4, 5], 2))', 'returns': '[4, 5, 1, 2, 3]'}, {'call': 'str(shift_right([1, 2, 3], 1))', 'returns': '[3, 1, 2]'}, {'call': 'str(shift_right([1, 2, 3, 4, 5], 0))', 'returns': '[1, 2, 3, 4, 5]', 'hidden': True}, {'call': 'str(shift_right([1, 2, 3, 4, 5], 7))', 'returns': '[4, 5, 1, 2, 3]', 'hidden': True}],
        "ref": 'def shift_right(a, k):\n    k = k % len(a)\n    return a[-k:] + a[:-k]\n\nprint(shift_right([1, 2, 3, 4, 5], 2))',
        "wrong": [('код не изменён', '# Напиши функцию shift_right(a, k)')]
    },
    'l1_list_c8': {
        "astRequirements": {},
        "tests": [{'call': 'str(long_words_upper("Python это очень удобный язык для новичков"))', 'returns': "['PYTHON', 'ОЧЕНЬ', 'УДОБНЫЙ', 'ЯЗЫК', 'НОВИЧКОВ']"}, {'call': 'str(long_words_upper("a bb ccc dddd"))', 'returns': "['DDDD']", 'hidden': True}, {'call': 'str(long_words_upper(""))', 'returns': '[]', 'hidden': True}],
        "ref": 'def long_words_upper(text):\n    return [w.upper() for w in text.split() if len(w) > 3]\n\nprint(long_words_upper("Python это очень удобный язык для новичков"))',
        "wrong": [('код не изменён', '# Напиши функцию long_words_upper(text)')]
    },
    'l1_list_c9': {
        "astRequirements": {},
        "expectedOutput": '[1, 2, 3, 4, 5]\n[2, 4, 6, 8, 10]\n[3, 6, 9, 12, 15]\n[4, 8, 12, 16, 20]\n[5, 10, 15, 20, 25]',
        "ref": 'table = [[i * j for j in range(1, 6)] for i in range(1, 6)]\nfor row in table:\n    print(row)',
        "wrong": [('код не изменён', '# Создай таблицу умножения 5x5 и выведи её построчно')]
    },
    'l1_list_f1': {
        "astRequirements": {},
        "expectedOutput": "[['.', '.', '.'], ['.', 'X', '.'], ['.', '.', '.']]",
        "ref": 'board = [["."] * 3 for _ in range(3)]\nboard[1][1] = "X"\nprint(board)',
        "wrong": [('код не изменён', 'board = [["."] * 3] * 3\nboard[1][1] = "X"\nprint(board)')]
    },
    'l1_list_c10': {
        "astRequirements": {},
        "tests": [{'call': 'str(longest_words(["кот", "собака", "лиса", "слон", "утка"]))', 'returns': "['собака']"}, {'call': 'str(longest_words(["аб", "вг", "д"]))', 'returns': "['аб', 'вг']"}, {'call': 'str(longest_words(["кот", "пёс", "лев"]))', 'returns': "['кот', 'пёс', 'лев']", 'hidden': True}],
        "ref": 'def longest_words(words):\n    max_len = 0\n    for w in words:\n        if len(w) > max_len:\n            max_len = len(w)\n    return [w for w in words if len(w) == max_len]\n\nprint(longest_words(["кот", "собака", "лиса"]))',
        "wrong": [('код не изменён', '# Напиши функцию longest_words(words)')]
    },
    'l1_list_c11': {
        "astRequirements": {},
        "tests": [{'call': 'str(transpose([[1, 2, 3], [4, 5, 6], [7, 8, 9]]))', 'returns': '[[1, 4, 7], [2, 5, 8], [3, 6, 9]]'}, {'call': 'str(transpose([[1, 2, 3], [1, 2, 3], [1, 2, 3]]))', 'returns': '[[1, 1, 1], [2, 2, 2], [3, 3, 3]]', 'hidden': True}],
        "ref": 'def transpose(m):\n    result = [[0] * 3 for _ in range(3)]\n    for i in range(3):\n        for j in range(3):\n            result[j][i] = m[i][j]\n    return result\n\nprint(transpose([[1, 2, 3], [4, 5, 6], [7, 8, 9]]))',
        "wrong": [('код не изменён', '# Напиши функцию transpose(m) для матрицы 3x3')]
    },
    'l1_tup_f1': {
        "astRequirements": {},
        "tests": [{'call': 'str(move((1, 2), 3, 4))', 'returns': '(4, 6)'}, {'call': 'str(move((0, 0), -1, -1))', 'returns': '(-1, -1)'}, {'call': 'str(move((5, 5), 0, 0))', 'returns': '(5, 5)', 'hidden': True}],
        "expectedOutput": '(4, 6)',
        "ref": 'def move(point, dx, dy):\n    x, y = point\n    return (x + dx, y + dy)\n\nprint(move((1, 2), 3, 4))',
        "wrong": [('код не изменён', 'def move(point, dx, dy):\n    point[0] += dx\n    point[1] += dy\n    return point\n\nprint(move((1, 2), 3, 4))')]
    },
    'l1_tup_c1': {
        "astRequirements": {},
        "tests": [{'call': 'str(min_max([3, 1, 4]))', 'returns': '(1, 4)'}, {'call': 'str(min_max([5]))', 'returns': '(5, 5)'}, {'call': 'str(min_max([-2, -9, 0]))', 'returns': '(-9, 0)', 'hidden': True}],
        "ref": 'def min_max(nums):\n    return min(nums), max(nums)\n\nprint(min_max([3, 1, 4]))',
        "wrong": [('код не изменён', '# Напиши функцию min_max(nums)')]
    },
    'l1_tup_c2': {
        "astRequirements": {},
        "tests": [{'call': 'str(swap_pair((1, 2)))', 'returns': '(2, 1)'}, {'call': 'str(swap_pair(("a", "b")))', 'returns': "('b', 'a')"}, {'call': 'str(swap_pair((5, 5)))', 'returns': '(5, 5)', 'hidden': True}],
        "ref": 'def swap_pair(pair):\n    a, b = pair\n    return b, a\n\nprint(swap_pair((1, 2)))',
        "wrong": [('код не изменён', '# Напиши функцию swap_pair(pair)')]
    },
    'l1_tup_c3': {
        "astRequirements": {},
        "tests": [{'call': 'str(split_pairs([("Аня", 5), ("Борис", 3)]))', 'returns': "(['Аня', 'Борис'], [5, 3])"}, {'call': 'str(split_pairs([("Вера", 4)]))', 'returns': "(['Вера'], [4])"}, {'call': 'str(split_pairs([]))', 'returns': '([], [])', 'hidden': True}],
        "ref": 'def split_pairs(pairs):\n    names = []\n    scores = []\n    for name, score in pairs:\n        names.append(name)\n        scores.append(score)\n    return names, scores\n\nprint(split_pairs([("Аня", 5), ("Борис", 3)]))',
        "wrong": [('код не изменён', '# Напиши функцию split_pairs(pairs)')]
    },
    'l1_tup_c4': {
        "astRequirements": {},
        "tests": [{'call': 'best_player([("Аня", 5), ("Борис", 7), ("Вера", 6)])', 'returns': 'Борис'}, {'call': 'best_player([("Аня", 9), ("Борис", 7)])', 'returns': 'Аня'}, {'call': 'best_player([("Вера", 1)])', 'returns': 'Вера', 'hidden': True}, {'call': 'best_player([("a", -3), ("b", -1), ("c", -2)])', 'returns': 'b', 'hidden': True}],
        "ref": 'def best_player(records):\n    best_name, best_score = records[0]\n    for name, score in records:\n        if score > best_score:\n            best_name = name\n            best_score = score\n    return best_name\n\nprint(best_player([("Аня", 5), ("Борис", 7), ("Вера", 6)]))',
        "wrong": [('код не изменён', '# Напиши функцию best_player(records)')]
    },
    'l1_tup_c5': {
        "astRequirements": {},
        "tests": [{'call': 'count_pairs([(1, 2), (1, 2), (2, 1)])[(1, 2)]', 'returns': 2}, {'call': 'count_pairs([(1, 2), (1, 2), (2, 1)])[(2, 1)]', 'returns': 1}, {'call': 'len(count_pairs([(1, 2), (1, 2), (2, 1)]))', 'returns': 2}, {'call': 'len(count_pairs([]))', 'returns': 0, 'hidden': True}, {'call': 'count_pairs([(0, 0)] * 3)[(0, 0)]', 'returns': 3, 'hidden': True}],
        "ref": 'def count_pairs(pairs):\n    result = {}\n    for p in pairs:\n        result[p] = result.get(p, 0) + 1\n    return result\n\nprint(count_pairs([(1, 2), (1, 2), (2, 1)]))',
        "wrong": [('код не изменён', '# Напиши функцию count_pairs(pairs)')]
    },
    'l1_tup_c6': {
        "astRequirements": {},
        "tests": [{'call': 'str(closest_to_origin([(3, 4), (1, 1), (5, 0)]))', 'returns': '(1, 1)'}, {'call': 'str(closest_to_origin([(0, 0), (1, 1)]))', 'returns': '(0, 0)'}, {'call': 'str(closest_to_origin([(-2, 0), (0, 1)]))', 'returns': '(0, 1)', 'hidden': True}, {'call': 'str(closest_to_origin([(1, 0), (0, 1)]))', 'returns': '(1, 0)', 'hidden': True}],
        "ref": 'def closest_to_origin(points):\n    best = points[0]\n    best_d = best[0] ** 2 + best[1] ** 2\n    for x, y in points:\n        d = x * x + y * y\n        if d < best_d:\n            best = (x, y)\n            best_d = d\n    return best\n\nprint(closest_to_origin([(3, 4), (1, 1), (5, 0)]))',
        "wrong": [('код не изменён', '# Напиши функцию closest_to_origin(points)')]
    },
    'l1_str_c1': {
        "astRequirements": {},
        "tests": [{'call': 'clean_name("  аНЯ  ")', 'returns': 'Аня'}, {'call': 'clean_name("борис")', 'returns': 'Борис'}, {'call': 'clean_name("ВЕРА")', 'returns': 'Вера', 'hidden': True}, {'call': 'clean_name("")', 'returns': '', 'hidden': True}],
        "ref": 'def clean_name(text):\n    return text.strip().capitalize()\n\nprint(clean_name("  аНЯ  "))',
        "wrong": [('код не изменён', '# Напиши функцию clean_name(text)')]
    },
    'l1_str_c2': {
        "astRequirements": {},
        "tests": [{'call': 'is_palindrome("Level")', 'returns': True}, {'call': 'is_palindrome("abc")', 'returns': False}, {'call': 'is_palindrome("")', 'returns': True, 'hidden': True}, {'call': 'is_palindrome("Aa")', 'returns': True, 'hidden': True}],
        "ref": 'def is_palindrome(text):\n    t = text.lower()\n    return t == t[::-1]\n\nprint(is_palindrome("Level"))\nprint(is_palindrome("abc"))',
        "wrong": [('код не изменён', '# Напиши функцию is_palindrome(text)')]
    },
    'l1_str_c3': {
        "astRequirements": {},
        "tests": [{'call': 'mask_card("1234567890123456")', 'returns': '****3456'}, {'call': 'mask_card("1111")', 'returns': '****1111'}, {'call': 'mask_card("40001234")', 'returns': '****1234', 'hidden': True}],
        "ref": 'def mask_card(number):\n    return "****" + number[-4:]\n\nprint(mask_card("1234567890123456"))',
        "wrong": [('код не изменён', '# Напиши функцию mask_card(number)')]
    },
    'l1_str_c4': {
        "astRequirements": {},
        "tests": [{'call': 'normalize_spaces("  привет   мир ")', 'returns': 'привет мир'}, {'call': 'normalize_spaces("a")', 'returns': 'a'}, {'call': 'normalize_spaces("a    b    c")', 'returns': 'a b c', 'hidden': True}, {'call': 'normalize_spaces("")', 'returns': '', 'hidden': True}],
        "ref": 'def normalize_spaces(text):\n    return " ".join(text.split())\n\nprint(normalize_spaces("  привет   мир "))',
        "wrong": [('код не изменён', '# Напиши функцию normalize_spaces(text)')]
    },
    'l1_str_c5': {
        "astRequirements": {},
        "tests": [{'call': 'initials("Иван Петров")', 'returns': 'И.П.'}, {'call': 'initials("анна")', 'returns': 'А.'}, {'call': 'initials("иван петрович сидоров")', 'returns': 'И.П.С.', 'hidden': True}, {'call': 'initials("  Иван   Петров ")', 'returns': 'И.П.', 'hidden': True}],
        "ref": 'def initials(full_name):\n    result = ""\n    for word in full_name.split():\n        result += word[0].upper() + "."\n    return result\n\nprint(initials("Иван Петров"))',
        "wrong": [('код не изменён', '# Напиши функцию initials(full_name)')]
    },
    'l1_str_c6': {
        "astRequirements": {},
        "tests": [{'call': 'format_price("Чай", 100.5)', 'returns': 'Чай: 100.50 руб.'}, {'call': 'format_price("Кофе", 150)', 'returns': 'Кофе: 150.00 руб.'}, {'call': 'format_price("Сок", 99.999)', 'returns': 'Сок: 100.00 руб.', 'hidden': True}],
        "ref": 'def format_price(name, price):\n    return f"{name}: {price:.2f} руб."\n\nprint(format_price("Чай", 100.5))',
        "wrong": [('код не изменён', '# Напиши функцию format_price(name, price)')]
    },
    'l1_str_f1': {
        "astRequirements": {},
        "tests": [{'call': 'describe("Аня", 17)', 'returns': 'Аня - 17 лет'}, {'call': 'describe("Борис", 5)', 'returns': 'Борис - 5 лет'}, {'call': 'describe("", 0)', 'returns': ' - 0 лет', 'hidden': True}],
        "expectedOutput": 'Аня - 17 лет',
        "ref": 'def describe(name, age):\n    return f"{name} - {age} лет"\n\nprint(describe("Аня", 17))',
        "wrong": [('код не изменён', 'def describe(name, age):\n    return name + " - " + age + " лет"\n\nprint(describe("Аня", 17))')]
    },
    'l1_str_c7': {
        "astRequirements": {},
        "tests": [{'call': 'compress("aaabbc")', 'returns': 'a3b2c1'}, {'call': 'compress("abc")', 'returns': 'a1b1c1'}, {'call': 'compress("")', 'returns': '', 'hidden': True}, {'call': 'compress("zzzz")', 'returns': 'z4', 'hidden': True}, {'call': 'compress("aabaa")', 'returns': 'a2b1a2', 'hidden': True}],
        "ref": 'def compress(text):\n    if text == "":\n        return ""\n    result = ""\n    current = text[0]\n    count = 1\n    for ch in text[1:]:\n        if ch == current:\n            count += 1\n        else:\n            result += current + str(count)\n            current = ch\n            count = 1\n    result += current + str(count)\n    return result\n\nprint(compress("aaabbc"))',
        "wrong": [('код не изменён', '# Напиши функцию compress(text)')]
    },
    'l1_str_c8': {
        "astRequirements": {},
        "tests": [{'call': 'is_anagram("Лес", "сел")', 'returns': True}, {'call': 'is_anagram("кот", "ток")', 'returns': True}, {'call': 'is_anagram("кот", "кит")', 'returns': False}, {'call': 'is_anagram("а", "аа")', 'returns': False, 'hidden': True}],
        "ref": 'def is_anagram(a, b):\n    return sorted(a.lower()) == sorted(b.lower())\n\nprint(is_anagram("Лес", "сел"))',
        "wrong": [('код не изменён', '# Напиши функцию is_anagram(a, b)')]
    },
    'l1_loop_f1': {
        "astRequirements": {},
        "tests": [{'call': 'is_prime(2)', 'returns': True}, {'call': 'is_prime(7)', 'returns': True}, {'call': 'is_prime(9)', 'returns': False}, {'call': 'is_prime(15)', 'returns': False}, {'call': 'is_prime(1)', 'returns': False, 'hidden': True}, {'call': 'is_prime(25)', 'returns': False, 'hidden': True}],
        "ref": 'def is_prime(n):\n    if n < 2:\n        return False\n    for d in range(2, n):\n        if n % d == 0:\n            return False\n    return True\n\nprint(is_prime(7), is_prime(9))',
        "wrong": [('код не изменён', 'def is_prime(n):\n    if n < 2:\n        return False\n    for d in range(2, n):\n        if n % d == 0:\n            return False\n        else:\n            return True')]
    },
    'l1_loop_c1': {
        "astRequirements": {},
        "tests": [{'call': 'digit_sum(1234)', 'returns': 10}, {'call': 'digit_sum(7)', 'returns': 7}, {'call': 'digit_sum(909)', 'returns': 18}, {'call': 'digit_sum(0)', 'returns': 0, 'hidden': True}, {'call': 'digit_sum(100000)', 'returns': 1, 'hidden': True}],
        "ref": 'def digit_sum(n):\n    total = 0\n    while n > 0:\n        total += n % 10\n        n //= 10\n    return total\n\nprint(digit_sum(1234))',
        "wrong": [('код не изменён', '# Напиши функцию digit_sum(n) без преобразования в строку')]
    },
    'l1_loop_c2': {
        "astRequirements": {},
        "tests": [{'call': 'collatz_steps(6)', 'returns': 8}, {'call': 'collatz_steps(1)', 'returns': 0}, {'call': 'collatz_steps(7)', 'returns': 16}, {'call': 'collatz_steps(2)', 'returns': 1, 'hidden': True}, {'call': 'collatz_steps(27)', 'returns': 111, 'hidden': True}],
        "ref": 'def collatz_steps(n):\n    steps = 0\n    while n != 1:\n        if n % 2 == 0:\n            n = n // 2\n        else:\n            n = 3 * n + 1\n        steps += 1\n    return steps\n\nprint(collatz_steps(6))',
        "wrong": [('код не изменён', '# Напиши функцию collatz_steps(n)')]
    },
    'l1_loop_c3': {
        "astRequirements": {},
        "tests": [{'call': 'str(pair_sum([2, 7, 11, 15], 9))', 'returns': '(0, 1)'}, {'call': 'str(pair_sum([3, 2, 4], 6))', 'returns': '(1, 2)'}, {'call': 'str(pair_sum([1, 2, 3], 10))', 'returns': 'None'}, {'call': 'str(pair_sum([5, 5], 10))', 'returns': '(0, 1)', 'hidden': True}, {'call': 'str(pair_sum([1, 4, 5, 6], 10))', 'returns': '(1, 3)', 'hidden': True}, {'call': 'str(pair_sum([], 3))', 'returns': 'None', 'hidden': True}],
        "ref": 'def pair_sum(nums, target):\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] + nums[j] == target:\n                return i, j\n    return None\n\nprint(pair_sum([2, 7, 11, 15], 9))',
        "wrong": [('код не изменён', '# Напиши функцию pair_sum(nums, target)')]
    },
    'l1_loop_c4': {
        "astRequirements": {},
        "tests": [{'call': 'str(primes_up_to(20))', 'returns': '[2, 3, 5, 7, 11, 13, 17, 19]'}, {'call': 'str(primes_up_to(10))', 'returns': '[2, 3, 5, 7]'}, {'call': 'str(primes_up_to(2))', 'returns': '[2]'}, {'call': 'str(primes_up_to(1))', 'returns': '[]', 'hidden': True}, {'call': 'str(primes_up_to(30))', 'returns': '[2, 3, 5, 7, 11, 13, 17, 19, 23, 29]', 'hidden': True}],
        "ref": 'def primes_up_to(n):\n    result = []\n    for k in range(2, n + 1):\n        for d in range(2, k):\n            if k % d == 0:\n                break\n        else:\n            result.append(k)\n    return result\n\nprint(primes_up_to(20))',
        "wrong": [('код не изменён', '# Напиши функцию primes_up_to(n)')]
    },
    'l1_loop_c5': {
        "astRequirements": {},
        "expectedOutput": '1\n22\n333\n4444\n55555',
        "ref": 'for i in range(1, 6):\n    for _ in range(i):\n        print(i, end="")\n    print()',
        "wrong": [('код не изменён', '# Выведи лесенку из цифр высотой 5')]
    },
    'l1_loop_f2': {
        "astRequirements": {},
        "tests": [{'call': 'count_until_zero([3, 5, 0, 7, 8])', 'returns': 2}, {'call': 'count_until_zero([1, 2, 3])', 'returns': 3}, {'call': 'count_until_zero([0])', 'returns': 0, 'hidden': True}, {'call': 'count_until_zero([4, 0, 0])', 'returns': 1, 'hidden': True}],
        "ref": 'def count_until_zero(nums):\n    count = 0\n    for x in nums:\n        if x == 0:\n            break\n        count += 1\n    return count\n\nprint(count_until_zero([3, 5, 0, 7, 8]))',
        "wrong": [('код не изменён', 'def count_until_zero(nums):\n    count = 0\n    for x in nums:\n        if x == 0:\n            continue\n        count += 1\n    return count')]
    },
    'l1_loop_c6': {
        "astRequirements": {},
        "tests": [{'call': 'longest_streak([1, 1, 2, 2, 2, 3])', 'returns': 3}, {'call': 'longest_streak([1, 2, 3])', 'returns': 1}, {'call': 'longest_streak([])', 'returns': 0}, {'call': 'longest_streak([5])', 'returns': 1, 'hidden': True}, {'call': 'longest_streak([7, 7, 7, 7])', 'returns': 4, 'hidden': True}],
        "ref": 'def longest_streak(nums):\n    best = 0\n    current = 0\n    for i in range(len(nums)):\n        if i > 0 and nums[i] == nums[i - 1]:\n            current += 1\n        else:\n            current = 1\n        best = max(best, current)\n    return best\n\nprint(longest_streak([1, 1, 2, 2, 2, 3]))',
        "wrong": [('код не изменён', '# Напиши функцию longest_streak(nums)')]
    },
    'l1_loop_c7': {
        "astRequirements": {},
        "tests": [{'call': 'to_binary(10)', 'returns': '1010'}, {'call': 'to_binary(8)', 'returns': '1000'}, {'call': 'to_binary(1)', 'returns': '1'}, {'call': 'to_binary(0)', 'returns': '0', 'hidden': True}, {'call': 'to_binary(255)', 'returns': '11111111', 'hidden': True}],
        "ref": 'def to_binary(n):\n    if n == 0:\n        return "0"\n    result = ""\n    while n > 0:\n        result = str(n % 2) + result\n        n //= 2\n    return result\n\nprint(to_binary(10))',
        "wrong": [('код не изменён', '# Напиши функцию to_binary(n) без bin() и format()')]
    },
    'l1_nest_f1': {
        "astRequirements": {},
        "tests": [{'call': 'str(get_names([{"name": "Анна", "score": 82}, {"name": "Борис", "score": 67}]))', 'returns': "['Анна', 'Борис']"}, {'call': 'str(get_names([{"name": "Вера", "score": 91}]))', 'returns': "['Вера']"}, {'call': 'str(get_names([]))', 'returns': '[]', 'hidden': True}, {'call': 'str(get_names([{"name": "А", "score": 1}, {"name": "Б", "score": 2}, {"name": "В", "score": 3}]))', 'returns': "['А', 'Б', 'В']", 'hidden': True}],
        "ref": 'def get_names(users):\n    result = []\n    for user in users:\n        result.append(user["name"])\n    return result\n\nprint(get_names([{"name": "Анна", "score": 82}]))',
        "wrong": [('код не изменён', 'def get_names(users):\n    result = []\n    for user in users:\n        result.append(users["name"])\n    return result')]
    },
    'l1_nest_c1': {
        "astRequirements": {},
        "tests": [{'call': 'top_scorer([{"name": "Анна", "score": 82}, {"name": "Борис", "score": 67}, {"name": "Вера", "score": 91}])', 'returns': 'Вера'}, {'call': 'top_scorer([{"name": "Анна", "score": 50}])', 'returns': 'Анна'}, {'call': 'str(top_scorer([]))', 'returns': 'None'}, {'call': 'top_scorer([{"name": "Анна", "score": 90}, {"name": "Борис", "score": 90}])', 'returns': 'Анна', 'hidden': True}, {'call': 'top_scorer([{"name": "А", "score": -5}, {"name": "Б", "score": -2}])', 'returns': 'Б', 'hidden': True}],
        "ref": 'def top_scorer(users):\n    if not users:\n        return None\n    best = users[0]\n    for user in users:\n        if user["score"] > best["score"]:\n            best = user\n    return best["name"]\n\nprint(top_scorer([{"name": "Анна", "score": 82}, {"name": "Вера", "score": 91}]))',
        "wrong": [('код не изменён', '# Напиши функцию top_scorer(users) без max, min и sorted')]
    },
    'l1_nest_c2': {
        "astRequirements": {},
        "tests": [{'call': 'str(filter_by_tag([{"title": "Заметка", "tags": ["python", "sql"]}, {"title": "Обзор", "tags": ["go"]}, {"title": "Гайд", "tags": ["python"]}], "python"))', 'returns': "['Заметка', 'Гайд']"}, {'call': 'str(filter_by_tag([{"title": "Заметка", "tags": ["python", "sql"]}, {"title": "Обзор", "tags": ["go"]}], "go"))', 'returns': "['Обзор']"}, {'call': 'str(filter_by_tag([{"title": "Заметка", "tags": ["python"]}], "rust"))', 'returns': '[]'}, {'call': 'str(filter_by_tag([{"title": "Пусто", "tags": []}], "python"))', 'returns': '[]', 'hidden': True}, {'call': 'str(filter_by_tag([], "python"))', 'returns': '[]', 'hidden': True}],
        "ref": 'def filter_by_tag(posts, tag):\n    titles = []\n    for post in posts:\n        if tag in post["tags"]:\n            titles.append(post["title"])\n    return titles\n\nprint(filter_by_tag([{"title": "Гайд", "tags": ["python"]}], "python"))',
        "wrong": [('код не изменён', '# Напиши функцию filter_by_tag(posts, tag)')]
    },
    'l1_nest_c3': {
        "astRequirements": {},
        "tests": [{'call': 'str(sort_names_by_score([{"name": "Анна", "score": 82}, {"name": "Борис", "score": 67}, {"name": "Вера", "score": 91}]))', 'returns': "['Вера', 'Анна', 'Борис']"}, {'call': 'str(sort_names_by_score([{"name": "Анна", "score": 80}, {"name": "Борис", "score": 90}, {"name": "Вера", "score": 80}]))', 'returns': "['Борис', 'Анна', 'Вера']"}, {'call': 'str(sort_names_by_score([{"name": "Яна", "score": 10}]))', 'returns': "['Яна']"}, {'call': 'str(sort_names_by_score([]))', 'returns': '[]', 'hidden': True}, {'call': 'str(sort_names_by_score([{"name": "А", "score": -1}, {"name": "Б", "score": 0}]))', 'returns': "['Б', 'А']", 'hidden': True}],
        "ref": 'def get_score(user):\n    return user["score"]\n\ndef sort_names_by_score(users):\n    ranking = sorted(users, key=get_score, reverse=True)\n    names = []\n    for user in ranking:\n        names.append(user["name"])\n    return names\n\nprint(sort_names_by_score([{"name": "Анна", "score": 82}, {"name": "Вера", "score": 91}]))',
        "wrong": [('код не изменён', '# Напиши функцию sort_names_by_score(users) через sorted')]
    },
    'l1_nest_c4': {
        "astRequirements": {},
        "tests": [{'call': 'str(group_names_by_city([{"name": "Анна", "city": "Омск"}, {"name": "Борис", "city": "Тула"}, {"name": "Вера", "city": "Омск"}]))', 'returns': "{'Омск': ['Анна', 'Вера'], 'Тула': ['Борис']}"}, {'call': 'str(group_names_by_city([{"name": "Глеб", "city": "Тула"}]))', 'returns': "{'Тула': ['Глеб']}"}, {'call': 'str(group_names_by_city([]))', 'returns': '{}'}, {'call': 'str(group_names_by_city([{"name": "А", "city": "Н"}, {"name": "Б", "city": "Н"}, {"name": "В", "city": "Н"}]))', 'returns': "{'Н': ['А', 'Б', 'В']}", 'hidden': True}, {'call': 'str(group_names_by_city([{"name": "А", "city": "Н"}, {"name": "Б", "city": "К"}, {"name": "В", "city": "Н"}, {"name": "Г", "city": "К"}]))', 'returns': "{'Н': ['А', 'В'], 'К': ['Б', 'Г']}", 'hidden': True}],
        "ref": 'def group_names_by_city(people):\n    groups = {}\n    for person in people:\n        groups.setdefault(person["city"], []).append(person["name"])\n    return groups\n\nprint(group_names_by_city([{"name": "Анна", "city": "Омск"}]))',
        "wrong": [('код не изменён', '# Напиши функцию group_names_by_city(people)')]
    },
    'l1_nest_c5': {
        "astRequirements": {},
        "tests": [{'call': 'get_in({"db": {"host": "localhost", "port": 5432}}, ["db", "port"], 0)', 'returns': 5432}, {'call': 'get_in({"db": {"host": "localhost", "port": 5432}}, ["cache", "ttl"], 60)', 'returns': 60}, {'call': 'get_in({"db": {"host": "localhost", "port": 5432}}, ["db", "user"], "root")', 'returns': 'root'}, {'call': 'str(get_in({"a": 1}, [], 0))', 'returns': "{'a': 1}", 'hidden': True}, {'call': 'get_in({"a": {"b": {"c": 7}}}, ["a", "b", "c"], 0)', 'returns': 7, 'hidden': True}, {'call': 'get_in({"a": {"b": {"c": 7}}}, ["a", "x", "c"], -1)', 'returns': -1, 'hidden': True}],
        "ref": 'def get_in(data, path, default):\n    current = data\n    for key in path:\n        if key not in current:\n            return default\n        current = current[key]\n    return current\n\nprint(get_in({"db": {"port": 5432}}, ["db", "port"], 0))',
        "wrong": [('код не изменён', '# Напиши функцию get_in(data, path, default)')]
    },
    'l1_nest_f2': {
        "astRequirements": {},
        "tests": [{'call': 'str(collect_by_length(["кот", "сом", "лиса"]))', 'returns': "{3: ['кот', 'сом'], 4: ['лиса']}"}, {'call': 'str(collect_by_length(["я"]))', 'returns': "{1: ['я']}"}, {'call': 'str(collect_by_length([]))', 'returns': '{}', 'hidden': True}, {'call': 'str(collect_by_length(["дом", "рак", "лес", "ёж"]))', 'returns': "{3: ['дом', 'рак', 'лес'], 2: ['ёж']}", 'hidden': True}],
        "ref": 'def collect_by_length(words):\n    groups = {}\n    for w in words:\n        groups.setdefault(len(w), []).append(w)\n    return groups\n\nprint(collect_by_length(["кот", "сом", "лиса"]))',
        "wrong": [('код не изменён', 'def collect_by_length(words):\n    groups = dict.fromkeys([len(w) for w in words], [])\n    for w in words:\n        groups[len(w)].append(w)\n    return groups')]
    },
    'l1_nest_c6': {
        "astRequirements": {},
        "tests": [{'call': 'str(merge_settings({"db": {"host": "localhost", "port": 5432}, "debug": {"level": 0}}, {"db": {"port": 6543}, "cache": {"ttl": 30}}))', 'returns': "{'db': {'host': 'localhost', 'port': 6543}, 'debug': {'level': 0}, 'cache': {'ttl': 30}}"}, {'call': 'merge_settings({"db": {"port": 5432}}, {})["db"]["port"]', 'returns': 5432}, {'call': 'merge_settings({}, {"cache": {"ttl": 30}})["cache"]["ttl"]', 'returns': 30}, {'call': 'merge_settings({"app": {"name": "test"}}, {"app": {"version": 2}})["app"]["name"]', 'returns': 'test', 'hidden': True}, {'call': 'merge_settings({"app": {"name": "test"}}, {"app": {"version": 2}})["app"]["version"]', 'returns': 2, 'hidden': True}],
        "ref": 'import copy\n\ndef merge_settings(defaults, overrides):\n    result = copy.deepcopy(defaults)\n    for section, options in overrides.items():\n        if section not in result:\n            result[section] = {}\n        for key, value in options.items():\n            result[section][key] = copy.deepcopy(value)\n    return result\n\nprint(merge_settings({"db": {"port": 5432}}, {"db": {"port": 6543}}))',
        "wrong": [('код не изменён', '# Напиши функцию merge_settings(defaults, overrides)\n# Не меняй defaults и overrides')]
    },
    'l1_nest_c7': {
        "astRequirements": {},
        "tests": [{'call': 'str(columns([{"a": 1, "b": 2}, {"a": 3, "b": 4}]))', 'returns': "{'a': [1, 3], 'b': [2, 4]}"}, {'call': 'str(columns([{"a": 1}, {"a": 2, "b": 3}]))', 'returns': "{'a': [1, 2], 'b': [None, 3]}"}, {'call': 'str(columns([]))', 'returns': '{}'}, {'call': 'str(columns([{"x": "q"}]))', 'returns': "{'x': ['q']}", 'hidden': True}, {'call': 'str(columns([{"a": 1}, {"b": 2}, {"a": 3, "b": 4}]))', 'returns': "{'a': [1, None, 3], 'b': [None, 2, 4]}", 'hidden': True}],
        "ref": 'def columns(records):\n    keys = []\n    for record in records:\n        for key in record:\n            if key not in keys:\n                keys.append(key)\n    result = {}\n    for key in keys:\n        result[key] = []\n        for record in records:\n            result[key].append(record.get(key))\n    return result\n\nprint(columns([{"a": 1}, {"a": 2, "b": 3}]))',
        "wrong": [('код не изменён', '# Напиши функцию columns(records)')]
    },
    'l2_alg_c1': {
        "astRequirements": {"forbid_methods": ["index"]},
        "tests": [{'call': 'find_first([1, 2, 3], 2)', 'returns': 1}, {'call': 'find_first([7], 7)', 'returns': 0}, {'call': 'find_first([1, 3], 5)', 'returns': -1}, {'call': 'find_first([2, 2, 2], 2)', 'returns': 0, 'hidden': True}, {'call': 'find_first([], 1)', 'returns': -1, 'hidden': True}],
        "ref": 'def find_first(nums, x):\n    for i in range(len(nums)):\n        if nums[i] == x:\n            return i\n    return -1\n\nprint(find_first([1, 2, 3], 2))',
        "wrong": [('использует метод .index()', 'def find_first(nums, x):\n    try:\n        return nums.index(x)\n    except ValueError:\n        return -1\n\nprint(find_first([1, 2, 3], 2))'), ('возвращает 0 вместо -1', 'def find_first(nums, x):\n    for i in range(len(nums)):\n        if nums[i] == x:\n            return i\n    return 0\n\nprint(find_first([1, 2, 3], 2))')]
    },
    'l2_alg_c2': {
        "astRequirements": {},
        "tests": [{'call': 'count_greater([1, 5, 8], 4)', 'returns': 2}, {'call': 'count_greater([3, 3, 3], 3)', 'returns': 0}, {'call': 'count_greater([2, 9], 0)', 'returns': 2}, {'call': 'count_greater([], 1)', 'returns': 0, 'hidden': True}, {'call': 'count_greater([-5, 10], 0)', 'returns': 1, 'hidden': True}],
        "ref": 'def count_greater(nums, limit):\n    count = 0\n    for n in nums:\n        if n > limit:\n            count += 1\n    return count\n\nprint(count_greater([1, 5, 8], 4))',
        "wrong": [('сравнивает нестрого (>=)', 'def count_greater(nums, limit):\n    count = 0\n    for n in nums:\n        if n >= limit:\n            count += 1\n    return count\n\nprint(count_greater([1, 5, 8], 4))'), ('теряет последний элемент', 'def count_greater(nums, limit):\n    count = 0\n    for n in nums[:-1]:\n        if n > limit:\n            count += 1\n    return count\n\nprint(count_greater([1, 5, 8], 4))')]
    },
    'l2_alg_c3': {
        "astRequirements": {},
        "tests": [{'call': 'running_total([1, 2, 3])', 'returns': [1, 3, 6]}, {'call': 'running_total([5])', 'returns': [5]}, {'call': 'running_total([2, -1, 1])', 'returns': [2, 1, 2], 'hidden': True}, {'call': 'running_total([])', 'returns': [], 'hidden': True}],
        "ref": 'def running_total(nums):\n    result = []\n    total = 0\n    for n in nums:\n        total += n\n        result.append(total)\n    return result\n\nprint(running_total([1, 2, 3]))',
        "wrong": [('возвращает только итоговую сумму', 'def running_total(nums):\n    return [sum(nums)]\n\nprint(running_total([1, 2, 3]))'), ('добавляет элемент, а не накопленную сумму', 'def running_total(nums):\n    result = []\n    total = 0\n    for n in nums:\n        total += n\n        result.append(n)\n    return result\n\nprint(running_total([1, 2, 3]))')]
    },
    'l2_alg_c4': {
        "astRequirements": {"forbid_calls": ["sorted"], "forbid_methods": ["sort"]},
        "tests": [{'call': 'merge_sorted([1, 3, 5], [2, 4])', 'returns': [1, 2, 3, 4, 5]}, {'call': 'merge_sorted([1, 2], [1, 3])', 'returns': [1, 1, 2, 3]}, {'call': 'merge_sorted([], [7])', 'returns': [7], 'hidden': True}, {'call': 'merge_sorted([5], [1, 2])', 'returns': [1, 2, 5], 'hidden': True}],
        "ref": 'def merge_sorted(a, b):\n    result = []\n    i = 0\n    j = 0\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            result.append(a[i])\n            i += 1\n        else:\n            result.append(b[j])\n            j += 1\n    while i < len(a):\n        result.append(a[i])\n        i += 1\n    while j < len(b):\n        result.append(b[j])\n        j += 1\n    return result\n\nprint(merge_sorted([1, 3, 5], [2, 4]))',
        "wrong": [('использует sorted()', 'def merge_sorted(a, b):\n    return sorted(a + b)\n\nprint(merge_sorted([1, 3, 5], [2, 4]))'), ('забыл дописать хвосты списков', 'def merge_sorted(a, b):\n    result = []\n    i = 0\n    j = 0\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            result.append(a[i])\n            i += 1\n        else:\n            result.append(b[j])\n            j += 1\n    return result\n\nprint(merge_sorted([1, 3, 5], [2, 4]))')]
    },
    'l2_alg_c5': {
        "astRequirements": {},
        "tests": [{'call': 'chunk([1, 2, 3, 4], 2)', 'returns': [[1, 2], [3, 4]]}, {'call': 'chunk([1, 2, 3], 2)', 'returns': [[1, 2], [3]]}, {'call': 'chunk([], 3)', 'returns': [], 'hidden': True}, {'call': 'chunk([1, 2, 3, 4, 5], 2)', 'returns': [[1, 2], [3, 4], [5]], 'hidden': True}],
        "ref": 'def chunk(nums, k):\n    result = []\n    for i in range(0, len(nums), k):\n        result.append(nums[i:i + k])\n    return result\n\nprint(chunk([1, 2, 3, 4], 2))',
        "wrong": [('кусочки на один элемент короче', 'def chunk(nums, k):\n    result = []\n    for i in range(0, len(nums), k):\n        result.append(nums[i:i + k - 1])\n    return result\n\nprint(chunk([1, 2, 3, 4], 2))'), ('перекрывающиеся окна вместо кусков', 'def chunk(nums, k):\n    result = []\n    for i in range(len(nums)):\n        result.append(nums[i:i + k])\n    return result\n\nprint(chunk([1, 2, 3, 4], 2))')]
    },
    'l2_alg_c6': {
        "astRequirements": {},
        "tests": [{'call': 'sliding_max([2, 1, 3, 5, 4], 2)', 'returns': [2, 3, 5, 5]}, {'call': 'sliding_max([4], 1)', 'returns': [4]}, {'call': 'sliding_max([1, 2, 3], 3)', 'returns': [3], 'hidden': True}, {'call': 'sliding_max([5, 1, 1, 5], 3)', 'returns': [5, 5], 'hidden': True}, {'call': 'sliding_max([1], 3)', 'returns': [], 'hidden': True}],
        "ref": 'def sliding_max(nums, k):\n    result = []\n    for i in range(len(nums) - k + 1):\n        best = nums[i]\n        for j in range(i, i + k):\n            if nums[j] > best:\n                best = nums[j]\n        result.append(best)\n    return result\n\nprint(sliding_max([2, 1, 3, 5, 4], 2))',
        "wrong": [('теряет последнее окно', 'def sliding_max(nums, k):\n    result = []\n    for i in range(len(nums) - k):\n        best = nums[i]\n        for j in range(i, i + k):\n            if nums[j] > best:\n                best = nums[j]\n        result.append(best)\n    return result\n\nprint(sliding_max([2, 1, 3, 5, 4], 2))'), ('возвращает начало окна вместо максимума', 'def sliding_max(nums, k):\n    result = []\n    for i in range(len(nums) - k + 1):\n        result.append(nums[i])\n    return result\n\nprint(sliding_max([2, 1, 3, 5, 4], 2))')]
    },
    'l2_alg_f1': {
        "astRequirements": {},
        "tests": [{'call': 'find_last([1, 2, 1], 1)', 'returns': 2}, {'call': 'find_last([5], 3)', 'returns': -1}, {'call': 'find_last([2, 2], 2)', 'returns': 1, 'hidden': True}, {'call': 'find_last([], 1)', 'returns': -1, 'hidden': True}],
        "ref": 'def find_last(nums, x):\n    position = -1\n    for i in range(len(nums)):\n        if nums[i] == x:\n            position = i\n    return position\n\nprint(find_last([1, 2, 1], 1))',
        "wrong": [('код не изменён (IndexError)', 'def find_last(nums, x):\n    position = -1\n    for i in range(len(nums) + 1):\n        if nums[i] == x:\n            position = i\n    return position\n\nprint(find_last([1, 2, 1], 1))'), ('перестарался с границей (-1)', 'def find_last(nums, x):\n    position = -1\n    for i in range(len(nums) - 1):\n        if nums[i] == x:\n            position = i\n    return position\n\nprint(find_last([1, 2, 1], 1))')]
    },
    'l2_alg_f2': {
        "astRequirements": {},
        "tests": [{'call': "(lambda src: keep_positive(src) == [3, 2] and src == [3, -1, 2])([3, -1, 2])", 'returns': True}, {'call': 'keep_positive([-1, -2])', 'returns': []}, {'call': 'keep_positive([1, 2, 3])', 'returns': [1, 2, 3]}, {'call': "(lambda src: keep_positive(src) == [] and src == [-1, 0])([-1, 0])", 'returns': True, 'hidden': True}],
        "ref": 'def keep_positive(nums):\n    result = []\n    for n in nums:\n        if n > 0:\n            result.append(n)\n    return result\n\nprint(keep_positive([3, -1, 2]))',
        "wrong": [('код не изменён (портит вход)', 'def keep_positive(nums):\n    for n in nums:\n        if n <= 0:\n            nums.remove(n)\n    return nums\n\nprint(keep_positive([3, -1, 2]))'), ('дополнительно сортирует результат', 'def keep_positive(nums):\n    result = []\n    for n in nums:\n        if n > 0:\n            result.append(n)\n    return sorted(result)\n\nprint(keep_positive([3, -1, 2]))')]
    },
    'l2_alg_c7': {
        "astRequirements": {"forbid_calls": ["sorted"], "forbid_methods": ["sort"]},
        "tests": [{'call': 'is_sorted([1, 2, 3])', 'returns': True}, {'call': 'is_sorted([3, 1])', 'returns': False}, {'call': 'is_sorted([1, 1, 2])', 'returns': True, 'hidden': True}, {'call': 'is_sorted([])', 'returns': True, 'hidden': True}, {'call': 'is_sorted([7])', 'returns': True, 'hidden': True}],
        "ref": 'def is_sorted(nums):\n    for i in range(len(nums) - 1):\n        if nums[i] > nums[i + 1]:\n            return False\n    return True\n\nprint(is_sorted([1, 2, 3]))',
        "wrong": [('использует sorted()', 'def is_sorted(nums):\n    return nums == sorted(nums)\n\nprint(is_sorted([1, 2, 3]))'), ('отвергает списки с повторами', 'def is_sorted(nums):\n    for i in range(len(nums) - 1):\n        if nums[i] >= nums[i + 1]:\n            return False\n    return True\n\nprint(is_sorted([1, 2, 3]))')]
    },
    'l2_alg_c8': {
        "astRequirements": {},
        "tests": [{'call': 'remove_all([1, 2, 1, 3], 1)', 'returns': [2, 3]}, {'call': 'remove_all([5], 5)', 'returns': []}, {'call': 'remove_all([1, 2], 9)', 'returns': [1, 2], 'hidden': True}, {'call': 'remove_all([], 1)', 'returns': [], 'hidden': True}],
        "ref": 'def remove_all(nums, x):\n    result = []\n    for n in nums:\n        if n != x:\n            result.append(n)\n    return result\n\nprint(remove_all([1, 2, 1, 3], 1))',
        "wrong": [('перепутано условие (оставляет x)', 'def remove_all(nums, x):\n    result = []\n    for n in nums:\n        if n == x:\n            result.append(n)\n    return result\n\nprint(remove_all([1, 2, 1, 3], 1))'), ('удаляет только первое вхождение', 'def remove_all(nums, x):\n    if x in nums:\n        nums.remove(x)\n    return nums\n\nprint(remove_all([1, 2, 1, 3], 1))')]
    },
    'l2_alg_c9': {
        "astRequirements": {"forbid_methods": ["index"]},
        "tests": [{'call': 'binary_search([1, 3, 5, 7, 9], 5)', 'returns': 2}, {'call': 'binary_search([1, 3], 2)', 'returns': -1}, {'call': 'binary_search([1, 3, 5, 7, 9], 1)', 'returns': 0, 'hidden': True}, {'call': 'binary_search([1, 3, 5, 7, 9], 9)', 'returns': 4, 'hidden': True}, {'call': 'binary_search([], 5)', 'returns': -1, 'hidden': True}],
        "ref": 'def binary_search(a, x):\n    low = 0\n    high = len(a) - 1\n    while low <= high:\n        mid = (low + high) // 2\n        if a[mid] == x:\n            return mid\n        if a[mid] < x:\n            low = mid + 1\n        else:\n            high = mid - 1\n    return -1\n\nprint(binary_search([1, 3, 5, 7, 9], 5))',
        "wrong": [('использует метод .index()', 'def binary_search(a, x):\n    try:\n        return a.index(x)\n    except ValueError:\n        return -1\n\nprint(binary_search([1, 3, 5, 7, 9], 5))'), ('перепутаны направления сдвига границ', 'def binary_search(a, x):\n    low = 0\n    high = len(a) - 1\n    while low <= high:\n        mid = (low + high) // 2\n        if a[mid] == x:\n            return mid\n        if a[mid] < x:\n            high = mid - 1\n        else:\n            low = mid + 1\n    return -1\n\nprint(binary_search([1, 3, 5, 7, 9], 5))')]
    },
    'l2_alg_c10': {
        "astRequirements": {},
        "tests": [{'call': 'pairs_with_sum([1, 2, 3], 4)', 'returns': True}, {'call': 'pairs_with_sum([1, 2], 5)', 'returns': False}, {'call': 'pairs_with_sum([5, 5], 10)', 'returns': True, 'hidden': True}, {'call': 'pairs_with_sum([5], 10)', 'returns': False, 'hidden': True}, {'call': 'pairs_with_sum([], 3)', 'returns': False, 'hidden': True}],
        "ref": 'def pairs_with_sum(nums, s):\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] + nums[j] == s:\n                return True\n    return False\n\nprint(pairs_with_sum([1, 2, 3], 4))',
        "wrong": [('использует один элемент дважды', 'def pairs_with_sum(nums, s):\n    for i in range(len(nums)):\n        for j in range(len(nums)):\n            if nums[i] + nums[j] == s:\n                return True\n    return False\n\nprint(pairs_with_sum([1, 2, 3], 4))'), ('перепутаны True и False', 'def pairs_with_sum(nums, s):\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] + nums[j] == s:\n                return False\n    return True\n\nprint(pairs_with_sum([1, 2, 3], 4))')]
    },
    'var_5': {
        "astRequirements": {},
        "stdin": "Алекс",
        "tests": [
            {'stdin': "Алекс", 'stdout': "Привет, Алекс!"},
            {'stdin': "Мария", 'stdout': "Привет, Мария!"},
            {'stdin': "Иван", 'stdout': "Привет, Иван!"}
        ],
        "ref": 'name = input()\nprint(f"Привет, {name}!")',
        "wrong": [
            ('без input', 'print("Привет, Алекс!")'),
            ('неверное имя', 'name = input()\nprint("Привет, мир!")')
        ]
    },
    'l2_io_c1': {
        "astRequirements": {},
        "stdin": "ping",
        "tests": [
            {'stdin': "ping", 'stdout': ">>> ping"},
            {'stdin': "status ok", 'stdout': ">>> status ok"},
            {'stdin': "\n", 'stdout': ">>> "}
        ],
        "ref": 'line = input()\nprint(f">>> {line}")',
        "wrong": [
            ('без префикса', 'line = input()\nprint(line)'),
            ('неверный префикс', 'line = input()\nprint(f">> {line}")')
        ]
    },
    'l2_io_c2': {
        "astRequirements": {},
        "stdin": "15\n27",
        "tests": [
            {'stdin': "15\n27", 'stdout': "42"},
            {'stdin': "-5\n10", 'stdout': "5"},
            {'stdin': "0\n0", 'stdout': "0"}
        ],
        "ref": 'a = int(input())\nb = int(input())\nprint(a + b)',
        "wrong": [
            ('склеивает строки без int', 'a = input()\nb = input()\nprint(a + b)'),
            ('читает только одну строку', 'a = int(input())\nprint(a)')
        ]
    },
    'l2_io_c3': {
        "astRequirements": {},
        "stdin": "db.internal:5432:online",
        "tests": [
            {'stdin': "db.internal:5432:online", 'stdout': "Хост: db.internal\nПорт: 5432\nСтатус: online"},
            {'stdin': "auth.service:443:standby", 'stdout': "Хост: auth.service\nПорт: 443\nСтатус: standby"},
            {'stdin': "gateway:80:ready", 'stdout': "Хост: gateway\nПорт: 80\nСтатус: ready"}
        ],
        "ref": "host, port, status = input().split(':')\nprint(f'Хост: {host}\\nПорт: {port}\\nСтатус: {status}')",
        "wrong": [
            ('деление по пробелу вместо двоеточия', 'parts = input().split()\nprint(parts)'),
            ('в одну строку', "h, p, s = input().split(':')\nprint(f'{h} {p} {s}')")
        ]
    },
    'l2_io_c4': {
        "astRequirements": {},
        "stdin": "10\n20\n30",
        "tests": [
            {'stdin': "10\n20\n30", 'stdout': "60"},
            {'stdin': "5\n-5\n100", 'stdout': "100"},
            {'stdin': "", 'stdout': "0"}
        ],
        "ref": 'total = 0\nwhile True:\n    try:\n        line = input()\n    except EOFError:\n        break\n    total += int(line)\nprint(total)',
        "wrong": [
            ('не перехватывает EOFError', 'total = 0\nwhile True:\n    total += int(input())\nprint(total)'),
            ('склеивает строки', 'total = ""\nwhile True:\n    try:\n        total += input()\n    except EOFError:\n        break\nprint(total)')
        ]
    },
    'l2_dbg_c1': {
        "astRequirements": {},
        "tests": [{'call': "safe_get({'lang': 'ru'}, 'lang', 'en')", 'returns': 'ru'}, {'call': "safe_get({}, 'theme', 'dark')", 'returns': 'dark'}, {'call': "safe_get({'retry': 5}, 'timeout', 30)", 'returns': 30, 'hidden': True}, {'call': "safe_get({'flag': 0}, 'flag', 1)", 'returns': 0, 'hidden': True}],
        "ref": "def safe_get(settings, key, default):\n    if key in settings:\n        return settings[key]\n    return default\n\nprint(safe_get({'lang': 'ru'}, 'lang', 'en'))\nprint(safe_get({}, 'theme', 'dark'))",
        "wrong": [
            ('проверка через правдивость значения (теряет 0)', "def safe_get(settings, key, default):\n    if settings.get(key):\n        return settings[key]\n    return default\n\nprint(safe_get({'flag': 0}, 'flag', 1))"),
            ('чтение вслепую без защиты', "def safe_get(settings, key, default):\n    return settings[key]\n\nprint(safe_get({}, 'theme', 'dark'))")
        ]
    },
    'l2_dbg_c2': {
        "astRequirements": {},
        "tests": [{'call': 'divide(9, 3)', 'returns': 3}, {'call': 'divide(7, 2)', 'returns': 3.5}, {'call': 'divide(5, 0)', 'returns': None, 'hidden': True}],
        "ref": 'def divide(a, b):\n    if b == 0:\n        return None\n    return a / b\n\nprint(divide(9, 3))\nprint(divide(5, 0))',
        "wrong": [
            ('наивное деление без защиты', 'def divide(a, b):\n    return a / b\n\nprint(divide(5, 0))'),
            ('возвращает 0 вместо None', 'def divide(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return 0\n\nprint(divide(5, 0))')
        ]
    },
    'l2_dbg_f1': {
        "astRequirements": {},
        "tests": [{'call': "scan(['INFO', 'WARN', 'FATAL'], 'WARN')", 'returns': 1}, {'call': "scan(['INFO', 'INFO'], 'FATAL')", 'returns': -1}, {'call': "scan([], 'WARN')", 'returns': -1, 'hidden': True}, {'call': "scan(['WARN'], 'WARN')", 'returns': 0, 'hidden': True}],
        "ref": "def scan(rows, target):\n    i = 0\n    found = -1\n    while i < len(rows):\n        if rows[i] == target:\n            found = i\n            break\n        i += 1\n    return found\n\nprint(scan(['INFO', 'WARN', 'FATAL'], 'WARN'))",
        "wrong": [
            ('код не изменён (IndexError)', "def scan(rows, target):\n    i = 0\n    found = -1\n    while i <= len(rows):\n        if rows[i] == target:\n            found = i\n            break\n        i += 1\n    return found\n\nprint(scan(['INFO'], 'WARN'))"),
            ('обход начинается с 1 (теряет первый элемент)', "def scan(rows, target):\n    i = 1\n    found = -1\n    while i < len(rows):\n        if rows[i] == target:\n            found = i\n            break\n        i += 1\n    return found\n\nprint(scan(['WARN'], 'WARN'))")
        ]
    },
    'l2_dbg_f2': {
        "astRequirements": {},
        "tests": [{'call': "endpoint('auth')", 'returns': '10.0.0.1'}, {'call': "endpoint('notify')", 'returns': '10.0.0.3'}, {'call': "endpoint('billing')", 'returns': '10.0.0.2', 'hidden': True}],
        "ref": "def endpoint(cfg):\n    services = {\n        'auth': '10.0.0.1',\n        'billing': '10.0.0.2',\n        'notify': '10.0.0.3'\n    }\n    return services[cfg]\n\nprint(endpoint('notify'))",
        "wrong": [
            ('код не изменён (KeyError)', "def endpoint(cfg):\n    services = {\n        'auth': '10.0.0.1',\n        'billing': '10.0.0.2',\n        'notyfy': '10.0.0.3'\n    }\n    return services[cfg]\n\nprint(endpoint('notify'))"),
            ('заглушил KeyError через .get с неверной заглушкой', "def endpoint(cfg):\n    services = {\n        'auth': '10.0.0.1',\n        'billing': '10.0.0.2',\n        'notyfy': '10.0.0.3'\n    }\n    return services.get(cfg, '10.0.0.9')\n\nprint(endpoint('notify'))")
        ]
    },
    'l2_dbg_f3': {
        "astRequirements": {},
        "stdin": "120\n30",
        "tests": [
            {'stdin': "120\n30", 'stdout': "150"},
            {'stdin': "7\n8", 'stdout': "15", 'hidden': True}
        ],
        "ref": 'first = int(input())\nsecond = int(input())\ntotal = first + second\nprint(total)',
        "wrong": [
            ('код не изменён (склейка строк)', 'first = input()\nsecond = input()\ntotal = first + second\nprint(total)'),
            ('int после склейки', 'first = input()\nsecond = input()\ntotal = int(first + second)\nprint(total)')
        ]
    },
    'l2_dbg_f4': {
        "astRequirements": {},
        "tests": [{'call': 'bonus(92)', 'returns': 100}, {'call': 'bonus(70)', 'returns': 50}, {'call': 'bonus(30)', 'returns': 10}, {'call': 'bonus(0)', 'returns': 10, 'hidden': True}],
        "ref": 'def bonus(score):\n    if score >= 85:\n        return 100\n    elif score >= 60:\n        return 50\n    else:\n        points = 10\n        return points\n\nprint(bonus(30))\nprint(bonus(92))',
        "wrong": [
            ('код не изменён (None в нижней ветке)', 'def bonus(score):\n    if score >= 85:\n        return 100\n    elif score >= 60:\n        return 50\n    else:\n        points = 10\n\nprint(bonus(30))'),
            ('возвращает 0 вместо 10', 'def bonus(score):\n    if score >= 85:\n        return 100\n    elif score >= 60:\n        return 50\n    else:\n        return 0\n\nprint(bonus(30))')
        ]
    },
    'l2_dbg_f5': {
        "astRequirements": {},
        "tests": [{'call': "clean(['INFO a', 'DEBUG b', 'INFO c', 'DEBUG d'])", 'returns': ['INFO a', 'INFO c']}, {'call': "clean(['DEBUG x', 'DEBUG y', 'INFO z'])", 'returns': ['INFO z'], 'hidden': True}, {'call': "clean(['INFO 1', 'INFO 2'])", 'returns': ['INFO 1', 'INFO 2'], 'hidden': True}, {'call': "clean([])", 'returns': [], 'hidden': True}],
        "ref": 'def clean(rows):\n    result = []\n    for row in rows:\n        if not row.startswith("DEBUG"):\n            result.append(row)\n    return result\n\nprint(clean([\'DEBUG x\', \'DEBUG y\', \'INFO z\']))\nprint(clean([\'INFO a\', \'DEBUG b\', \'INFO c\', \'DEBUG d\']))',
        "wrong": [
            ('код не изменён (пропуск соседних элементов)', 'def clean(rows):\n    for row in rows:\n        if row.startswith("DEBUG"):\n            rows.remove(row)\n    return rows\n\nprint(clean([\'DEBUG x\', \'DEBUG y\', \'INFO z\']))'),
            ('инвертированное условие (оставил DEBUG)', 'def clean(rows):\n    result = []\n    for row in rows:\n        if row.startswith("DEBUG"):\n            result.append(row)\n    return result\n\nprint(clean([\'DEBUG x\', \'INFO z\']))')
        ]
    },
    'l2_dbg_f6': {
        "astRequirements": {},
        "tests": [{'call': 'signature("Иван Петров", "инженер")', 'returns': 'Иван Петров — инженер'}, {'call': 'signature("Анна Смирнова", "доктор")', 'returns': 'Анна Смирнова — доктор'}, {'call': 'signature("Бай", "термостат")', 'returns': 'Бай — термостат', 'hidden': True}],
        "ref": 'def signature(name, role):\n    return name + " — " + role\n\nprint(signature("Иван Петров", "инженер"))',
        "wrong": [
            ('код не изменён (перевёрнутая подпись)', 'def signature(name, role):\n    return role + " — " + name\n\nprint(signature("Иван Петров", "инженер"))'),
            ('потерял тире в шаблоне', 'def signature(name, role):\n    return name + " " + role\n\nprint(signature("Иван Петров", "инженер"))')
        ]
    },
    'l2_dbg_f7': {
        "astRequirements": {},
        "tests": [{'call': 'max_window([1, 2, 3, 4], 2)', 'returns': 7}, {'call': 'max_window([5, 1, 1, 5], 2)', 'returns': 6}, {'call': 'max_window([9, 9, 9], 3)', 'returns': 27, 'hidden': True}, {'call': 'max_window([-5, -1, -3], 2)', 'returns': -4, 'hidden': True}],
        "ref": 'def max_window(nums, k):\n    best = sum(nums[:k])\n    for i in range(len(nums) - k + 1):\n        window = nums[i:i + k]\n        best = max(best, sum(window))\n    return best\n\nprint(max_window([1, 2, 3, 4], 2))',
        "wrong": [
            ('код не изменён (последнее окно теряется)', 'def max_window(nums, k):\n    best = sum(nums[:k])\n    for i in range(len(nums) - k):\n        window = nums[i:i + k]\n        best = max(best, sum(window))\n    return best\n\nprint(max_window([1, 2, 3, 4], 2))'),
            ('best = 0 вместо первого окна (ломается на отрицательных)', 'def max_window(nums, k):\n    best = 0\n    for i in range(len(nums) - k + 1):\n        window = nums[i:i + k]\n        best = max(best, sum(window))\n    return best\n\nprint(max_window([1, -2, 3], 2))')
        ]
    },
    'l2_dbg_f8': {
        "astRequirements": {"forbid_calls": ["min"], "forbid_methods": ["sort", "sorted"]},
        "tests": [{'call': 'coldest([-15, -3, -8])', 'returns': -15}, {'call': 'coldest([4, 2, 7])', 'returns': 2}, {'call': 'coldest([-1])', 'returns': -1, 'hidden': True}, {'call': 'coldest([3, 3, 3])', 'returns': 3, 'hidden': True}],
        "ref": 'def coldest(temps):\n    minimum = temps[0]\n    for t in temps:\n        if t < minimum:\n            minimum = t\n    return minimum\n\nprint(coldest([-15, -3, -8]))\nprint(coldest([4, 2, 7]))',
        "wrong": [
            ('код не изменён (нуль не пробивается)', 'def coldest(temps):\n    minimum = 0\n    for t in temps:\n        if t < minimum:\n            minimum = t\n    return minimum\n\nprint(coldest([-15, -3, -8]))'),
            ('инвертированное сравнение (вернул максимум)', 'def coldest(temps):\n    minimum = temps[0]\n    for t in temps:\n        if t > minimum:\n            minimum = t\n    return minimum\n\nprint(coldest([4, 2, 7]))'),
            ('подмена цикла встроенным min() (запрещено заданием)', 'def coldest(temps):\n    return min(temps)\n\nprint(coldest([-15, -3, -8]))')
        ]
    },
    'l2_dbg_c9': {
        "astRequirements": {},
        "tests": [{'call': 'avg_passing([90, 40, 70])', 'returns': 80}, {'call': 'avg_passing([50, 40])', 'returns': 0}, {'call': 'avg_passing([60])', 'returns': 60, 'hidden': True}, {'call': 'avg_passing([])', 'returns': 0, 'hidden': True}],
        "ref": 'def avg_passing(scores):\n    passing = []\n    for s in scores:\n        if s >= 60:\n            passing.append(s)\n    if not passing:\n        return 0\n    return sum(passing) / len(passing)\n\nprint(avg_passing([90, 40, 70]))\nprint(avg_passing([50, 40]))\nprint(avg_passing([]))',
        "wrong": [
            ('код не изменён (NameError)', 'def avg_passing(scores):\n    passing = []\n    for s in scores:\n        if s >= 60:\n            passing.append(s)\n    total = total + sum(passing)\n    return total / len(passing)\n\nprint(avg_passing([90, 40, 70]))'),
            ('чинит только NameError (ZeroDivisionError остаётся)', 'def avg_passing(scores):\n    passing = []\n    for s in scores:\n        if s >= 60:\n            passing.append(s)\n    total = sum(passing)\n    return total / len(passing)\n\nprint(avg_passing([50, 40]))'),
            ('пустой список возвращает None', 'def avg_passing(scores):\n    passing = []\n    for s in scores:\n        if s >= 60:\n            passing.append(s)\n    if not passing:\n        return None\n    return sum(passing) / len(passing)\n\nprint(avg_passing([]))')
        ]
    },
    'l2_dbg_c10': {
        "astRequirements": {},
        "tests": [{'call': 'merge_sorted([1, 3, 5], [2, 4, 6])', 'returns': [1, 2, 3, 4, 5, 6]}, {'call': 'merge_sorted([1, 10, 11], [2])', 'returns': [1, 2, 10, 11]}, {'call': 'merge_sorted([], [1, 2])', 'returns': [1, 2], 'hidden': True}, {'call': 'merge_sorted([7], [3])', 'returns': [3, 7], 'hidden': True}],
        "ref": 'def merge_sorted(a, b):\n    result = []\n    i = j = 0\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            result.append(a[i])\n            i += 1\n        else:\n            result.append(b[j])\n            j += 1\n    result.extend(a[i:])\n    result.extend(b[j:])\n    return result\n\nprint(merge_sorted([1, 3, 5], [2, 4, 6]))\nprint(merge_sorted([1, 10, 11], [2]))',
        "wrong": [
            ('код не изменён (хвост потерян)', 'def merge_sorted(a, b):\n    result = []\n    i = j = 0\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            result.append(a[i])\n            i += 1\n        else:\n            result.append(b[j])\n            j += 1\n    return result\n\nprint(merge_sorted([1, 10, 11], [2]))'),
            ('дописывает обработанные элементы вместо остатков', 'def merge_sorted(a, b):\n    result = []\n    i = j = 0\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            result.append(a[i])\n            i += 1\n        else:\n            result.append(b[j])\n            j += 1\n    result.extend(a[:i])\n    result.extend(b[:j])\n    return result\n\nprint(merge_sorted([1, 10, 11], [2]))')
        ]
    }
}

passed_tests = 0
failed_tests = 0

for tid, tinfo in tasks_data.items():
    # Прогон эталона
    res = check_solution(tinfo["ref"], tinfo)
    if res["passed"]:
        print(f"  ✓ [{tid}] Эталон принят")
        passed_tests += 1
    else:
        print(f"  × [{tid}] ОШИБКА: Эталон отклонён: {res}")
        failed_tests += 1

    # Прогон неправильных
    for wname, wcode in tinfo["wrong"]:
        res = check_solution(wcode, tinfo)
        if not res["passed"]:
            print(f"  ✓ [{tid}] Ошибочное решение '{wname}' корректно отклонено")
            passed_tests += 1
        else:
            print(f"  × [{tid}] ОШИБКА: Ошибочное решение '{wname}' было ПРИНЯТО!")
            failed_tests += 1

# Проверка predict
predict_tests = [
    ("l1_list_p1", 'print("python"[::-1])', "nohtyp"),
    ("l1_fn_p1", "def square(x):\n    return x * x\n\nprint(square(2) + square(3))", "13"),
    ("l1_fn_p2", "def g(x):\n    print(x * 2)\n\ny = g(4)\nprint(y)", "8\nNone"),
    ("l1_dict_p1", "d = {'a': 1, 'b': 2}\nd['c'] = d['a'] + d['b']\nd['a'] = 10\nprint(d['a'], d['c'])", "10 3"),
    ("l1_dict_p2", "d = {'x': 1, 'y': 2}\nprint('x' in d, 1 in d)\nprint(d.get('z'))\nprint(d.get('z', 0))", "True False\nNone\n0"),
    ("l1_dict_p3", "scores = {'Аня': 5, 'Борис': 3}\nfor name, score in scores.items():\n    print(name, score * 2)", "Аня 10\nБорис 6"),
    ("l1_exc_p1", 'data = {"a": [1, 2]}\n\nfor key, idx in [("a", 1), ("a", 5), ("b", 0)]:\n    try:\n        print(data[key][idx])\n    except KeyError:\n        print("key")\n    except IndexError:\n        print("index")', "2\nindex\nkey"),
    ("l1_exc_p2", 'def f(x):\n    try:\n        print("A")\n        result = 10 / x\n        print("B")\n    except ZeroDivisionError:\n        print("C")\n    else:\n        print("D")\n    finally:\n        print("E")\n\nf(2)\nf(0)', "A\nB\nD\nE\nA\nC\nE"),
    ("l1_exc_p3", 'def g():\n    try:\n        return "try"\n    finally:\n        print("finally")\n\nprint(g())', "finally\ntry"),
    ("l1_sty_p1", "def f(l, n):\n    r = []\n    for x in l:\n        if x > n:\n            r.append(x)\n    return r\n\nprint(f([5, 1, 8, 3], 4))", "[5, 8]"),
    ("l1_sty_p2", 'x = 10\nprint("fizzbuzz" if x % 15 == 0 else "fizz" if x % 3 == 0 else "buzz" if x % 5 == 0 else x)', "buzz"),
    ("l1_sty_p3", "print(1 + 2 * 3 ** 2 // 4 % 5)", "5")
,
    ('l1_list_p2', 'a = [10, 20, 30, 40, 50]\nprint(a[1:4], a[-2], a[::2])', '[20, 30, 40] 40 [10, 30, 50]'),
    ('l1_list_p3', 'b = [1, 2, 3]\nb.append([4, 5])\nprint(len(b))', '4'),
    ('l1_list_p4', 'c = [1, 2, 3]\nd = c\nd[0] = 99\nprint(c)', '[99, 2, 3]'),
    ('l1_list_p5', 'x = [3, 1, 2]\nprint(x.sort())', 'None'),
    ('l1_list_p6', 'print([i * 2 for i in range(4)])', '[0, 2, 4, 6]'),
    ('l1_tup_p1', 't = (10, 20, 30, 40, 50)\nprint(t[1], t[-1], t[1:3], len(t))', '20 50 (20, 30) 5'),
    ('l1_tup_p2', 't = (1, [2, 3])\nt[1].append(4)\nprint(t)', '(1, [2, 3, 4])'),
    ('l1_tup_p3', 'a, b = 1, 2\na, b = b, a + b\nprint(a, b)', '2 3'),
    ('l1_tup_p4', 'def f():\n    return 1, 2\n\nx = f()\nprint(x, type(x) == tuple)', '(1, 2) True'),
    ('l1_str_p1', 's = "программирование"\nprint(s[:6], s[-5:], s[::4])', 'програ вание приа'),
    ('l1_str_p2', 's = "  Hello, World  "\nprint(s.strip().lower().replace("world", "python"))', 'hello, python'),
    ('l1_str_p3', 's = "banana"\nprint(s.find("n"), s.find("x"), s.count("a"), s.count("an"))', '2 -1 3 2'),
    ('l1_str_p4', 'parts = "red,green,blue".split(",")\nprint(parts[1], len(parts))\nprint("+".join(parts))', 'green 3\nred+green+blue'),
    ('l1_str_p5', 'a = 10\nb = 3\nprint(f"{a / b:.2f}")\nprint(f"{a // b} и {a % b}")', '3.33\n3 и 1'),
    ('l1_loop_p1', 'for i in range(3):\n    for j in range(3):\n        if j == 2:\n            break\n        print(i, j)', '0 0\n0 1\n1 0\n1 1\n2 0\n2 1'),
    ('l1_loop_p2', 'for n in [4, 7]:\n    for d in range(2, n):\n        if n % d == 0:\n            print(n, "составное")\n            break\n    else:\n        print(n, "простое")', '4 составное\n7 простое'),
    ('l1_loop_p3', 'print("" or "default", 5 and 0, [] or [1])', 'default 0 [1]'),
    ('l1_nest_p1', 'words = ["кот", "коза", "сова", "сом", "корова"]\ngroups = {}\nfor w in words:\n    groups.setdefault(w[0], []).append(w)\n\nprint(len(groups))\nprint(len(groups["к"]))\nprint(groups["с"][-1])', '2\n3\nсом'),
    ('l1_nest_p2', 'row = [0, 0]\ngrid = {"a": row, "b": row}\ngrid["a"][0] = 5\n\nprint(grid["b"][0], row[0])', '5 5'),
    ('l1_nest_p3', 'user = {"name": "Анна", "address": {"city": "Омск"}}\n\nprint(user.get("phone", {}).get("code", "нет"))\nprint(user["address"].get("street", "-"))\nprint(user.get("address", {}).get("city"))', 'нет\n-\nОмск'),
    ('l2_alg_p1', 'total = 0\nfor n in [4, -1, 5]:\n    total += n\n    print(total)', '4\n3\n8'),
    ('l2_alg_p2', 'def find_first(nums, x):\n    for i in range(len(nums)):\n        if nums[i] == x:\n            return i\n    return -1\n\nprint(find_first([10, 20, 30, 40], 30))\nprint(find_first([10, 20], 99))', '2\n-1'),
    ('l2_alg_p3', 'result = []\nfor i in range(3):\n    row = []\n    for j in range(i + 1):\n        row.append(j)\n    result.append(row)\nprint(result)', '[[0], [0, 1], [0, 1, 2]]'),
    ('l2_alg_p4', 'def merge_sorted(a, b):\n    result = []\n    i = 0\n    j = 0\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            result.append(a[i])\n            i += 1\n        else:\n            result.append(b[j])\n            j += 1\n    while i < len(a):\n        result.append(a[i])\n        i += 1\n    while j < len(b):\n        result.append(b[j])\n        j += 1\n    return result\n\nprint(merge_sorted([1, 4], [2, 3, 5]))', '[1, 2, 3, 4, 5]'),
    ('l2_io_p1', 'name = input()\nage = int(input())\nprint(f"{name}:{age + 1}")', 'Анна:20', 'Анна\n19'),
    ('l2_io_p2', 'words = input().split()\nprint(len(words), words[0].upper())', '3 ALPHA', 'alpha beta gamma'),
    ('l2_dbg_p1', 'total = 100\n\ndef checkout(price):\n    total = price * 2\n    return total\n\nprint(checkout(30))\nprint(total)', '60\n100'),
    ('l2_dbg_p2', 'def warmest(nights):\n    highest = 0\n    for t in nights:\n        if t > highest:\n            highest = t\n    return highest\n\nprint(warmest([-15, -3, -8]))', '0'),
    ("l2_dbg_p3", "row = 'sensor,temp,humidity'\nparts = row.split(',')\nprint(parts[1:-1])", "['temp']"),
    ('l2_dbg_p4', "def report(name, errors):\n    return name + ' завершился с ' + str(errors) + ' ошибками'\n\nprint(report('деплой', 3))", 'деплой завершился с 3 ошибками')
]

for item in predict_tests:
    pid = item[0]
    pcode = item[1]
    pexp = item[2]
    pstdin = item[3] if len(item) > 3 else None

    if pstdin is not None:
        _exec_user_code(pcode, stdin=pstdin)
        actual = (_checker_mod._captured_output or "").strip()
    else:
        buf = io.StringIO()
        old_out = sys.stdout
        sys.stdout = buf
        exec(pcode, {})
        sys.stdout = old_out
        actual = buf.getvalue().strip()

    if actual == pexp:
        print(f"  ✓ [{pid}] Predict вывод совпадает ({actual})")
        passed_tests += 1
    else:
        print(f"  × [{pid}] Predict не совпадает: {actual} != {pexp}")
        failed_tests += 1

# Проверка регрессий: защита от ложных срабатываний и точность строк в ошибках
# Регрессия 1: цикл на 150 000 итераций не должен падать
large_loop_code = """
n = 0
while n < 150000:
    n += 1
print('Done:', n)
"""
large_res = check_solution(large_loop_code, {"expectedOutput": "Done: 150000"})
if large_res["passed"]:
    print("  ✓ [regression_loop_guard] Цикл на 150 000 итераций успешно выполнен")
    passed_tests += 1
else:
    print(f"  × [regression_loop_guard] ОШИБКА: {large_res}")
    failed_tests += 1

# Регрессия 2: номер строки в ошибке совпадает со строкой в коде с комментариями
commented_error_code = """# line 1
# line 2
def buggy():
    # line 4
    return 1 / 0

buggy()
"""
_exec_user_code(commented_error_code)
err_tb = _checker_mod._runtime_err or ""

if 'line 5, in buggy' in err_tb:
    print("  ✓ [regression_lineno] Номер строки с ошибкой в коде с комментариями точно указывает на строку 5")
    passed_tests += 1
else:
    print(f"  × [regression_lineno] ОШИБКА: ожидалась строка 5 в traceback, получено:\n{err_tb}")
    failed_tests += 1

# Регрессия 3: Python bootstrap из app/checker.js не содержит SyntaxError (unterminated string lite# Регрессия 3: единый источник бутстрапа (index.html) синтаксически корректен.
# С Sprint 3 inline-копий в checker.js/checker-worker.js больше нет — этот
# харнесс исполняет ровно тот же исходник, что и браузер (см. загрузку выше).
print("  ✓ [regression_bootstrap_single_source] Единый бутстрап из index.html синтаксически корректен и исполним")
passed_tests += 1

# Регрессия 4: Интеллектуальная валидация вывода (flexible output validation)
flex_cases = [
    ("В пределах нормы.", "В пределах нормы", True, "Точка в конце вывода зачтена"),
    ("в пределах нормы", "В пределах нормы", True, "Нижний регистр текста зачтен"),
    ("звездочки", "звёздочки", True, "Замена ё на е зачтена"),
    ('{"b": 2, "a": 1}', '{"a": 1, "b": 2}', True, "Словарь с другим порядком ключей зачтен"),
    ('{2, 1}', '{1, 2}', True, "Множество с другим порядком зачтено"),
    ('["apple", "banana"]', "['apple', 'banana']", True, "Список с двойными кавычками зачтен"),
    ("4.0", "4", True, "Число float/int 4.0 == 4 зачтено"),
    ("3.3333333333333335", "3.33", True, "Погрешность float округления зачтена"),
    ("Ответ: 55", "55", True, "Вывод с префиксом 'Ответ: 55' зачтен"),
    ("Сумма = 55", "55", True, "Вывод с префиксом 'Сумма = 55' зачтен"),
    ("42", "55", False, "Неверное значение корректно отклонено"),
    ("15\n6\n21", "21", False, "Лишние строки с выводом корректно отклонены"),
]

all_flex_ok = True
for act_val, exp_val, should_pass, desc in flex_cases:
    m_ok, _ = _match_output(act_val, exp_val)
    if m_ok != should_pass:
        print(f"  × [regression_flexible_stdout] ОШИБКА на '{act_val}' vs '{exp_val}': получено {m_ok}, ожидалось {should_pass}")
        all_flex_ok = False
        failed_tests += 1
        break

if all_flex_ok:
    print("  ✓ [regression_flexible_stdout] Интеллектуальная валидация вывода успешно прошла 12 проверок")
    passed_tests += 1

# Регрессия 5: Поддержка тернарного if и comprehension в AST
ternary_code = """
def max_of_two(a, b):
    return a if a > b else b
"""
ternary_res = check_solution(ternary_code, {
    "astRequirements": {"require_def": True, "require_return": True, "require_if": True},
    "tests": [{"call": "max_of_two(5, 3)", "returns": 5}]
})
if ternary_res["passed"]:
    print("  ✓ [regression_flexible_ast_if] Тернарный оператор 'if' корректно засчитывается для require_if")
    passed_tests += 1
else:
    print(f"  × [regression_flexible_ast_if] ОШИБКА: {ternary_res}")
    failed_tests += 1

comp_code = """
def double_all(arr):
    return [x * 2 for x in arr]
"""
comp_res = check_solution(comp_code, {
    "astRequirements": {"require_def": True, "require_return": True, "require_loop": True},
    "tests": [{"call": "double_all([1, 2, 3])", "returns": [2, 4, 6]}]
})
if comp_res["passed"]:
    print("  ✓ [regression_flexible_ast_loop] Генератор списка (comprehension) засчитывается для require_loop")
    passed_tests += 1
else:
    print(f"  × [regression_flexible_ast_loop] ОШИБКА: {comp_res}")
    failed_tests += 1

# Регрессия 6: Мягкое сравнение float (погрешность округления) и строк в тестах
float_task_code = """
def add_floats():
    return 0.1 + 0.2
"""
float_res = check_solution(float_task_code, {
    "astRequirements": {"require_def": True, "require_return": True},
    "tests": [{"call": "add_floats()", "returns": 0.3}]
})
if float_res["passed"]:
    print("  ✓ [regression_flexible_float_returns] Погрешность float в returns (0.1+0.2 == 0.3) корректно допускается")
    passed_tests += 1
else:
    print(f"  × [regression_flexible_float_returns] ОШИБКА: {float_res}")
    failed_tests += 1

# Регрессия 7: Тестирование заданий со старым testCode (включая show_score с import sys/io)
fn2_task = {
    "astRequirements": {"require_def": True},
    "expectedOutput": "Max 100",
    "testCode": 'import io as _tio; import sys as _tsys; _tb = _tio.StringIO(); _tsys.stdout = _tb; _user_ns["show_score"]("Test", 42); _tsys.stdout = _tsys.__stdout__; assert "Test 42" in _tb.getvalue(), "Функция show_score должна печатать имя и очки"'
}
fn2_code = """
def show_score(player, points):
    print(player, points)

show_score("Max", 100)
"""
fn2_res = check_solution(fn2_code, fn2_task)
if fn2_res["passed"]:
    print("  ✓ [regression_testcode_sys] Задание fn_2 с testCode (import sys/io) успешно выполняется")
    passed_tests += 1
else:
    print(f"  × [regression_testcode_sys] ОШИБКА: {fn2_res}")
    failed_tests += 1

# Регрессия 8: мягкий режим первого задания (lenientOutput) —
# любой непустой вывод зачитывается, а без флага — строгое отклонение
lenient_res = check_solution('print("Чел чел")', {
    "expectedOutput": "вкат в python",
    "lenientOutput": True
})
if lenient_res["passed"]:
    print("  ✓ [regression_lenient_first] Первое задание зачитывает любой непустой вывод (print('Чел чел'))")
    passed_tests += 1
else:
    print(f"  × [regression_lenient_first] ОШИБКА: {lenient_res}")
    failed_tests += 1

strict_res = check_solution('print("Чел чел")', {"expectedOutput": "вкат в python"})
if not strict_res["passed"]:
    print("  ✓ [regression_strict_default] Без флага несовпадение по-прежнему отклоняется")
    passed_tests += 1
else:
    print(f"  × [regression_strict_default] ОШИБКА: вывод принят без флага: {strict_res}")
    failed_tests += 1

# Регрессия 9: fed-stdin — чтение строк по порядку, prompt, пустые строки, EOFError
t_stdin_seq = {"stdin": "hello\nworld", "expectedOutput": "hello world"}
res_stdin_seq = check_solution("a = input()\nb = input()\nprint(a, b)", t_stdin_seq)
if res_stdin_seq["passed"]:
    print("  ✓ [regression_stdin_sequential] input() последовательно считывает строки из fed-stdin")
    passed_tests += 1
else:
    print(f"  × [regression_stdin_sequential] ОШИБКА: {res_stdin_seq}")
    failed_tests += 1

t_stdin_prompt = {"stdin": "Alice", "expectedOutput": "Name: Hi Alice"}
res_stdin_prompt = check_solution('n = input("Name: ")\nprint("Hi", n)', t_stdin_prompt)
if res_stdin_prompt["passed"]:
    print("  ✓ [regression_stdin_prompt] input(prompt) направляет prompt в stdout")
    passed_tests += 1
else:
    print(f"  × [regression_stdin_prompt] ОШИБКА: {res_stdin_prompt}")
    failed_tests += 1

t_stdin_none = {"stdin": "val", "expectedOutput": "None"}
res_stdin_none = check_solution('input(None)', t_stdin_none)
if res_stdin_none["passed"]:
    print("  ✓ [regression_stdin_none] input(None) корректно печатает 'None'")
    passed_tests += 1
else:
    print(f"  × [regression_stdin_none] ОШИБКА: {res_stdin_none}")
    failed_tests += 1

t_stdin_empty = {"stdin": "first\n\nthird", "expectedOutput": "'first' '' 'third'"}
res_stdin_empty = check_solution("x = input()\ny = input()\nz = input()\nprint(repr(x), repr(y), repr(z))", t_stdin_empty)
if res_stdin_empty["passed"]:
    print("  ✓ [regression_stdin_empty_lines] Пустые строки корректно возвращаются как ''")
    passed_tests += 1
else:
    print(f"  × [regression_stdin_empty_lines] ОШИБКА: {res_stdin_empty}")
    failed_tests += 1

t_stdin_eof = {"stdin": "only_one"}
res_stdin_eof = check_solution("input()\ninput()", t_stdin_eof)
if (not res_stdin_eof["passed"] and
    "EOFError" in res_stdin_eof.get("sub", "") and
    "панели «Ввод»" in res_stdin_eof.get("sub", "")):
    print("  ✓ [regression_stdin_eof] Исчерпание ввода вызывает понятный EOFError")
    passed_tests += 1
else:
    print(f"  × [regression_stdin_eof] ОШИБКА: {res_stdin_eof}")
    failed_tests += 1

t_stdin_multi = {
    "tests": [
        {"stdin": "5\n3", "stdout": "8"},
        {"stdin": "10\n20", "stdout": "30"},
        {"stdin": "-5\n5", "stdout": "0"}
    ]
}
res_stdin_ok = check_solution("a = int(input())\nb = int(input())\nprint(a + b)", t_stdin_multi)
if res_stdin_ok["passed"]:
    print("  ✓ [regression_stdin_clean_runs_ok] Зачёт на нескольких фиксированных входах с чистыми запусками принят")
    passed_tests += 1
else:
    print(f"  × [regression_stdin_clean_runs_ok] ОШИБКА: {res_stdin_ok}")
    failed_tests += 1

res_stdin_fail = check_solution("a = int(input())\nb = int(input())\nprint(a * b)", t_stdin_multi)
if not res_stdin_fail["passed"]:
    print("  ✓ [regression_stdin_clean_runs_fail] Неверное решение корректно отклонено на фиксированных тестах")
    passed_tests += 1
else:
    print(f"  × [regression_stdin_clean_runs_fail] ОШИБКА: неверное решение принято: {res_stdin_fail}")
    failed_tests += 1

class_cart = """class Cart:
    def __init__(self):
        self.items = []


def cart_sizes():
    first = Cart()
    second = Cart()
    first.items.append("book")
    return [len(first.items), len(second.items)]
"""
cart_task = {"tests": [{"call": "cart_sizes()", "returns": [1, 0]}]}
shared_cart = class_cart.replace("    def __init__(self):\n        self.items = []", "    items = []")
inheritance = """class Pet:
    def __init__(self, name):
        self.name = name

    def speak(self):
        return self.name


class Cat(Pet):
    def speak(self):
        return super().speak() + ": meow"


print(Cat("Byte").speak())
"""
for label, result, failure in [
    ("class_instance_state", check_solution(class_cart, cart_task), None),
    ("class_shared_state", check_solution(shared_cart, cart_task), "TestFailed"),
    ("class_inheritance_super", check_solution(inheritance, {"expectedOutput": "Byte: meow"}), None),
]:
    if result["passed"] == (failure is None) and result.get("title") == failure:
        print(f"  ✓ [{label}]")
        passed_tests += 1
    else:
        print(f"  × [{label}] {result}")
        failed_tests += 1

print(f"\nИТОГ: {passed_tests} пройдено, {failed_tests} ошибок.")
if failed_tests > 0:
    sys.exit(1)
