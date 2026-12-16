"""
Автономная проверка логики чекера, структуры курса, эталонов и неправильных решений.
Запуск: python dev/run_tests.py

С Sprint 3 харнесс исполняет ТОТ ЖЕ Python-бутстрап, что и браузер: источник
извлекается из index.html (script#vkat-checker-python) — единого для in-thread
fallback, воркера и этого харнесса (устранение тройного дублирования).
"""

import ast
import io
import json
import os
import re
import subprocess
import sys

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

BOOTSTRAP_SRC = load_checker_bootstrap()
ast.parse(BOOTSTRAP_SRC)  # боевой Python обязан быть синтаксически корректным

_checker_ns = {'__name__': '_vkat_bootstrap'}
exec(compile(BOOTSTRAP_SRC, '<checker-bootstrap>', 'exec'), _checker_ns)
_checker_mod = _checker_ns['_checker_mod']
analyze_ast = _checker_ns['analyze_ast']
_match_output = _checker_ns['_match_output']
_exec_user_code = _checker_ns['_exec_user_code']
_run_task_tests = _checker_ns['_run_task_tests']


def load_course_tasks():
    """Читает условия курса из манифеста через Node.js."""
    try:
        dump = subprocess.run(
            ["node", os.path.join(ROOT, "dev", "dump_tasks.js"), "--include-predict"],
            check=True, capture_output=True, encoding="utf-8"
        )
    except FileNotFoundError:
        sys.exit("Для чтения заданий курса нужен Node.js. Команда node отсутствует в PATH.")
    except subprocess.CalledProcessError as error:
        sys.exit(f"Не удалось загрузить задания курса через dev/dump_tasks.js:\n{error.stderr.strip()}")

    tasks = json.loads(dump.stdout)
    by_id = {task["id"]: task for task in tasks}
    if not by_id or len(tasks) != len(by_id):
        sys.exit("Дамп курса пуст или содержит повторяющиеся ID заданий.")
    return by_id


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
        matched, _tip = _match_output(out, task["expectedOutput"], bool(task.get("strictOutput")))
        if not matched and task.get("lenientOutput") and out.strip():
            # Мягкий режим: любой непустой вывод зачитывается (зеркало checker).
            matched = True
        if not matched:
            norm_out = "\n".join([l.rstrip() for l in out.replace("\r\n", "\n").split("\n")]).strip()
            norm_exp = "\n".join([l.rstrip() for l in task["expectedOutput"].replace("\r\n", "\n").split("\n")]).strip()
            return {"passed": False, "title": "OutputMismatch", "sub": f"Expected: {norm_exp}, got: {norm_out}"}

    if task.get("tests"):
        test_res = json.loads(_run_task_tests(json.dumps(task["tests"]), user_code=user_code,
                                              strict=bool(task.get("strictOutput"))))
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

