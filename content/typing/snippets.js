/**
 * вкат.py — Словарь и процедурный генератор упражнений клавиатурного тренажёра.
 *
 * 5 режимов:
 *   - words:  ритмичный поток ключевых слов, методов и имён Python
 *   - code:   50 структурных шаблонов живого кода Python с рандомизацией
 *   - blocks: 20 многострочных алгоритмических и прикладных блоков с отступами
 *   - texts:  20 длинных связных технических текстов
 *   - stress: 22 плотных шаблона на скобки, кавычки, срезы, типы и операторы
 */

(function (window) {
  'use strict';

  const KEYWORDS = [
    'def', 'return', 'for', 'in', 'if', 'elif', 'else', 'while', 'break',
    'continue', 'try', 'except', 'finally', 'raise', 'with', 'as', 'import',
    'from', 'class', 'pass', 'lambda', 'and', 'or', 'not', 'is', 'assert',
    'yield', 'global', 'del', 'True', 'False', 'None', 'self'
  ];

  const BUILTINS = [
    'print', 'len', 'range', 'enumerate', 'zip', 'sorted', 'reversed',
    'sum', 'min', 'max', 'abs', 'round', 'any', 'all', 'map', 'filter',
    'int', 'str', 'float', 'bool', 'list', 'dict', 'set', 'tuple',
    'isinstance', 'input', 'open', 'type'
  ];

  const VARS = [
    'count', 'total', 'index', 'items', 'value', 'result', 'score', 'limit',
    'step', 'name', 'user', 'users', 'data', 'rows', 'grid', 'keys', 'cache',
    'token', 'price', 'left', 'right', 'mid', 'best', 'flag', 'status', 'line',
    'text', 'words', 'chunk', 'depth', 'width', 'delta', 'offset', 'target',
    'queue', 'stack', 'seen', 'found', 'valid', 'state', 'entry', 'level'
  ];

  const SINGULAR = [
    'item', 'row', 'key', 'val', 'num', 'word', 'char', 'node', 'pair',
    'task', 'entry', 'line', 'part', 'tag', 'edge', 'cell', 'step'
  ];

  const LISTS = [
    'items', 'nums', 'lines', 'words', 'users', 'records', 'scores',
    'tokens', 'tasks', 'values', 'points', 'chunks', 'events', 'paths'
  ];

  const DICTS = [
    'cfg', 'cache', 'freq', 'counts', 'groups', 'user', 'stats',
    'meta', 'state', 'index_map', 'profile', 'lookup', 'headers'
  ];

  const FUNCS = [
    'find_max', 'parse_int', 'calc_sum', 'check_item', 'load_data',
    'build_map', 'filter_rows', 'trim_line', 'next_step', 'get_score',
    'merge_lists', 'read_lines', 'normalize', 'is_valid', 'format_row',
    'count_words', 'binary_search', 'clamp_val', 'split_tags', 'dedupe'
  ];

  const CLASSES = [
    'Counter', 'Stack', 'Queue', 'Cache', 'Parser',
    'Record', 'Node', 'Config', 'Buffer', 'Session'
  ];

  const EXCEPTIONS = [
    'ValueError', 'KeyError', 'IndexError', 'TypeError',
    'ZeroDivisionError', 'RuntimeError', 'FileNotFoundError'
  ];

  const STR_KEYS = [
    'name', 'role', 'host', 'port', 'mode', 'id', 'tag',
    'title', 'ok', 'path', 'type', 'level', 'code', 'state'
  ];

  const STR_VALS = [
    'ready', 'done', 'guest', 'start', 'core', 'utf-8',
    'local', 'admin', 'error', 'active', 'retry', 'ok', 'main'
  ];

  const SMALL_NUMS = ['0', '1', '2', '3', '4', '5', '8', '10', '16', '32', '60', '100'];

  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function pickDistinct(arr, count) {
    const pool = arr.slice();
    const out = [];
    while (out.length < count && pool.length) {
      const idx = Math.floor(Math.random() * pool.length);
      out.push(pool.splice(idx, 1)[0]);
    }
    return out;
  }

  // 50 структурных шаблонов живого кода Python
  const CODE_TEMPLATES = [
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      const n = pick(SMALL_NUMS);
      return `${a} = ${b} + ${n}`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      const n = pick(SMALL_NUMS);
      return `if ${a} > ${n} and ${b} != 0: return True`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `if ${a} is None or not ${b}: return None`;
    },
    () => {
      const item = pick(SINGULAR);
      const list = pick(LISTS);
      return `for ${item} in ${list}: print(${item})`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(SINGULAR);
      return `${list}.append(${v})`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(VARS);
      return `${v} = ${list}.pop() if ${list} else None`;
    },
    () => {
      const d = pick(DICTS);
      const k = pick(STR_KEYS);
      const n = pick(SMALL_NUMS);
      return `${d}["${k}"] = ${d}.get("${k}", ${n}) + 1`;
    },
    () => {
      const d = pick(DICTS);
      const k = pick(STR_KEYS);
      const v = pick(SINGULAR);
      return `${d}.setdefault("${k}", []).append(${v})`;
    },
    () => {
      const fn = pick(FUNCS);
      const [a, b] = pickDistinct(VARS, 2);
      return `def ${fn}(${a}, ${b}=0):`;
    },
    () => {
      const fn = pick(FUNCS);
      const [a, b] = pickDistinct(VARS, 2);
      return `def ${fn}(${a}: int, ${b}: int) -> bool:`;
    },
    () => {
      const fn = pick(FUNCS);
      const a = pick(VARS);
      return `def ${fn}(${a}: str, strip: bool = True) -> str:`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(SINGULAR);
      const n = pick(SMALL_NUMS);
      return `${v}s = [x for x in ${list} if x > ${n}]`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(VARS);
      return `${v} = [x * 2 for x in ${list} if x != 0]`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `print(f"${a}={${a}}, ${b}={${b}}")`;
    },
    () => {
      const d = pick(DICTS);
      const [k1, k2] = pickDistinct(STR_KEYS, 2);
      const v1 = pick(STR_VALS);
      const n = pick(SMALL_NUMS);
      return `${d} = {"${k1}": "${v1}", "${k2}": ${n}}`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(VARS);
      return `${v} = ${list}[1:-1]`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(VARS);
      return `${v} = ${list}[::-1]`;
    },
    () => {
      const list = pick(LISTS);
      const item = pick(SINGULAR);
      return `for idx, ${item} in enumerate(${list}, 1):`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      const s = pick(STR_VALS);
      return `${a} = "${s}" if ${b} > 0 else "none"`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(VARS);
      const k = pick(STR_KEYS);
      return `${v} = sorted(${list}, key=lambda x: x["${k}"])`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `${a} += ${b}; ${b} //= 2`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `pairs = {k: v for k, v in zip(${a}, ${b})}`;
    },
    () => {
      const v = pick(VARS);
      const list = pick(LISTS);
      return `${v} = " ".join(str(x) for x in ${list})`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `mid = (${a} + ${b}) // 2`;
    },
    () => {
      const list = pick(LISTS);
      const k = pick(STR_KEYS);
      return `names = [row["${k}"] for row in ${list} if row]`;
    },
    () => {
      const v = pick(VARS);
      const err = pick(EXCEPTIONS);
      return `if not ${v}: raise ${err}("empty ${v}")`;
    },
    () => {
      const d = pick(DICTS);
      return `for key, val in ${d}.items(): print(key, val)`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `${a}, ${b} = ${b}, ${a}`;
    },
    () => {
      const [a, b, c] = pickDistinct(VARS, 3);
      const list = pick(LISTS);
      return `${a}, *${b}, ${c} = ${list}`;
    },
    () => {
      const v = pick(VARS);
      const list = pick(LISTS);
      return `${v} = list(map(int, ${list}))`;
    },
    () => {
      const v = pick(VARS);
      return `${v} = [int(x) for x in input().split()]`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `common = sorted(set(${a}) & set(${b}))`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `diff = set(${a}) - set(${b})`;
    },
    () => {
      const v = pick(VARS);
      const s = pick(STR_VALS);
      return `ok = ${v}.strip().lower().startswith("${s}")`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `parts = [p.strip() for p in ${a}.split(",") if p]`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(VARS);
      return `${v} = any(x < 0 for x in ${list})`;
    },
    () => {
      const v = pick(VARS);
      return `valid = all(ch.isdigit() or ch == "_" for ch in ${v})`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(VARS);
      return `${v} = round(sum(${list}) / len(${list}), 2)`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(VARS);
      return `${v} = max(${list}, key=len)`;
    },
    () => {
      const cls = pick(CLASSES);
      const [a, b] = pickDistinct(VARS, 2);
      return `obj = ${cls}(${a}=1, ${b}="${pick(STR_VALS)}")`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `self.${a} = ${a}; self.${b} = []`;
    },
    () => {
      const d = pick(DICTS);
      const k = pick(STR_KEYS);
      return `if "${k}" not in ${d}: ${d}["${k}"] = 0`;
    },
    () => {
      const d = pick(DICTS);
      const k = pick(STR_KEYS);
      return `removed = ${d}.pop("${k}", None)`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `assert isinstance(${a}, int) and ${a} >= ${b}`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      const n = pick(SMALL_NUMS);
      return `for ${a} in range(${n}, len(${b}), 2):`;
    },
    () => {
      const fn = pick(FUNCS);
      const [a, b] = pickDistinct(VARS, 2);
      return `return ${fn}(${a}) + ${fn}(${b})`;
    },
    () => {
      const [d1, d2] = pickDistinct(DICTS, 2);
      return `merged = {**${d1}, **${d2}}`;
    },
    () => {
      const v = pick(VARS);
      const path = pick(STR_VALS);
      return `with open("${path}.txt", encoding="utf-8") as f: ${v} = f.read()`;
    },
    () => {
      const err = pick(EXCEPTIONS);
      const v = pick(VARS);
      return `except ${err} as err: print(f"${v}: {err}")`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(VARS);
      return `${v} = {x: x * x for x in ${list} if x > 0}`;
    }
  ];

  // 20 многострочных блоков с реальными отступами
  const BLOCK_TEMPLATES = [
    () => {
      const fn = pick(FUNCS);
      const [arr, best] = pickDistinct(VARS, 2);
      const x = pick(SINGULAR);
      return {
        title: 'Поиск максимума в списке',
        code:
`def ${fn}(${arr}):
    ${best} = ${arr}[0]
    for ${x} in ${arr}[1:]:
        if ${x} > ${best}:
            ${best} = ${x}
    return ${best}`
      };
    },
    () => {
      const [arr, left, right, mid, target] = ['arr', 'left', 'right', 'mid', pick(VARS)];
      return {
        title: 'Бинарный поиск',
        code:
`while ${left} <= ${right}:
    ${mid} = (${left} + ${right}) // 2
    if ${arr}[${mid}] == ${target}:
        return ${mid}
    if ${arr}[${mid}] < ${target}:
        ${left} = ${mid} + 1
    else:
        ${right} = ${mid} - 1`
      };
    },
    () => {
      const fn = pick(FUNCS);
      const raw = pick(VARS);
      return {
        title: 'Безопасный разбор числа',
        code:
`def ${fn}(${raw}):
    try:
        return int(${raw}.strip())
    except ValueError:
        return None`
      };
    },
    () => {
      const d = pick(DICTS);
      const list = pick(LISTS);
      const item = pick(SINGULAR);
      const k = pick(STR_KEYS);
      return {
        title: 'Счётчик частот по ключу',
        code:
`${d} = {}
for ${item} in ${list}:
    key = ${item}["${k}"]
    ${d}[key] = ${d}.get(key, 0) + 1`
      };
    },
    () => {
      const d = pick(DICTS);
      const list = pick(LISTS);
      const item = pick(SINGULAR);
      const [k1, k2] = pickDistinct(STR_KEYS, 2);
      return {
        title: 'Группировка записей в словарь',
        code:
`${d} = {}
for ${item} in ${list}:
    key = ${item}["${k1}"]
    if key not in ${d}:
        ${d}[key] = []
    ${d}[key].append(${item}["${k2}"])`
      };
    },
    () => {
      const grid = 'grid';
      const [acc, i, j] = [pick(VARS), 'i', 'j'];
      return {
        title: 'Сумма главной диагонали матрицы',
        code:
`${acc} = 0
for ${i} in range(len(${grid})):
    for ${j} in range(len(${grid}[${i}])):
        if ${i} == ${j}:
            ${acc} += ${grid}[${i}][${j}]`
      };
    },
    () => {
      const fn = pick(FUNCS);
      const [list, out] = pickDistinct(LISTS, 2);
      const x = pick(SINGULAR);
      const lim = pick(SMALL_NUMS);
      return {
        title: 'Фильтрация и преобразование списка',
        code:
`def ${fn}(${list}):
    ${out} = []
    for ${x} in ${list}:
        if ${x} >= ${lim}:
            ${out}.append(${x} * 2)
    return ${out}`
      };
    },
    () => {
      const [arr, best] = [pick(LISTS), pick(VARS)];
      return {
        title: 'Скользящее окно фиксированной длины',
        code:
`cur = sum(${arr}[:k])
${best} = cur
for i in range(k, len(${arr})):
    cur += ${arr}[i] - ${arr}[i - k]
    if cur > ${best}:
        ${best} = cur`
      };
    },
    () => {
      const fn = pick(FUNCS);
      const arr = pick(LISTS);
      return {
        title: 'Два указателя навстречу',
        code:
`def ${fn}(${arr}):
    left, right = 0, len(${arr}) - 1
    while left < right:
        if ${arr}[left] != ${arr}[right]:
            return False
        left += 1
        right -= 1
    return True`
      };
    },
    () => {
      const list = pick(LISTS);
      const x = pick(SINGULAR);
      return {
        title: 'Удаление дубликатов с сохранением порядка',
        code:
`seen = set()
out = []
for ${x} in ${list}:
    if ${x} not in seen:
        seen.add(${x})
        out.append(${x})`
      };
    },
    () => {
      const cls = pick(CLASSES);
      const field = pick(VARS);
      return {
        title: 'Базовый класс с методом',
        code:
`class ${cls}:
    def __init__(self, ${field}=0):
        self.${field} = ${field}

    def step(self, delta=1):
        self.${field} += delta`
      };
    },
    () => {
      const [a, b, res] = ['left', 'right', 'merged'];
      return {
        title: 'Слияние двух отсортированных списков',
        code:
`i = j = 0
${res} = []
while i < len(${a}) and j < len(${b}):
    if ${a}[i] <= ${b}[j]:
        ${res}.append(${a}[i])
        i += 1
    else:
        ${res}.append(${b}[j])
        j += 1`
      };
    },
    () => {
      const fn = pick(FUNCS);
      const n = pick(VARS);
      return {
        title: 'Проверка простого числа',
        code:
`def ${fn}(${n}):
    if ${n} < 2:
        return False
    for d in range(2, int(${n} ** 0.5) + 1):
        if ${n} % d == 0:
            return False
    return True`
      };
    },
    () => {
      const [lines, out] = [pick(LISTS), 'cleaned'];
      const line = pick(SINGULAR);
      return {
        title: 'Разбор непустых строк',
        code:
`${out} = []
for ${line} in ${lines}:
    part = ${line}.strip()
    if part and not part.startswith("#"):
        ${out}.append(part.split(","))`
      };
    },
    () => {
      const d = pick(DICTS);
      const k = pick(STR_KEYS);
      return {
        title: 'Сортировка словаря по значению',
        code:
`ranked = sorted(
    ${d}.items(),
    key=lambda pair: (-pair[1], pair[0])
)
for ${k}, val in ranked[:5]:
    print(f"{${k}}: {val}")`
      };
    },
    () => {
      const fn = pick(FUNCS);
      const path = pick(STR_VALS);
      return {
        title: 'Чтение файла через контекстный менеджер',
        code:
`def ${fn}(path="${path}.txt"):
    try:
        with open(path, encoding="utf-8") as f:
            return [s.strip() for s in f if s.strip()]
    except FileNotFoundError:
        return []`
      };
    },
    () => {
      const fn = pick(FUNCS);
      return {
        title: 'Проверка баланса скобок через стек',
        code:
`def ${fn}(text):
    pairs = {")": "(", "]": "[", "}": "{"}
    stack = []
    for ch in text:
        if ch in "([{":
            stack.append(ch)
        elif ch in pairs:
            if not stack or stack.pop() != pairs[ch]:
                return False
    return len(stack) == 0`
      };
    },
    () => {
      const [rows, stats] = [pick(LISTS), pick(DICTS)];
      return {
        title: 'Агрегация логов по статусам',
        code:
`def summarize_logs(${rows}):
    ${stats} = {"ok": 0, "warn": 0, "err": 0}
    for line in ${rows}:
        level = line.split(":")[0].strip().lower()
        if level in ${stats}:
            ${stats}[level] += 1
        else:
            ${stats}["err"] += 1
    return ${stats}`
      };
    },
    () => {
      const cls = pick(CLASSES);
      const limit = pick(SMALL_NUMS);
      return {
        title: 'Ограниченный буфер с историей',
        code:
`class ${cls}:
    def __init__(self, limit=${limit === '0' ? '10' : limit}):
        self.limit = limit
        self.items = []

    def push(self, value):
        self.items.append(value)
        if len(self.items) > self.limit:
            self.items.pop(0)
        return list(self.items)`
      };
    },
    () => {
      const fn = pick(FUNCS);
      const grid = 'grid';
      return {
        title: 'Поиск координат цели в таблице',
        code:
`def ${fn}(${grid}, target):
    for row_idx, row in enumerate(${grid}):
        for col_idx, val in enumerate(row):
            if val == target:
                return row_idx, col_idx
    return None`
      };
    }
  ];

  // 20 длинных связных технических текстов (документация, PEP, инженерия)
  const TEXT_TEMPLATES = [
    'Clean code reads like direct prose: keep functions focused on a single task, choose clear names for variables, and return early when an edge case appears instead of nesting several conditions deep inside a loop.',
    'When debugging a stubborn issue, resist the urge to guess randomly. Reproduce the bug on the smallest input, inspect actual values before and after each step, and verify every assumption against the running state.',
    'Python lists support fast indexing and appending at the end, while dictionaries give constant-time lookup by key. Choosing the right data structure up front often turns a slow nested loop into a clean single pass.',
    'Good tests document how a module behaves under both normal inputs and weird corner cases. A fast local test runner lets you refactor internals with confidence because any broken contract shows up right away.',
    'Binary search cuts the search space in half on every comparison, which means scanning a sorted array of one million items takes around twenty steps instead of looping through every single element one by one.',
    'Immutable tuples protect fixed records from accidental mutation when passed across functions. If a function receives a list and modifies it in place, callers should know clearly from the signature and docstring.',
    'Silent failures waste hours of debugging. Always validate untrusted input at the boundary of your system, raise explicit exceptions with useful context, and never catch a broad error only to ignore it completely.',
    'Readable formatting is not decoration; consistent indentation, blank lines between logical blocks, and concise comments explaining why a trick exists make the code much faster to scan during review or maintenance.',
    'A sliding window tracks a moving slice of elements without recomputing the entire sum on every shift. By adding the entering item and subtracting the leaving item, the work per step drops from linear to constant.',
    'Breaking a large script into pure functions separates calculation from side effects like printing or writing files. Pure functions are easier to test, easier to reason about, and simple to reuse in other modules.',
    'Caching repeated lookups in a dictionary trades a small amount of memory for major speedups when the same keys appear frequently. Always bound the cache size or clear stale entries so memory usage stays predictable.',
    'Version control works best with small, focused commits that explain intent. Mixing unrelated refactors and feature changes in one giant commit makes bisecting regressions painful for everyone on the team.',
    'Before optimizing a function for speed, measure where the program actually spends its time. Micro-optimizing a loop that runs once at startup rarely matters compared to fixing a quadratic lookup on hot data.',
    'String concatenation inside a tight loop creates unnecessary intermediate copies. Collecting pieces in a list and joining them once at the end is both faster and clearer to any Python developer reading the code.',
    'A clear state machine turns messy boolean flags into explicit modes with well-defined transitions. When every allowed transition lives in one place, invalid states become obvious and much harder to trigger.',
    'Keyboard fluency in programming is less about raw word speed and more about hitting brackets, colons, quotes, and indentation cleanly without breaking your train of thought while solving a real problem.',
    'Local-first tools keep working when the network drops or firewall rules block external services. Storing user state locally and syncing small snapshots through an outbox queue keeps the interface responsive.',
    'When designing a configuration format, prefer plain explicit keys and sensible defaults over clever shorthand. A teammate returning to the project six months later should understand every option at a glance.',
    'Handling edge cases such as empty lists, zero values, or missing dictionary keys separates fragile prototypes from reliable tools. Checking boundaries early keeps the core algorithm short and straightforward.',
    'Code review is a conversation about clarity and correctness, not personal style preferences. Asking why a branch exists or suggesting a simpler helper catches subtle bugs before they ever reach production.'
  ];

  // 22 плотных стресс-шаблона на скобки, кавычки, срезы, типы и раскладку
  const STRESS_TEMPLATES = [
    () => `() [] {} "" '' : ; _ = + - * /`,
    () => `() -> [] :: {} != == <= >= // ** += -= *=`,
    () => {
      const [a, b, c] = pickDistinct(VARS, 3);
      return `${a} == ${b} and ${b} != None or ${c} <= 10 and ${a} >= 1`;
    },
    () => {
      const list = pick(LISTS);
      const [r, c] = pickDistinct(VARS, 2);
      return `${list}[0] ${list}[-1] ${list}[1:5] ${list}[::-1] grid[${r}][${c}]`;
    },
    () => {
      const d = pick(DICTS);
      const [k1, k2] = pickDistinct(STR_KEYS, 2);
      const v1 = pick(STR_VALS);
      const n = pick(SMALL_NUMS);
      return `${d} = {"${k1}": "${v1}", "${k2}": [${n}, ${n}], "ok": True}`;
    },
    () => {
      const [v, idx, score] = pickDistinct(VARS, 3);
      return `print(f"[{${idx}:02d}] {${v}} -> {${score}:.1f}%")`;
    },
    () => {
      const [a, b, c] = pickDistinct(VARS, 3);
      return `res = sum(len(r.get("${pick(STR_KEYS)}", [])) for r in ${a} if ${b} != ${c})`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `if __name__ == "__main__": ${a}, *rest, ${b} = parse("${pick(STR_VALS)}")`;
    },
    () => {
      const [v, k] = [pick(VARS), pick(STR_KEYS)];
      return `msg = f"key '{${v}["${k}"]}' -> [{len(${v})}]"`;
    },
    () => {
      const [a, b, c] = pickDistinct(VARS, 3);
      return `mask = (${a} & 0xFF) | (${b} << 2); ${c} **= 2; ${a} //= 3`;
    },
    () => {
      const fn = pick(FUNCS);
      const [a, b] = pickDistinct(VARS, 2);
      return `def ${fn}(${a}: dict[str, list[int]], ${b}: tuple[int, ...]) -> None:`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `matrix = [[${a}[i][j] for j in range(len(${b}))] for i in range(len(${a}))]`;
    },
    () => `pattern = r"^([a-z_][a-z0-9_]*)\\s*=\\s*(\\d+)$"`,
    () => {
      const d = pick(DICTS);
      const [k1, k2, k3] = pickDistinct(STR_KEYS, 3);
      return `${d}["${k1}"]["${k2}"].setdefault("${k3}", []).extend([1, 2, 3])`;
    },
    () => {
      const list = pick(LISTS);
      const [k1, k2] = pickDistinct(STR_KEYS, 2);
      return `${list}.sort(key=lambda x: (-x["${k1}"], x.get("${k2}", "")))`;
    },
    () => {
      const [a, b, c] = pickDistinct(VARS, 3);
      return `ok = (${a} == ${b}) and (${c} != 0) or (${a} is not None)`;
    },
    () => {
      const [a, b, c] = pickDistinct(VARS, 3);
      return `cache[page] = ${a} * pace + ${b} - ${c} // 2`;
    },
    () => {
      const fn = pick(FUNCS);
      const cls = pick(CLASSES);
      return `def ${fn}(self, *args: str, **kwargs: int) -> ${cls} | None:`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `vals = {k: [v for v in ${a} if v % 2 == 0] for k in ${b} if k}`;
    },
    () => {
      const list = pick(LISTS);
      const v = pick(VARS);
      return `slice_ok = (${list}[1:4:2] == ${v}[::-1]) and (len(${list}) >= 4)`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      const err = pick(EXCEPTIONS);
      return `try: ${a} = json.loads(${b}); except (${err}, KeyError): ${a} = {}`;
    },
    () => {
      const [a, b] = pickDistinct(VARS, 2);
      return `fmt = f"[{${a}:<10}] | {len(${a}):02d} | {${b}:.2f}"`;
    }
  ];

  const PACKS = [
    { id: 'words', label: 'слова', title: 'Слова кода' },
    { id: 'code', label: 'код', title: 'Живой код' },
    { id: 'blocks', label: 'блоки', title: 'Блоки с отступами' },
    { id: 'texts', label: 'тексты', title: 'Длинные тексты' },
    { id: 'stress', label: 'стресс', title: 'Стресс-тест символов' }
  ];

  const BASE_CODE_INDICES = [0, 1, 2, 3, 4, 6, 8, 13, 14, 15, 17, 18, 23, 26, 27, 41, 44, 45];
  const BASE_BLOCK_INDICES = [0, 2, 3, 4, 6, 13];
  const BASE_STRESS_INDICES = [0, 2, 3, 4, 5, 15, 16];
  const BASE_KEYWORDS = [
    'def', 'return', 'for', 'in', 'if', 'elif', 'else', 'while', 'break',
    'continue', 'and', 'or', 'not', 'is', 'True', 'False', 'None'
  ];
  const BASE_BUILTINS = [
    'print', 'len', 'range', 'sum', 'min', 'max', 'int', 'str', 'list', 'dict', 'input'
  ];

  const lastTemplateIdx = Object.create(null);
  let lastCode = '';

  function pickTemplateIndex(key, indices) {
    if (indices.length <= 1) return indices[0] || 0;
    const prev = lastTemplateIdx[key];
    let pos = Math.floor(Math.random() * indices.length);
    if (indices[pos] === prev) {
      pos = (pos + 1 + Math.floor(Math.random() * (indices.length - 1))) % indices.length;
    }
    lastTemplateIdx[key] = indices[pos];
    return indices[pos];
  }

  function allIndices(len) {
    const arr = [];
    for (let i = 0; i < len; i++) arr.push(i);
    return arr;
  }

  function generate(packId, level) {
    const isBase = level === 'base';
    let item = null;
    for (let attempt = 0; attempt < 6; attempt++) {
      if (packId === 'words') {
        const pool = isBase
          ? BASE_KEYWORDS.concat(BASE_BUILTINS, VARS.slice(0, 22), SINGULAR.slice(0, 10), LISTS.slice(0, 8))
          : KEYWORDS.concat(BUILTINS, VARS, SINGULAR, LISTS);
        const tokens = [];
        for (let i = 0; i < 36; i++) {
          tokens.push(pick(pool));
        }
        item = {
          id: 'gen_words_' + Date.now(),
          title: 'Длинный поток слов и конструкций Python',
          tag: isBase ? 'база · слова' : 'слова',
          code: tokens.join(' ')
        };
      } else if (packId === 'texts') {
        const idx = pickTemplateIndex('texts', allIndices(TEXT_TEMPLATES.length));
        item = {
          id: 'gen_text_' + Date.now(),
          title: 'Технический текст',
          tag: 'тексты',
          code: TEXT_TEMPLATES[idx]
        };
      } else if (packId === 'blocks') {
        const poolIdx = isBase ? BASE_BLOCK_INDICES : allIndices(BLOCK_TEMPLATES.length);
        const idx = pickTemplateIndex('blocks_' + (level || 'full'), poolIdx);
        const built = BLOCK_TEMPLATES[idx]();
        item = {
          id: 'gen_block_' + Date.now(),
          title: built.title,
          tag: isBase ? 'база · отступы' : 'отступы',
          code: built.code
        };
      } else if (packId === 'stress') {
        const poolIdx = isBase ? BASE_STRESS_INDICES : allIndices(STRESS_TEMPLATES.length);
        const idx = pickTemplateIndex('stress_' + (level || 'full'), poolIdx);
        const code = STRESS_TEMPLATES[idx]();
        item = {
          id: 'gen_stress_' + Date.now(),
          title: 'Стресс-набор скобок и операторов',
          tag: isBase ? 'база · стресс' : 'стресс',
          code
        };
      } else {
        const poolIdx = isBase ? BASE_CODE_INDICES : allIndices(CODE_TEMPLATES.length);
        const idx = pickTemplateIndex('code_' + (level || 'full'), poolIdx);
        const code = CODE_TEMPLATES[idx]();
        item = {
          id: 'gen_code_' + Date.now(),
          title: 'Случайное выражение Python',
          tag: isBase ? 'база · код' : 'генератор',
          code
        };
      }

      if (item.code !== lastCode) break;
    }

    lastCode = item.code;
    return item;
  }

  window.TYPING_PACKS = PACKS;
  window.TypingGenerator = {
    packs: PACKS,
    generate,
    stats: {
      codeTemplates: CODE_TEMPLATES.length,
      blockTemplates: BLOCK_TEMPLATES.length,
      textTemplates: TEXT_TEMPLATES.length,
      stressTemplates: STRESS_TEMPLATES.length
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
