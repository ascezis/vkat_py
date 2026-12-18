/**
 * Тема: Стандартная библиотека на практике
 * Модуль: Модули
 */

window.COURSE_TOPICS = window.COURSE_TOPICS || [];

window.COURSE_TOPICS.push({
  "id": "stdlib_practice",
  "title": "Стандартная библиотека на практике",
  "minutes": 45,
  "items": [
    {
      "id": "stdlib_t1",
      "type": "theory",
      "title": "Что делает функция: читаем описание",
      "blocks": [
        {
          "type": "p",
          "html": "Чтобы пользоваться чужой функцией, нужно знать четыре вещи: как она называется, что ей передавать, что она возвращает и меняет ли она то, что ей передали. Эти сведения есть в документации на <code>docs.python.org</code>."
        },
        {
          "type": "table",
          "head": [
            "Функция",
            "Что делает",
            "Возвращает"
          ],
          "rows": [
            [
              "<code>random.randint(a, b)</code>",
              "случайное целое от <code>a</code> до <code>b</code>, обе границы входят",
              "число"
            ],
            [
              "<code>random.choice(seq)</code>",
              "случайный элемент последовательности",
              "элемент"
            ],
            [
              "<code>random.sample(seq, k)</code>",
              "<code>k</code> разных элементов, исходный список не меняется",
              "новый список"
            ],
            [
              "<code>random.shuffle(lst)</code>",
              "перемешивает сам список",
              "<code>None</code>"
            ]
          ]
        },
        {
          "type": "note",
          "html": "<code>randint</code> отличается от <code>range</code>: верхняя граница входит. <code>shuffle</code> похож на метод <code>sort()</code>: меняет список на месте и ничего не возвращает."
        }
      ]
    },
    {
      "id": "stdlib_p1",
      "type": "predict",
      "title": "Что вернул shuffle",
      "explanation": [
        "Что выведет программа? Порядок элементов после перемешивания заранее неизвестен, поэтому он не выводится."
      ],
      "code": "import random\n\nitems = [1, 2, 3]\nresult = random.shuffle(items)\nprint(result)\nprint(sorted(items))\nprint(len(random.sample(items, 2)))",
      "expectedOutput": "None\n[1, 2, 3]\n2",
      "explain": "<code>shuffle</code> меняет <code>items</code> на месте и возвращает <code>None</code>. Состав списка не изменился, поэтому после сортировки он снова <code>[1, 2, 3]</code>. <code>sample</code> вернул список из двух элементов."
    },
    {
      "id": "stdlib_q1",
      "type": "quiz",
      "title": "Границы randint",
      "question": "Какие значения может вернуть <code>random.randint(1, 6)</code>?",
      "options": [
        "Целые от 1 до 5",
        "Целые от 1 до 6, включая 6",
        "Целые от 0 до 6",
        "Дробные числа от 1 до 6"
      ],
      "correct": 1,
      "explain": "В <code>randint</code> обе границы входят в диапазон. Для <code>range(1, 6)</code> было бы иначе: шестёрка не попала бы в результат."
    },
    {
      "id": "stdlib_c1",
      "type": "code",
      "tier": "warmup",
      "title": "Бросок кубиков",
      "explanation": [
        "Функция может вернуть сразу несколько случайных значений."
      ],
      "assignment": "Напиши функцию <code>roll_dice(n)</code>, которая возвращает список из <code>n</code> случайных чисел от 1 до 6 включительно.",
      "starterCode": "# подключи random и напиши roll_dice(n)\n",
      "tests": [
        {
          "call": "len(roll_dice(5))",
          "returns": 5
        },
        {
          "call": "all(type(x) is int and 1 <= x <= 6 for x in roll_dice(300))",
          "returns": true
        },
        {
          "call": "set(roll_dice(500)) == {1, 2, 3, 4, 5, 6}",
          "returns": true
        },
        {
          "call": "roll_dice(0)",
          "returns": [],
          "hidden": true
        }
      ],
      "hints": [
        "Нужен цикл или список-выражение на <code>n</code> повторений, а в каждом повторении один вызов функции из <code>random</code>.",
        {
          "code": "import random\n\ndef roll_dice(n):\n    result = []\n    for _ in range(n):\n        result.append(random.___(1, ___))\n    return result"
        },
        {
          "code": "import random\n\ndef roll_dice(n):\n    result = []\n    for _ in range(n):\n        result.append(random.randint(1, 6))\n    return result"
        }
      ]
    },
    {
      "id": "stdlib_c2",
      "type": "code",
      "tier": "main",
      "title": "Перемешать, не трогая оригинал",
      "explanation": [
        "Если функция меняет переданный список, снаружи этого могут не ожидать."
      ],
      "assignment": "Напиши функцию <code>shuffled(items)</code>, которая возвращает новый перемешанный список с теми же элементами. Переданный список должен остаться без изменений.",
      "starterCode": "# напиши shuffled(items)\n",
      "tests": [
        {
          "call": "sorted(shuffled([3, 1, 2]))",
          "returns": [
            1,
            2,
            3
          ]
        },
        {
          "call": "(x := list(range(10)), shuffled(x), x == list(range(10)))[-1]",
          "returns": true
        },
        {
          "call": "(x := [1, 2], shuffled(x) is x)[-1]",
          "returns": false
        },
        {
          "call": "any(shuffled(list(range(10))) != list(range(10)) for _ in range(30))",
          "returns": true,
          "hidden": true
        }
      ],
      "hints": [
        "Сначала сделай копию списка, а потом перемешай копию.",
        {
          "code": "import random\n\ndef shuffled(items):\n    copy = ___\n    random.shuffle(___)\n    return ___"
        },
        {
          "code": "import random\n\ndef shuffled(items):\n    copy = list(items)\n    random.shuffle(copy)\n    return copy"
        }
      ]
    },
    {
      "id": "stdlib_f1",
      "type": "code",
      "tier": "main",
      "title": "Функция вернула None",
      "explanation": [
        "Программа останавливается с <code>TypeError</code>, потому что вместо списка пришло <code>None</code>."
      ],
      "assignment": "Исправь функцию <code>mix(items)</code>, чтобы она возвращала перемешанный список.",
      "starterCode": "import random\n\ndef mix(items):\n    items = random.shuffle(items)\n    return items\n\nprint(sorted(mix([1, 2, 3])))\n",
      "tests": [
        {
          "call": "sorted(mix([1, 2, 3]))",
          "returns": [
            1,
            2,
            3
          ]
        },
        {
          "call": "len(mix([1, 2, 3, 4]))",
          "returns": 4
        },
        {
          "call": "any(mix(list(range(10))) != list(range(10)) for _ in range(10))",
          "returns": true,
          "hidden": true
        }
      ],
      "hints": [
        "Что возвращает <code>shuffle</code>? Вспомни таблицу и прогноз в начале темы.",
        {
          "code": "random.shuffle(items)\nreturn ___"
        },
        {
          "code": "import random\n\ndef mix(items):\n    random.shuffle(items)\n    return items\n\nprint(sorted(mix([1, 2, 3])))"
        }
      ],
      "kind": "fix"
    },
    {
      "id": "stdlib_t2",
      "type": "theory",
      "title": "Статистика и текстовые константы",
      "blocks": [
        {
          "type": "p",
          "html": "Модуль <code>statistics</code> считает средние значения по списку чисел. Модуль <code>string</code> хранит готовые наборы символов."
        },
        {
          "type": "code",
          "code": "import statistics\nimport string\n\nprint(statistics.mean([1, 2, 3, 4]))\nprint(statistics.median([5, 1, 3]))\nprint(string.ascii_lowercase[:5])\nprint(string.digits)",
          "output": "2.5\n3\nabcde\n0123456789"
        },
        {
          "type": "list",
          "items": [
            "<code>mean</code> это среднее арифметическое, <code>median</code> это серединное значение в отсортированном списке.",
            "<code>string.ascii_letters</code> содержит все латинские буквы, <code>string.digits</code> цифры, <code>string.punctuation</code> знаки препинания."
          ]
        },
        {
          "type": "note",
          "html": "Эти константы это обычные строки, поэтому по ним можно делать срезы и циклы."
        }
      ]
    },
    {
      "id": "stdlib_p2",
      "type": "predict",
      "title": "Среднее и медиана",
      "explanation": [
        "Что выведет программа?"
      ],
      "code": "import statistics\n\nprint(statistics.mean([2, 4, 9]))\nprint(statistics.median([7, 1, 3, 100]))\nprint(statistics.mean([1, 2]))",
      "expectedOutput": "5\n5.0\n1.5",
      "explain": "Среднее <code>[2, 4, 9]</code> равно 15 / 3 = 5. Медиана четырёх чисел это среднее двух серединных после сортировки: 3 и 7, то есть 5.0. Среднее <code>[1, 2]</code> равно 1.5."
    },
    {
      "id": "stdlib_s1",
      "type": "code",
      "tier": "star",
      "title": "Генератор пароля",
      "explanation": [
        "Модули можно собирать вместе. Генератор на <code>random</code> здесь нужен для упражнения."
      ],
      "assignment": "Напиши функцию <code>password(n)</code>, которая возвращает строку из <code>n</code> случайных символов. Символы берутся из латинских букв обоих регистров и цифр. Для набора символов используй <code>string</code>, а для случайного выбора <code>random</code>.",
      "starterCode": "# подключи string и random, напиши password(n)\n",
      "tests": [
        {
          "call": "len(password(8))",
          "returns": 8
        },
        {
          "call": "set(password(500)) <= set('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789')",
          "returns": true
        },
        {
          "call": "len(set(password(500))) > 40",
          "returns": true
        },
        {
          "call": "password(0)",
          "returns": "",
          "hidden": true
        }
      ],
      "hints": [
        "Набор символов можно получить сложением двух констант и цифр. Затем нужно n раз выбрать случайный символ.",
        {
          "code": "import random\nimport string\n\ndef password(n):\n    alphabet = string.ascii_letters + string.___\n    result = \"\"\n    for _ in range(n):\n        result += random.___(alphabet)\n    return result"
        },
        {
          "code": "import random\nimport string\n\ndef password(n):\n    alphabet = string.ascii_letters + string.digits\n    result = \"\"\n    for _ in range(n):\n        result += random.choice(alphabet)\n    return result"
        }
      ],
      "optional": true
    },
    {
      "id": "stdlib_t3",
      "type": "theory",
      "title": "Counter: подсчёт готовым инструментом",
      "blocks": [
        {
          "type": "p",
          "html": "В теме про словари ты считал, сколько раз встречается каждый элемент, и записывал для этого цикл. Для такой задачи в модуле <code>collections</code> есть готовый класс <code>Counter</code>."
        },
        {
          "type": "code",
          "code": "from collections import Counter\n\ncounts = Counter([\"a\", \"b\", \"a\", \"c\", \"a\"])\nprint(counts[\"a\"])\nprint(counts[\"z\"])\nprint(counts.most_common(2))",
          "output": "3\n0\n[('a', 3), ('b', 1)]"
        },
        {
          "type": "list",
          "items": [
            "<code>Counter(...)</code> принимает список, строку или другую последовательность и считает элементы.",
            "<code>counts[x]</code> возвращает сколько раз встретился <code>x</code>, а для отсутствующего ноль, без <code>KeyError</code>.",
            "<code>most_common(k)</code> возвращает <code>k</code> самых частых элементов в виде списка пар. При равном количестве выше стоит тот, что встретился раньше."
          ]
        },
        {
          "type": "note",
          "html": "<code>Counter</code> это не замена словарям. Он нужен именно для подсчёта. Группировку или хранение разных данных по ключу по-прежнему делают словарём."
        }
      ]
    },
    {
      "id": "stdlib_c3",
      "type": "code",
      "tier": "main",
      "title": "Самое частое слово",
      "explanation": [
        "Подсчёт слов, который в теме про словари требовал цикла, теперь делает один класс."
      ],
      "assignment": "Напиши функцию <code>top_word(text)</code>, которая возвращает слово, встречающееся в тексте чаще остальных. Регистр букв не важен, слово верни строчными буквами. Слова разделены пробелами. Если несколько слов встречаются одинаково часто, верни то, которое встретилось раньше. Текст не пустой. Используй <code>Counter</code>.",
      "starterCode": "# подключи Counter и напиши top_word(text)\n",
      "tests": [
        {
          "call": "top_word(\"a b a\")",
          "returns": "a"
        },
        {
          "call": "top_word(\"Да нет да\")",
          "returns": "да"
        },
        {
          "call": "top_word(\"x y\")",
          "returns": "x"
        },
        {
          "call": "top_word(\"b a a b c\")",
          "returns": "b"
        },
        {
          "call": "top_word(\"Кот КОТ кот пёс\")",
          "returns": "кот",
          "hidden": true
        }
      ],
      "hints": [
        "Сначала приведи текст к нижнему регистру и раздели на слова. Затем сосчитай и возьми самый частый результат.",
        {
          "code": "from collections import Counter\n\ndef top_word(text):\n    words = text.___().split()\n    counts = Counter(___)\n    return counts.most_common(1)[0][___]"
        },
        {
          "code": "from collections import Counter\n\ndef top_word(text):\n    words = text.lower().split()\n    counts = Counter(words)\n    return counts.most_common(1)[0][0]"
        }
      ]
    }
  ]
});
