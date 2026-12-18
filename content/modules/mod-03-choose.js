/**
 * Тема: Выбери модуль сам
 * Модуль: Модули
 */

window.COURSE_TOPICS = window.COURSE_TOPICS || [];

window.COURSE_TOPICS.push({
  "id": "stdlib_choose",
  "title": "Выбери модуль сам",
  "minutes": 45,
  "items": [
    {
      "id": "choose_t1",
      "type": "theory",
      "title": "Как выбрать модуль под задачу",
      "blocks": [
        {
          "type": "p",
          "html": "В реальных задачах никто не говорит, какой модуль подключить. Сначала ты формулируешь, что нужно, затем ищешь, где это уже сделано."
        },
        {
          "type": "table",
          "head": [
            "Что нужно",
            "Куда смотреть"
          ],
          "rows": [
            [
              "вычисления: корень, округление, НОД, число пи",
              "<code>math</code>"
            ],
            [
              "случайное число, случайный выбор, перемешать",
              "<code>random</code>"
            ],
            [
              "среднее, медиана, мода списка чисел",
              "<code>statistics</code>"
            ],
            [
              "сколько раз встретился каждый элемент",
              "<code>collections.Counter</code>"
            ],
            [
              "готовый набор букв, цифр, знаков",
              "<code>string</code>"
            ]
          ]
        },
        {
          "type": "p",
          "html": "Порядок действий:"
        },
        {
          "type": "list",
          "items": [
            "Сформулируй, что должна сделать функция, одной фразой.",
            "Выбери модуль по таблице или найди его в документации на <code>docs.python.org</code>, раздел «Standard Library».",
            "Найди в модуле функцию и прочитай, что ей передавать и что она возвращает.",
            "Проверь её на маленьком примере, прежде чем вставлять в программу."
          ]
        },
        {
          "type": "note",
          "html": "Если нужной функции в модуле нет, это тоже результат. Тогда пиши сам, как делал в прошлых темах."
        }
      ]
    },
    {
      "id": "choose_t2",
      "type": "theory",
      "title": "Четыре ошибки, которые путают",
      "blocks": [
        {
          "type": "p",
          "html": "Все четыре связаны с подключением, но означают разное. По названию ошибки видно, где искать причину."
        },
        {
          "type": "table",
          "head": [
            "Ошибка",
            "Что случилось",
            "Пример"
          ],
          "rows": [
            [
              "<code>ModuleNotFoundError</code>",
              "модуля с таким именем нет",
              "<code>import mathh</code>"
            ],
            [
              "<code>ImportError</code>",
              "модуль есть, а такого имени в нём нет",
              "<code>from math import sqroot</code>"
            ],
            [
              "<code>AttributeError</code>",
              "модуль подключён, обращение к имени через точку не нашло его",
              "<code>math.sqroot(4)</code>"
            ],
            [
              "<code>NameError</code>",
              "имя вообще не подключено",
              "<code>sqrt(4)</code> без <code>import</code>"
            ]
          ]
        },
        {
          "type": "note",
          "html": "<code>ModuleNotFoundError</code> это частный случай <code>ImportError</code>. Поэтому в сообщении про «не найден модуль» первым словом будет <code>ModuleNotFoundError</code>."
        }
      ]
    },
    {
      "id": "choose_p1",
      "type": "predict",
      "title": "Какая ошибка",
      "explanation": [
        "Каждая попытка завёрнута в <code>try</code>, поэтому программа не останавливается, а печатает название ошибки. Что она выведет?"
      ],
      "code": "try:\n    import math\n    math.sqroot(4)\nexcept Exception as e:\n    print(type(e).__name__)\n\ntry:\n    from math import sqroot\nexcept Exception as e:\n    print(type(e).__name__)\n\ntry:\n    import mathh\nexcept Exception as e:\n    print(type(e).__name__)",
      "expectedOutput": "AttributeError\nImportError\nModuleNotFoundError",
      "explain": "В первом случае модуль <code>math</code> найден и подключён целиком, а имени <code>sqroot</code> в нём нет: <code>AttributeError</code>. Во втором модуль найден, но имя не импортируется: <code>ImportError</code>. В третьем нет самого модуля: <code>ModuleNotFoundError</code>."
    },
    {
      "id": "choose_q1",
      "type": "quiz",
      "title": "Сообщение об ошибке",
      "question": "Программа остановилась с сообщением <code>ImportError: cannot import name 'randit' from 'random'</code>. Что это значит?",
      "options": [
        "Модуль random не найден",
        "Модуль random есть, но в нём нет имени randit: стоит проверить опечатку",
        "Модуль random нужно скачать",
        "В random нельзя импортировать функции"
      ],
      "correct": 1,
      "explain": "В тексте ошибки названы и модуль <code>random</code> (он найден), и имя <code>randit</code> (его нет). Скорее всего, опечатка вместо <code>randint</code>."
    },
    {
      "id": "choose_c1",
      "type": "code",
      "tier": "warmup",
      "title": "Среднее по броскам",
      "explanation": [
        "Модули в условии не названы. Решай по порядку из начала темы."
      ],
      "assignment": "Напиши функцию <code>average_roll(n)</code>: она бросает кубик <code>n</code> раз (числа от 1 до 6) и возвращает среднее значение результатов. Число <code>n</code> положительное.",
      "starterCode": "# напиши average_roll(n)\n",
      "tests": [
        {
          "call": "1 <= average_roll(50) <= 6",
          "returns": true
        },
        {
          "call": "3.2 < average_roll(3000) < 3.8",
          "returns": true
        },
        {
          "call": "len({average_roll(5) for _ in range(60)}) > 3",
          "returns": true
        },
        {
          "call": "average_roll(1) in {1, 2, 3, 4, 5, 6}",
          "returns": true,
          "hidden": true
        }
      ],
      "hints": [
        "Нужны две вещи: случайные числа и среднее по списку. Каждая есть в своём модуле из таблицы.",
        {
          "code": "import random\nimport statistics\n\ndef average_roll(n):\n    rolls = []\n    for _ in range(n):\n        rolls.append(random.___(1, 6))\n    return statistics.___(rolls)"
        },
        {
          "code": "import random\nimport statistics\n\ndef average_roll(n):\n    rolls = []\n    for _ in range(n):\n        rolls.append(random.randint(1, 6))\n    return statistics.mean(rolls)"
        }
      ]
    },
    {
      "id": "choose_c2",
      "type": "code",
      "tier": "main",
      "title": "Самая частая буква",
      "explanation": [
        "Условие не называет модули. Подумай, что поможет посчитать и что поможет отобрать буквы."
      ],
      "assignment": "Напиши функцию <code>top_letter(text)</code>. Она возвращает самую частую латинскую букву текста строчной. Регистр не важен, все остальные символы (цифры, пробелы, знаки, кириллица) пропускай. Если несколько букв встречаются одинаково часто, верни ту, что встретилась раньше. В тексте есть хотя бы одна латинская буква.",
      "starterCode": "# напиши top_letter(text)\n",
      "tests": [
        {
          "call": "top_letter(\"Hello, World!\")",
          "returns": "l"
        },
        {
          "call": "top_letter(\"aab b!\")",
          "returns": "a"
        },
        {
          "call": "top_letter(\"ab\")",
          "returns": "a"
        },
        {
          "call": "top_letter(\"12 Привет, zZ 3\")",
          "returns": "z"
        },
        {
          "call": "top_letter(\"Ёж x Ёж y\")",
          "returns": "x",
          "hidden": true
        }
      ],
      "hints": [
        "Сначала отбери только латинские буквы в нижнем регистре, потом сосчитай. Набор букв есть в модуле <code>string</code>, подсчёт в <code>collections</code>.",
        {
          "code": "import string\nfrom collections import Counter\n\ndef top_letter(text):\n    letters = []\n    for ch in text.lower():\n        if ch in string.___:\n            letters.append(ch)\n    return Counter(letters).most_common(1)[0][0]"
        },
        {
          "code": "import string\nfrom collections import Counter\n\ndef top_letter(text):\n    letters = []\n    for ch in text.lower():\n        if ch in string.ascii_lowercase:\n            letters.append(ch)\n    return Counter(letters).most_common(1)[0][0]"
        }
      ]
    },
    {
      "id": "choose_c3",
      "type": "code",
      "tier": "main",
      "title": "Найди функцию по описанию",
      "explanation": [
        "Иногда нужная функция уже есть, но её имя неизвестно."
      ],
      "assignment": "Напиши функцию <code>common_period(a, b)</code>: она возвращает наименьшее общее кратное двух натуральных чисел. Например, для 4 и 6 это 12. В модуле <code>math</code> для этого есть готовая функция. Найди её в документации на <code>docs.python.org</code> (раздел «math — Mathematical functions») и воспользуйся ею.",
      "starterCode": "# напиши common_period(a, b)\n",
      "tests": [
        {
          "call": "common_period(4, 6)",
          "returns": 12
        },
        {
          "call": "common_period(5, 7)",
          "returns": 35
        },
        {
          "call": "common_period(10, 10)",
          "returns": 10
        },
        {
          "call": "common_period(1, 9)",
          "returns": 9,
          "hidden": true
        }
      ],
      "hints": [
        "Название функции начинается с <code>l</code> и состоит из трёх букв. Если не получается найти, воспользуйся таблицей функций <code>math</code> в документации.",
        {
          "code": "import math\n\ndef common_period(a, b):\n    return math.___(a, b)"
        },
        {
          "code": "import math\n\ndef common_period(a, b):\n    return math.lcm(a, b)"
        }
      ]
    },
    {
      "id": "choose_f1",
      "type": "code",
      "tier": "main",
      "title": "Опечатка в импорте",
      "explanation": [
        "Программа останавливается ещё до того, как что-то выполнится, с <code>ImportError</code>."
      ],
      "assignment": "Исправь код так, чтобы <code>roll()</code> возвращала случайное число от 1 до 6.",
      "starterCode": "from random import randit\n\ndef roll():\n    return randit(1, 6)\n\nprint(roll())\n",
      "tests": [
        {
          "call": "1 <= roll() <= 6",
          "returns": true
        },
        {
          "call": "set(roll() for _ in range(500)) == {1, 2, 3, 4, 5, 6}",
          "returns": true
        },
        {
          "call": "type(roll()) is int",
          "returns": true,
          "hidden": true
        }
      ],
      "hints": [
        "Прочитай в сообщении, какое имя не нашлось в модуле. Сверь его написание с названием функции из документации.",
        {
          "code": "from random import ___"
        },
        {
          "code": "from random import randint\n\ndef roll():\n    return randint(1, 6)\n\nprint(roll())"
        }
      ],
      "kind": "fix"
    },
    {
      "id": "choose_s1",
      "type": "code",
      "tier": "star",
      "title": "Симуляция бросков",
      "explanation": [
        "Задача на сборку из нескольких модулей."
      ],
      "assignment": "Напиши функцию <code>simulate(n)</code>. Для целого <code>n &gt;= 1</code> она бросает кубик <code>n</code> раз и возвращает словарь с тремя ключами: <code>\"mean\"</code> среднее, <code>\"median\"</code> медиана, <code>\"top\"</code> число, выпавшее чаще остальных (при равенстве то, что выпало раньше). Модули выбери сам.",
      "starterCode": "# напиши simulate(n)\n",
      "tests": [
        {
          "call": "sorted(simulate(10))",
          "returns": [
            "mean",
            "median",
            "top"
          ]
        },
        {
          "call": "1 <= simulate(10)[\"mean\"] <= 6",
          "returns": true
        },
        {
          "call": "simulate(10)[\"top\"] in {1, 2, 3, 4, 5, 6}",
          "returns": true
        },
        {
          "call": "3.2 < simulate(3000)[\"mean\"] < 3.8",
          "returns": true
        },
        {
          "call": "len({simulate(5)[\"mean\"] for _ in range(60)}) > 3",
          "returns": true
        },
        {
          "call": "all((s := simulate(1))[\"mean\"] == s[\"median\"] == s[\"top\"] for _ in range(20))",
          "returns": true
        },
        {
          "call": "3 <= simulate(3000)[\"median\"] <= 4",
          "returns": true,
          "hidden": true
        }
      ],
      "hints": [
        "Сначала получи список бросков один раз. Затем из одного и того же списка посчитай все три значения.",
        {
          "code": "import random\nimport statistics\nfrom collections import Counter\n\ndef simulate(n):\n    rolls = [random.randint(1, 6) for _ in range(n)]\n    return {\n        \"mean\": ___,\n        \"median\": ___,\n        \"top\": ___,\n    }"
        },
        {
          "code": "import random\nimport statistics\nfrom collections import Counter\n\ndef simulate(n):\n    rolls = [random.randint(1, 6) for _ in range(n)]\n    return {\n        \"mean\": statistics.mean(rolls),\n        \"median\": statistics.median(rolls),\n        \"top\": Counter(rolls).most_common(1)[0][0],\n    }"
        }
      ],
      "optional": true
    }
  ]
});