# Эталоны и неверные решения по ID задания. Условия и критерии берутся из курса.
code_fixtures = {
    "l1_fn_c1": {
        "ref": "def double(x):\n    return x * 2\n\nprint(double(7))\nprint(double(double(3)))",
        "wrong": [
            ("print вместо return", "def double(x):\n    print(x * 2)\n\ndouble(7)"),
            ("умножает на 3", "def double(x):\n    return x * 3\n\nprint(double(7))")
        ]
    },
    "l1_fn_f1": {
        "ref": "def triple(x):\n    return x * 3\n\nprint(triple(5) + triple(2))",
        "wrong": [
            ("код не изменён", "def triple(x):\n    print(x * 3)\n\nprint(triple(5) + triple(2))"),
            ("и print, и return", "def triple(x):\n    print(x * 3)\n    return x * 3\n\nprint(triple(5) + triple(2))")
        ]
    },
    "l1_fn_c2": {
        "ref": "def draw_line(n):\n    print('*' * n)\n\ndraw_line(5)\ndraw_line(12)",
        "wrong": [
            ("return вместо print", "def draw_line(n):\n    return '*' * n\n\ndraw_line(5)"),
            ("всегда пять звёздочек", "def draw_line(n):\n    print('*' * 5)\n\ndraw_line(5)")
        ]
    },
    "l1_fn_c3": {
        "ref": "def is_even(n):\n    return n % 2 == 0\n\nprint(is_even(4))\nprint(is_even(7))\nprint(is_even(0))",
        "wrong": [
            ("возвращает остаток, а не bool", "def is_even(n):\n    return n % 2"),
            ("print вместо return", "def is_even(n):\n    print(n % 2 == 0)"),
            ("перепутано условие", "def is_even(n):\n    return n % 2 == 1")
        ]
    },
    "l1_fn_c4": {
        "ref": "def max_of_two(a, b):\n    if a > b:\n        return a\n    return b\n\nprint(max_of_two(3, 5))",
        "wrong": [
            ("использует max()", "def max_of_two(a, b):\n    if a > b:\n        return max(a, b)\n    return b"),
            ("забыт второй return", "def max_of_two(a, b):\n    if a > b:\n        return a"),
            ("всегда первое", "def max_of_two(a, b):\n    if a > 0:\n        return a\n    return a")
        ]
    },
    "l1_fn_c5": {
        "ref": "def rectangle(w, h, symbol='#'):\n    for _ in range(h):\n        print(symbol * w)\n\nrectangle(5, 3)\nrectangle(4, 2, '@')",
        "wrong": [
            ("нет значения по умолчанию", "def rectangle(w, h, symbol):\n    for _ in range(h):\n        print(symbol * w)"),
            ("игнорирует symbol", "def rectangle(w, h, symbol='#'):\n    for _ in range(h):\n        print('#' * w)")
        ]
    },
    "l1_fn_c6": {
        "ref": "def count_vowels(text):\n    count = 0\n    for ch in text.lower():\n        if ch in 'аеёиоуыэюя':\n            count += 1\n    return count\n\nprint(count_vowels('программирование'))",
        "wrong": [
            ("без ё", "def count_vowels(text):\n    count = 0\n    for ch in text.lower():\n        if ch in 'аеиоуыэюя':\n            count += 1\n    return count"),
            ("без lower()", "def count_vowels(text):\n    count = 0\n    for ch in text:\n        if ch in 'аеёиоуыэюя':\n            count += 1\n    return count"),
            ("print вместо return", "def count_vowels(text):\n    count = 0\n    for ch in text.lower():\n        if ch in 'аеёиоуыэюя':\n            count += 1\n    print(count)")
        ]
    },
    "l1_fn_c7": {
        "ref": "def draw_line(n):\n    print('*' * n)\n\ndef triangle(n):\n    for i in range(1, n + 1):\n        draw_line(i)\n\ntriangle(4)",
        "wrong": [
            ("не использует draw_line", "def draw_line(n):\n    print('*' * n)\n\ndef triangle(n):\n    for i in range(1, n + 1):\n        print('*' * i)"),
            ("сдвиг на единицу", "def draw_line(n):\n    print('*' * n)\n\ndef triangle(n):\n    for i in range(n):\n        draw_line(i)")
        ]
    },
    "l1_fn_c8": {
        "ref": "def calc(a, b, op):\n    if op == '+':\n        return a + b\n    if op == '-':\n        return a - b\n    if op == '*':\n        return a * b\n    if op == '/':\n        if b == 0:\n            return 'Делить на ноль нельзя'\n        return a / b",
        "wrong": [
            ("нет проверки деления на ноль", "def calc(a, b, op):\n    if op == '+':\n        return a + b\n    if op == '-':\n        return a - b\n    if op == '*':\n        return a * b\n    if op == '/':\n        return a / b"),
            ("print вместо return", "def calc(a, b, op):\n    if op == '+':\n        print(a + b)")
        ]
    },
    "l1_dict_c1": {
        "ref": "def get_price(prices, name):\n    return prices.get(name, 0)\n\nmenu = {'чай': 100, 'кофе': 150}\nprint(get_price(menu, 'чай'))\nprint(get_price(menu, 'сок'))",
        "wrong": [
            ("квадратные скобки без get", "def get_price(prices, name):\n    return prices[name]"),
            ("print вместо return", "def get_price(prices, name):\n    print(prices.get(name, 0))")
        ]
    },
    "l1_dict_f1": {
        "ref": "def add_item(stock, name, count):\n    stock[name] = stock.get(name, 0) + count\n    return stock[name]\n\nstock = {'яблоки': 5}\nprint(add_item(stock, 'яблоки', 2))\nprint(add_item(stock, 'груши', 3))",
        "wrong": [
            ("код не изменён", "def add_item(stock, name, count):\n    stock[name] += count\n    return stock[name]\n\nstock = {'яблоки': 5}\nprint(add_item(stock, 'яблоки', 2))\nprint(add_item(stock, 'груши', 3))"),
            ("не возвращает значение", "def add_item(stock, name, count):\n    stock[name] = stock.get(name, 0) + count\n\nstock = {'яблоки': 5}\nprint(add_item(stock, 'яблоки', 2))\nprint(add_item(stock, 'груши', 3))")
        ]
    },
    "l1_dict_c2": {
        "ref": "def count_chars(text):\n    result = {}\n    for ch in text:\n        result[ch] = result.get(ch, 0) + 1\n    return result\n\nprint(count_chars('abca'))",
        "wrong": [
            ("использует Counter", "def count_chars(text):\n    return dict(Counter(text))"),
            ("всегда 1", "def count_chars(text):\n    result = {}\n    for ch in text:\n        result[ch] = 1\n    return result")
        ]
    },
    "l1_dict_c3": {
        "ref": "def total_price(prices, cart):\n    total = 0\n    for name, qty in cart.items():\n        total += prices[name] * qty\n    return total\n\nprint(total_price({'чай': 100, 'кофе': 150}, {'чай': 2, 'кофе': 1}))",
        "wrong": [
            ("без умножения на количество", "def total_price(prices, cart):\n    total = 0\n    for name in cart:\n        total += prices[name]\n    return total"),
            ("print вместо return", "def total_price(prices, cart):\n    total = 0\n    for name, qty in cart.items():\n        total += prices[name] * qty\n    print(total)")
        ]
    },
    "l1_dict_c4": {
        "ref": "def group_by_length(words):\n    result = {}\n    for word in words:\n        n = len(word)\n        if n not in result:\n            result[n] = []\n        result[n].append(word)\n    return result\n\nprint(group_by_length(['a', 'bb', 'c']))",
        "wrong": [
            ("перезаписывает вместо append", "def group_by_length(words):\n    result = {}\n    for word in words:\n        result[len(word)] = [word]\n    return result"),
            ("возвращает число слов", "def group_by_length(words):\n    return len(words)")
        ]
    },
    "l1_exc_f1": {
        "ref": "def to_number(text):\n    try:\n        return int(text)\n    except ValueError:\n        return 0",
        "wrong": [
            ("код не изменён", "def to_number(text):\n    try:\n        return int(text)\n    except ZeroDivisionError:\n        return 0")
        ]
    },
    "l1_exc_c1": {
        "ref": "def safe_int(text, default=0):\n    try:\n        return int(text)\n    except ValueError:\n        return default",
        "wrong": [
            ("без try", "def safe_int(text, default=0):\n    return int(text)"),
            ("использует isdigit", "def safe_int(text, default=0):\n    try:\n        if text.isdigit():\n            return int(text)\n        return default\n    except ValueError:\n        return default")
        ]
    },
    "l1_exc_c2": {
        "ref": "def safe_divide(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None",
        "wrong": [
            ("без try", "def safe_divide(a, b):\n    if b == 0:\n        return None\n    return a / b")
        ]
    },
    "l1_exc_c3": {
        "ref": "def read_value(data, key, index):\n    try:\n        return data[key][index]\n    except KeyError:\n        return 'нет ключа'\n    except IndexError:\n        return 'нет элемента'",
        "wrong": [
            ("перепутаны сообщения", "def read_value(data, key, index):\n    try:\n        return data[key][index]\n    except KeyError:\n        return 'нет элемента'\n    except IndexError:\n        return 'нет ключа'")
        ]
    },
    "l1_exc_c4": {
        "ref": "def sum_valid(items):\n    total = 0\n    for item in items:\n        try:\n            total += int(item)\n        except ValueError:\n            continue\n    return total",
        "wrong": [
            ("без try", "def sum_valid(items):\n    total = 0\n    for item in items:\n        total += int(item)\n    return total")
        ]
    },
    "l1_exc_c5": {
        "ref": "def validate_age(age):\n    if age < 0 or age > 150:\n        raise ValueError('Недопустимый возраст')\n    return age\n\ndef is_valid_age(age):\n    try:\n        validate_age(age)\n    except ValueError:\n        return False\n    return True",
        "wrong": [
            ("без raise", "def validate_age(age):\n    return age\n\ndef is_valid_age(age):\n    try:\n        validate_age(age)\n    except ValueError:\n        return False\n    return True")
        ]
    },
    "l1_exc_f2": {
        "ref": "def describe(data, key):\n    try:\n        return data[key]\n    except KeyError:\n        return 'нет ключа'\n    except Exception:\n        return 'ошибка'",
        "wrong": [
            ("код не изменён", "def describe(data, key):\n    try:\n        return data[key]\n    except Exception:\n        return 'ошибка'\n    except KeyError:\n        return 'нет ключа'")
        ]
    },
    "l1_exc_c6": {
        "ref": "def parse_log(text):\n    steps = ['start']\n    try:\n        int(text)\n    except ValueError:\n        steps.append('error')\n    else:\n        steps.append('ok')\n    finally:\n        steps.append('done')\n    return steps",
        "wrong": [
            ("код не изменён", "# Напиши функцию parse_log(text) с блоками try / except / else / finally\n")
        ]
    },
    "l1_exc_c7": {
        "ref": "def average_of_valid(text):\n    numbers = []\n    for part in text.split(','):\n        try:\n            numbers.append(int(part.strip()))\n        except ValueError:\n            continue\n    try:\n        return sum(numbers) / len(numbers)\n    except ZeroDivisionError:\n        return None",
        "wrong": [
            ("код не изменён", "# Напиши функцию average_of_valid(text)\n"),
            ("запрещённый isdigit", "def average_of_valid(text):\n    numbers = []\n    for part in text.split(','):\n        part = part.strip()\n        if part.isdigit():\n            numbers.append(int(part))\n    if not numbers:\n        return None\n    return sum(numbers) / len(numbers)")
        ]
    },
    "l1_sty_f1": {
        "ref": "total_sum = 0\nfor price in [10, 20, 30]:\n    total_sum += price\n\ndef total(prices):\n    return sum(prices)",
        "wrong": [
            ("затенённая sum не исправлена", "sum = 0\nfor price in [10, 20, 30]:\n    sum += price\n\ndef total(prices):\n    return sum(prices)")
        ]
    },
    "l1_sty_c1": {
        "ref": "def ticket_price(age):\n    if age < 0:\n        return None\n    if age < 7:\n        return 0\n    if age < 18:\n        return 200\n    if age >= 65:\n        return 150\n    return 400",
        "wrong": [
            ("неверная граница возраста", "def ticket_price(age):\n    if age < 0:\n        return None\n    if age <= 7:\n        return 0\n    if age < 18:\n        return 200\n    if age >= 65:\n        return 150\n    return 400")
        ]
    },
    "l1_sty_c2": {
        "ref": "def line_total(name, price, quantity):\n    return f'{name}: {price * quantity} руб.'\n\nfor name, price, qty in [('Яблоко', 50, 3), ('Хлеб', 40, 2), ('Молоко', 90, 1)]:\n    print(line_total(name, price, qty))",
        "wrong": [
            ("нет 'руб.'", "def line_total(name, price, quantity):\n    return f'{name}: {price * quantity}'")
        ]
    },
    "l1_sty_c3": {
        "ref": "def is_leap_year(year):\n    if year % 400 == 0:\n        return True\n    if year % 100 == 0:\n        return False\n    return year % 4 == 0",
        "wrong": [
            ("без исключения на 100", "def is_leap_year(year):\n    return year % 4 == 0")
        ]
    },
    "l1_sty_f2": {
        "ref": "def to_int(text):\n    try:\n        return int(text)\n    except ValueError:\n        return 0",
        "wrong": [
            ("опечатка txt не исправлена", "def to_int(text):\n    try:\n        return int(txt)\n    except:\n        return 0")
        ]
    },
    "l1_sty_c4": {
        "ref": "def add_bonus(scores):\n    return [s + 10 for s in scores]",
        "wrong": [
            ("мутирует исходный список", "def add_bonus(scores):\n    for i in range(len(scores)):\n        scores[i] += 10\n    return scores")
        ]
    }
,
    'l1_list_c1': {
        "ref": 'grades = [4, 5, 3, 5, 4, 2, 5]\n\nprint(len(grades), sum(grades) / len(grades), max(grades), grades.count(5))',
        "wrong": [('код не изменён', 'grades = [4, 5, 3, 5, 4, 2, 5]\n\n# Выведи: количество, среднее, максимум, число пятёрок')]
    },
    'l1_list_c2': {
        "ref": 'def reverse_list(a):\n    return a[::-1]\n\nprint(reverse_list([1, 2, 3, 4]))',
        "wrong": [('код не изменён', '# Напиши функцию reverse_list(a) без метода reverse()')]
    },
    'l1_list_c3': {
        "ref": 'def even_odd(nums):\n    evens = []\n    odds = []\n    for x in nums:\n        if x % 2 == 0:\n            evens.append(x)\n        else:\n            odds.append(x)\n    return evens, odds\n\nprint(even_odd(list(range(1, 21))))',
        "wrong": [('код не изменён', '# Напиши функцию even_odd(nums)')]
    },
    'l1_list_c4': {
        "ref": 'def desc_and_sum(line):\n    nums = [int(x) for x in line.split()]\n    return sorted(nums, reverse=True), sum(nums)\n\nprint(desc_and_sum("3 1 2"))',
        "wrong": [('код не изменён', '# Напиши функцию desc_and_sum(line)')]
    },
    'l1_list_c5': {
        "ref": 'def unique_ordered(items):\n    result = []\n    for x in items:\n        if x not in result:\n            result.append(x)\n    return result\n\nprint(unique_ordered([1, 2, 2, 3, 1, 4, 3]))',
        "wrong": [('код не изменён', '# Напиши функцию unique_ordered(items)')]
    },
    'l1_list_c6': {
        "ref": 'def second_max(nums):\n    unique = list(set(nums))\n    first = max(unique)\n    unique.remove(first)\n    return max(unique)\n\nprint(second_max([4, 9, 1, 9, 7]))',
        "wrong": [('код не изменён', '# Напиши функцию second_max(nums) без sort() и sorted()')]
    },
    'l1_list_c7': {
        "ref": 'def shift_right(a, k):\n    k = k % len(a)\n    return a[-k:] + a[:-k]\n\nprint(shift_right([1, 2, 3, 4, 5], 2))',
        "wrong": [('код не изменён', '# Напиши функцию shift_right(a, k)')]
    },
    'l1_list_c8': {
        "ref": 'def long_words_upper(text):\n    return [w.upper() for w in text.split() if len(w) > 3]\n\nprint(long_words_upper("Python это очень удобный язык для новичков"))',
        "wrong": [('код не изменён', '# Напиши функцию long_words_upper(text)')]
    },
    'l1_list_c9': {
        "ref": 'table = [[i * j for j in range(1, 6)] for i in range(1, 6)]\nfor row in table:\n    print(row)',
        "wrong": [('код не изменён', '# Создай таблицу умножения 5x5 и выведи её построчно')]
    },
    'l1_list_f1': {
        "ref": 'board = [["."] * 3 for _ in range(3)]\nboard[1][1] = "X"\nprint(board)',
        "wrong": [('код не изменён', 'board = [["."] * 3] * 3\nboard[1][1] = "X"\nprint(board)')]
    },
    'l1_list_c10': {
        "ref": 'def longest_words(words):\n    max_len = 0\n    for w in words:\n        if len(w) > max_len:\n            max_len = len(w)\n    return [w for w in words if len(w) == max_len]\n\nprint(longest_words(["кот", "собака", "лиса"]))',
        "wrong": [('код не изменён', '# Напиши функцию longest_words(words)')]
    },
    'l1_list_c11': {
        "ref": 'def transpose(m):\n    result = [[0] * 3 for _ in range(3)]\n    for i in range(3):\n        for j in range(3):\n            result[j][i] = m[i][j]\n    return result\n\nprint(transpose([[1, 2, 3], [4, 5, 6], [7, 8, 9]]))',
        "wrong": [('код не изменён', '# Напиши функцию transpose(m) для матрицы 3x3')]
    },
    'l1_tup_f1': {
        "ref": 'def move(point, dx, dy):\n    x, y = point\n    return (x + dx, y + dy)\n\nprint(move((1, 2), 3, 4))',
        "wrong": [('код не изменён', 'def move(point, dx, dy):\n    point[0] += dx\n    point[1] += dy\n    return point\n\nprint(move((1, 2), 3, 4))')]
    },
    'l1_tup_c1': {
        "ref": 'def min_max(nums):\n    return min(nums), max(nums)\n\nprint(min_max([3, 1, 4]))',
        "wrong": [('код не изменён', '# Напиши функцию min_max(nums)')]
    },
    'l1_tup_c2': {
        "ref": 'def swap_pair(pair):\n    a, b = pair\n    return b, a\n\nprint(swap_pair((1, 2)))',
        "wrong": [('код не изменён', '# Напиши функцию swap_pair(pair)')]
    },
    'l1_tup_c3': {
        "ref": 'def split_pairs(pairs):\n    names = []\n    scores = []\n    for name, score in pairs:\n        names.append(name)\n        scores.append(score)\n    return names, scores\n\nprint(split_pairs([("Аня", 5), ("Борис", 3)]))',
        "wrong": [('код не изменён', '# Напиши функцию split_pairs(pairs)')]
    },
    'l1_tup_c4': {
        "ref": 'def best_player(records):\n    best_name, best_score = records[0]\n    for name, score in records:\n        if score > best_score:\n            best_name = name\n            best_score = score\n    return best_name\n\nprint(best_player([("Аня", 5), ("Борис", 7), ("Вера", 6)]))',
        "wrong": [('код не изменён', '# Напиши функцию best_player(records)')]
    },
    'l1_tup_c5': {
        "ref": 'def count_pairs(pairs):\n    result = {}\n    for p in pairs:\n        result[p] = result.get(p, 0) + 1\n    return result\n\nprint(count_pairs([(1, 2), (1, 2), (2, 1)]))',
        "wrong": [('код не изменён', '# Напиши функцию count_pairs(pairs)')]
    },
    'l1_tup_c6': {
        "ref": 'def closest_to_origin(points):\n    best = points[0]\n    best_d = best[0] ** 2 + best[1] ** 2\n    for x, y in points:\n        d = x * x + y * y\n        if d < best_d:\n            best = (x, y)\n            best_d = d\n    return best\n\nprint(closest_to_origin([(3, 4), (1, 1), (5, 0)]))',
        "wrong": [('код не изменён', '# Напиши функцию closest_to_origin(points)')]
    },
    'l1_str_c1': {
        "ref": 'def clean_name(text):\n    return text.strip().capitalize()\n\nprint(clean_name("  аНЯ  "))',
        "wrong": [('код не изменён', '# Напиши функцию clean_name(text)')]
    },
    'l1_str_c2': {
        "ref": 'def is_palindrome(text):\n    t = text.lower()\n    return t == t[::-1]\n\nprint(is_palindrome("Level"))\nprint(is_palindrome("abc"))',
        "wrong": [('код не изменён', '# Напиши функцию is_palindrome(text)')]
    },
    'l1_str_c3': {
        "ref": 'def mask_card(number):\n    return "****" + number[-4:]\n\nprint(mask_card("1234567890123456"))',
        "wrong": [('код не изменён', '# Напиши функцию mask_card(number)')]
    },
    'l1_str_c4': {
        "ref": 'def normalize_spaces(text):\n    return " ".join(text.split())\n\nprint(normalize_spaces("  привет   мир "))',
        "wrong": [('код не изменён', '# Напиши функцию normalize_spaces(text)')]
    },
    'l1_str_c5': {
        "ref": 'def initials(full_name):\n    result = ""\n    for word in full_name.split():\n        result += word[0].upper() + "."\n    return result\n\nprint(initials("Иван Петров"))',
        "wrong": [('код не изменён', '# Напиши функцию initials(full_name)')]
    },
    'l1_str_c6': {
        "ref": 'def format_price(name, price):\n    return f"{name}: {price:.2f} руб."\n\nprint(format_price("Чай", 100.5))',
        "wrong": [('код не изменён', '# Напиши функцию format_price(name, price)')]
    },
    'l1_str_f1': {
        "ref": 'def describe(name, age):\n    return f"{name} - {age} лет"\n\nprint(describe("Аня", 17))',
        "wrong": [('код не изменён', 'def describe(name, age):\n    return name + " - " + age + " лет"\n\nprint(describe("Аня", 17))')]
    },
    'l1_str_c7': {
        "ref": 'def compress(text):\n    if text == "":\n        return ""\n    result = ""\n    current = text[0]\n    count = 1\n    for ch in text[1:]:\n        if ch == current:\n            count += 1\n        else:\n            result += current + str(count)\n            current = ch\n            count = 1\n    result += current + str(count)\n    return result\n\nprint(compress("aaabbc"))',
        "wrong": [('код не изменён', '# Напиши функцию compress(text)')]
    },
    'l1_str_c8': {
        "ref": 'def is_anagram(a, b):\n    return sorted(a.lower()) == sorted(b.lower())\n\nprint(is_anagram("Лес", "сел"))',
        "wrong": [('код не изменён', '# Напиши функцию is_anagram(a, b)')]
    },
    'l1_loop_f1': {
        "ref": 'def is_prime(n):\n    if n < 2:\n        return False\n    for d in range(2, n):\n        if n % d == 0:\n            return False\n    return True\n\nprint(is_prime(7), is_prime(9))',
        "wrong": [('код не изменён', 'def is_prime(n):\n    if n < 2:\n        return False\n    for d in range(2, n):\n        if n % d == 0:\n            return False\n        else:\n            return True')]
    },
    'l1_loop_c1': {
        "ref": 'def digit_sum(n):\n    total = 0\n    while n > 0:\n        total += n % 10\n        n //= 10\n    return total\n\nprint(digit_sum(1234))',
        "wrong": [('код не изменён', '# Напиши функцию digit_sum(n) без преобразования в строку')]
    },
    'l1_loop_c2': {
        "ref": 'def collatz_steps(n):\n    steps = 0\n    while n != 1:\n        if n % 2 == 0:\n            n = n // 2\n        else:\n            n = 3 * n + 1\n        steps += 1\n    return steps\n\nprint(collatz_steps(6))',
        "wrong": [('код не изменён', '# Напиши функцию collatz_steps(n)')]
    },
    'l1_loop_c3': {
        "ref": 'def pair_sum(nums, target):\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] + nums[j] == target:\n                return i, j\n    return None\n\nprint(pair_sum([2, 7, 11, 15], 9))',
        "wrong": [('код не изменён', '# Напиши функцию pair_sum(nums, target)')]
    },
    'l1_loop_c4': {
        "ref": 'def primes_up_to(n):\n    result = []\n    for k in range(2, n + 1):\n        for d in range(2, k):\n            if k % d == 0:\n                break\n        else:\n            result.append(k)\n    return result\n\nprint(primes_up_to(20))',
        "wrong": [('код не изменён', '# Напиши функцию primes_up_to(n)')]
    },
    'l1_loop_c5': {
        "ref": 'for i in range(1, 6):\n    for _ in range(i):\n        print(i, end="")\n    print()',
        "wrong": [('код не изменён', '# Выведи лесенку из цифр высотой 5')]
    },
    'l1_loop_f2': {
        "ref": 'def count_until_zero(nums):\n    count = 0\n    for x in nums:\n        if x == 0:\n            break\n        count += 1\n    return count\n\nprint(count_until_zero([3, 5, 0, 7, 8]))',
        "wrong": [('код не изменён', 'def count_until_zero(nums):\n    count = 0\n    for x in nums:\n        if x == 0:\n            continue\n        count += 1\n    return count')]
    },
    'l1_loop_c6': {
        "ref": 'def longest_streak(nums):\n    best = 0\n    current = 0\n    for i in range(len(nums)):\n        if i > 0 and nums[i] == nums[i - 1]:\n            current += 1\n        else:\n            current = 1\n        best = max(best, current)\n    return best\n\nprint(longest_streak([1, 1, 2, 2, 2, 3]))',
        "wrong": [('код не изменён', '# Напиши функцию longest_streak(nums)')]
    },
    'l1_loop_c7': {
        "ref": 'def to_binary(n):\n    if n == 0:\n        return "0"\n    result = ""\n    while n > 0:\n        result = str(n % 2) + result\n        n //= 2\n    return result\n\nprint(to_binary(10))',
        "wrong": [('код не изменён', '# Напиши функцию to_binary(n) без bin() и format()')]
    },
    'l1_nest_f1': {
        "ref": 'def get_names(users):\n    result = []\n    for user in users:\n        result.append(user["name"])\n    return result\n\nprint(get_names([{"name": "Анна", "score": 82}]))',
        "wrong": [('код не изменён', 'def get_names(users):\n    result = []\n    for user in users:\n        result.append(users["name"])\n    return result')]
    },
    'l1_nest_c1': {
        "ref": 'def top_scorer(users):\n    if not users:\n        return None\n    best = users[0]\n    for user in users:\n        if user["score"] > best["score"]:\n            best = user\n    return best["name"]\n\nprint(top_scorer([{"name": "Анна", "score": 82}, {"name": "Вера", "score": 91}]))',
        "wrong": [('код не изменён', '# Напиши функцию top_scorer(users) без max, min и sorted')]
    },
    'l1_nest_c2': {
        "ref": 'def filter_by_tag(posts, tag):\n    titles = []\n    for post in posts:\n        if tag in post["tags"]:\n            titles.append(post["title"])\n    return titles\n\nprint(filter_by_tag([{"title": "Гайд", "tags": ["python"]}], "python"))',
        "wrong": [('код не изменён', '# Напиши функцию filter_by_tag(posts, tag)')]
    },
    'l1_nest_c3': {
        "ref": 'def get_score(user):\n    return user["score"]\n\ndef sort_names_by_score(users):\n    ranking = sorted(users, key=get_score, reverse=True)\n    names = []\n    for user in ranking:\n        names.append(user["name"])\n    return names\n\nprint(sort_names_by_score([{"name": "Анна", "score": 82}, {"name": "Вера", "score": 91}]))',
        "wrong": [('код не изменён', '# Напиши функцию sort_names_by_score(users) через sorted')]
    },
    'l1_nest_c4': {
        "ref": 'def group_names_by_city(people):\n    groups = {}\n    for person in people:\n        groups.setdefault(person["city"], []).append(person["name"])\n    return groups\n\nprint(group_names_by_city([{"name": "Анна", "city": "Омск"}]))',
        "wrong": [('код не изменён', '# Напиши функцию group_names_by_city(people)')]
    },
    'l1_nest_c5': {
        "ref": 'def get_in(data, path, default):\n    current = data\n    for key in path:\n        if key not in current:\n            return default\n        current = current[key]\n    return current\n\nprint(get_in({"db": {"port": 5432}}, ["db", "port"], 0))',
        "wrong": [('код не изменён', '# Напиши функцию get_in(data, path, default)')]
    },
    'l1_nest_f2': {
        "ref": 'def collect_by_length(words):\n    groups = {}\n    for w in words:\n        groups.setdefault(len(w), []).append(w)\n    return groups\n\nprint(collect_by_length(["кот", "сом", "лиса"]))',
        "wrong": [('код не изменён', 'def collect_by_length(words):\n    groups = dict.fromkeys([len(w) for w in words], [])\n    for w in words:\n        groups[len(w)].append(w)\n    return groups')]
    },
    'l1_nest_c6': {
        "ref": 'import copy\n\ndef merge_settings(defaults, overrides):\n    result = copy.deepcopy(defaults)\n    for section, options in overrides.items():\n        if section not in result:\n            result[section] = {}\n        for key, value in options.items():\n            result[section][key] = copy.deepcopy(value)\n    return result\n\nprint(merge_settings({"db": {"port": 5432}}, {"db": {"port": 6543}}))',
        "wrong": [('код не изменён', '# Напиши функцию merge_settings(defaults, overrides)\n# Не меняй defaults и overrides')]
    },
    'l1_nest_c7': {
        "ref": 'def columns(records):\n    keys = []\n    for record in records:\n        for key in record:\n            if key not in keys:\n                keys.append(key)\n    result = {}\n    for key in keys:\n        result[key] = []\n        for record in records:\n            result[key].append(record.get(key))\n    return result\n\nprint(columns([{"a": 1}, {"a": 2, "b": 3}]))',
        "wrong": [('код не изменён', '# Напиши функцию columns(records)')]
    },
    'l2_alg_c1': {
        "ref": 'def find_first(nums, x):\n    for i in range(len(nums)):\n        if nums[i] == x:\n            return i\n    return -1\n\nprint(find_first([1, 2, 3], 2))',
        "wrong": [('использует метод .index()', 'def find_first(nums, x):\n    try:\n        return nums.index(x)\n    except ValueError:\n        return -1\n\nprint(find_first([1, 2, 3], 2))'), ('возвращает 0 вместо -1', 'def find_first(nums, x):\n    for i in range(len(nums)):\n        if nums[i] == x:\n            return i\n    return 0\n\nprint(find_first([1, 2, 3], 2))')]
    },
    'l2_alg_c2': {
        "ref": 'def count_greater(nums, limit):\n    count = 0\n    for n in nums:\n        if n > limit:\n            count += 1\n    return count\n\nprint(count_greater([1, 5, 8], 4))',
        "wrong": [('сравнивает нестрого (>=)', 'def count_greater(nums, limit):\n    count = 0\n    for n in nums:\n        if n >= limit:\n            count += 1\n    return count\n\nprint(count_greater([1, 5, 8], 4))'), ('теряет последний элемент', 'def count_greater(nums, limit):\n    count = 0\n    for n in nums[:-1]:\n        if n > limit:\n            count += 1\n    return count\n\nprint(count_greater([1, 5, 8], 4))')]
    },
    'l2_alg_c3': {
        "ref": 'def running_total(nums):\n    result = []\n    total = 0\n    for n in nums:\n        total += n\n        result.append(total)\n    return result\n\nprint(running_total([1, 2, 3]))',
        "wrong": [('возвращает только итоговую сумму', 'def running_total(nums):\n    return [sum(nums)]\n\nprint(running_total([1, 2, 3]))'), ('добавляет элемент, а не накопленную сумму', 'def running_total(nums):\n    result = []\n    total = 0\n    for n in nums:\n        total += n\n        result.append(n)\n    return result\n\nprint(running_total([1, 2, 3]))')]
    },
    'l2_alg_c4': {
        "ref": 'def merge_sorted(a, b):\n    result = []\n    i = 0\n    j = 0\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            result.append(a[i])\n            i += 1\n        else:\n            result.append(b[j])\n            j += 1\n    while i < len(a):\n        result.append(a[i])\n        i += 1\n    while j < len(b):\n        result.append(b[j])\n        j += 1\n    return result\n\nprint(merge_sorted([1, 3, 5], [2, 4]))',
        "wrong": [('использует sorted()', 'def merge_sorted(a, b):\n    return sorted(a + b)\n\nprint(merge_sorted([1, 3, 5], [2, 4]))'), ('забыл дописать хвосты списков', 'def merge_sorted(a, b):\n    result = []\n    i = 0\n    j = 0\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            result.append(a[i])\n            i += 1\n        else:\n            result.append(b[j])\n            j += 1\n    return result\n\nprint(merge_sorted([1, 3, 5], [2, 4]))')]
    },
    'l2_alg_c5': {
        "ref": 'def chunk(nums, k):\n    result = []\n    for i in range(0, len(nums), k):\n        result.append(nums[i:i + k])\n    return result\n\nprint(chunk([1, 2, 3, 4], 2))',
        "wrong": [('кусочки на один элемент короче', 'def chunk(nums, k):\n    result = []\n    for i in range(0, len(nums), k):\n        result.append(nums[i:i + k - 1])\n    return result\n\nprint(chunk([1, 2, 3, 4], 2))'), ('перекрывающиеся окна вместо кусков', 'def chunk(nums, k):\n    result = []\n    for i in range(len(nums)):\n        result.append(nums[i:i + k])\n    return result\n\nprint(chunk([1, 2, 3, 4], 2))')]
    },
    'l2_alg_c6': {
        "ref": 'def sliding_max(nums, k):\n    result = []\n    for i in range(len(nums) - k + 1):\n        best = nums[i]\n        for j in range(i, i + k):\n            if nums[j] > best:\n                best = nums[j]\n        result.append(best)\n    return result\n\nprint(sliding_max([2, 1, 3, 5, 4], 2))',
        "wrong": [('теряет последнее окно', 'def sliding_max(nums, k):\n    result = []\n    for i in range(len(nums) - k):\n        best = nums[i]\n        for j in range(i, i + k):\n            if nums[j] > best:\n                best = nums[j]\n        result.append(best)\n    return result\n\nprint(sliding_max([2, 1, 3, 5, 4], 2))'), ('возвращает начало окна вместо максимума', 'def sliding_max(nums, k):\n    result = []\n    for i in range(len(nums) - k + 1):\n        result.append(nums[i])\n    return result\n\nprint(sliding_max([2, 1, 3, 5, 4], 2))')]
    },
    'l2_alg_f1': {
        "ref": 'def find_last(nums, x):\n    position = -1\n    for i in range(len(nums)):\n        if nums[i] == x:\n            position = i\n    return position\n\nprint(find_last([1, 2, 1], 1))',
        "wrong": [('код не изменён (IndexError)', 'def find_last(nums, x):\n    position = -1\n    for i in range(len(nums) + 1):\n        if nums[i] == x:\n            position = i\n    return position\n\nprint(find_last([1, 2, 1], 1))'), ('перестарался с границей (-1)', 'def find_last(nums, x):\n    position = -1\n    for i in range(len(nums) - 1):\n        if nums[i] == x:\n            position = i\n    return position\n\nprint(find_last([1, 2, 1], 1))')]
    },
    'l2_alg_f2': {
        "ref": 'def keep_positive(nums):\n    result = []\n    for n in nums:\n        if n > 0:\n            result.append(n)\n    return result\n\nprint(keep_positive([3, -1, 2]))',
        "wrong": [('код не изменён (портит вход)', 'def keep_positive(nums):\n    for n in nums:\n        if n <= 0:\n            nums.remove(n)\n    return nums\n\nprint(keep_positive([3, -1, 2]))'), ('дополнительно сортирует результат', 'def keep_positive(nums):\n    result = []\n    for n in nums:\n        if n > 0:\n            result.append(n)\n    return sorted(result)\n\nprint(keep_positive([3, -1, 2]))')]
    },
    'l2_alg_c7': {
        "ref": 'def is_sorted(nums):\n    for i in range(len(nums) - 1):\n        if nums[i] > nums[i + 1]:\n            return False\n    return True\n\nprint(is_sorted([1, 2, 3]))',
        "wrong": [('использует sorted()', 'def is_sorted(nums):\n    return nums == sorted(nums)\n\nprint(is_sorted([1, 2, 3]))'), ('отвергает списки с повторами', 'def is_sorted(nums):\n    for i in range(len(nums) - 1):\n        if nums[i] >= nums[i + 1]:\n            return False\n    return True\n\nprint(is_sorted([1, 2, 3]))')]
    },
    'l2_alg_c8': {
        "ref": 'def remove_all(nums, x):\n    result = []\n    for n in nums:\n        if n != x:\n            result.append(n)\n    return result\n\nprint(remove_all([1, 2, 1, 3], 1))',
        "wrong": [('перепутано условие (оставляет x)', 'def remove_all(nums, x):\n    result = []\n    for n in nums:\n        if n == x:\n            result.append(n)\n    return result\n\nprint(remove_all([1, 2, 1, 3], 1))'), ('удаляет только первое вхождение', 'def remove_all(nums, x):\n    if x in nums:\n        nums.remove(x)\n    return nums\n\nprint(remove_all([1, 2, 1, 3], 1))')]
    },
    'l2_alg_c9': {
        "ref": 'def binary_search(a, x):\n    low = 0\n    high = len(a) - 1\n    while low <= high:\n        mid = (low + high) // 2\n        if a[mid] == x:\n            return mid\n        if a[mid] < x:\n            low = mid + 1\n        else:\n            high = mid - 1\n    return -1\n\nprint(binary_search([1, 3, 5, 7, 9], 5))',
        "wrong": [('использует метод .index()', 'def binary_search(a, x):\n    try:\n        return a.index(x)\n    except ValueError:\n        return -1\n\nprint(binary_search([1, 3, 5, 7, 9], 5))'), ('перепутаны направления сдвига границ', 'def binary_search(a, x):\n    low = 0\n    high = len(a) - 1\n    while low <= high:\n        mid = (low + high) // 2\n        if a[mid] == x:\n            return mid\n        if a[mid] < x:\n            high = mid - 1\n        else:\n            low = mid + 1\n    return -1\n\nprint(binary_search([1, 3, 5, 7, 9], 5))')]
    },
    'l2_alg_c10': {
        "ref": 'def pairs_with_sum(nums, s):\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] + nums[j] == s:\n                return True\n    return False\n\nprint(pairs_with_sum([1, 2, 3], 4))',
        "wrong": [('использует один элемент дважды', 'def pairs_with_sum(nums, s):\n    for i in range(len(nums)):\n        for j in range(len(nums)):\n            if nums[i] + nums[j] == s:\n                return True\n    return False\n\nprint(pairs_with_sum([1, 2, 3], 4))'), ('перепутаны True и False', 'def pairs_with_sum(nums, s):\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] + nums[j] == s:\n                return False\n    return True\n\nprint(pairs_with_sum([1, 2, 3], 4))')]
    },
    'var_5': {
        "ref": 'name = input()\nprint(f"Привет, {name}!")',
        "wrong": [
            ('без input', 'print("Привет, Алекс!")'),
            ('неверное имя', 'name = input()\nprint("Привет, мир!")')
        ]
    },
    'l2_io_c1': {
        "ref": 'line = input()\nprint(f">>> {line}")',
        "wrong": [
            ('без префикса', 'line = input()\nprint(line)'),
            ('неверный префикс', 'line = input()\nprint(f">> {line}")')
        ]
    },
    'l2_io_c2': {
        "ref": 'a = int(input())\nb = int(input())\nprint(a + b)',
        "wrong": [
            ('склеивает строки без int', 'a = input()\nb = input()\nprint(a + b)'),
            ('читает только одну строку', 'a = int(input())\nprint(a)')
        ]
    },
    'l2_io_c3': {
        "ref": "host, port, status = input().split(':')\nprint(f'Хост: {host}\\nПорт: {port}\\nСтатус: {status}')",
        "wrong": [
            ('деление по пробелу вместо двоеточия', 'parts = input().split()\nprint(parts)'),
            ('в одну строку', "h, p, s = input().split(':')\nprint(f'{h} {p} {s}')")
        ]
    },
    'l2_io_c4': {
        "ref": 'total = 0\nwhile True:\n    try:\n        line = input()\n    except EOFError:\n        break\n    total += int(line)\nprint(total)',
        "wrong": [
            ('не перехватывает EOFError', 'total = 0\nwhile True:\n    total += int(input())\nprint(total)'),
            ('склеивает строки', 'total = ""\nwhile True:\n    try:\n        total += input()\n    except EOFError:\n        break\nprint(total)')
        ]
    }
}

course_tasks = load_course_tasks()
print("=== Запуск тестов Python ===")
passed_tests = 0
failed_tests = 0

for tid, fixture in code_fixtures.items():
    if tid not in course_tasks:
        print(f"  × [{tid}] Задание с эталоном отсутствует в контенте")
        failed_tests += 1
        continue
    task = course_tasks[tid]
    # Прогон эталона
    res = check_solution(fixture["ref"], task)
    if res["passed"]:
        print(f"  ✓ [{tid}] Эталон принят")
        passed_tests += 1
    else:
        print(f"  × [{tid}] ОШИБКА: Эталон отклонён: {res}")
        failed_tests += 1

    # Прогон неправильных
    for wname, wcode in fixture["wrong"]:
        res = check_solution(wcode, task)
        if not res["passed"]:
            print(f"  ✓ [{tid}] Ошибочное решение '{wname}' корректно отклонено")
            passed_tests += 1
        else:
            print(f"  × [{tid}] ОШИБКА: Ошибочное решение '{wname}' было ПРИНЯТО!")
            failed_tests += 1

# Прогнозы исполняются с кодом и вводом из контента.
for task in course_tasks.values():
    if task.get("type") != "predict":
        continue
    pid = task["id"]
    pexp = task["expectedOutput"].strip()
    _exec_user_code(task["code"], stdin=task.get("stdin"))
    actual = (_checker_mod._captured_output or "").strip()
    error = _checker_mod._runtime_err
    if error:
        print(f"  × [{pid}] Ошибка выполнения прогноза: {error}")
        failed_tests += 1
        continue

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

# Регрессия 3: единый источник бутстрапа (index.html) синтаксически корректен.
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
