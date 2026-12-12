/**
 * Тема: Модули и import
 * Модуль: стандартная библиотека
 */

window.COURSE_TOPICS = window.COURSE_TOPICS || [];

window.COURSE_TOPICS.push({
  "id": "modules_import",
  "title": "Модули и import",
  "minutes": 45,
  "items": [
    {
      "id": "modules_t1",
      "type": "theory",
      "title": "Готовый код из библиотеки",
      "blocks": [
        {
          "type": "p",
          "html": "<b>Модуль</b> это файл с готовым кодом: функциями, числами, классами. Подключается строкой <code>import</code>, а к его содержимому обращаются через точку, как к атрибутам объекта."
        },
        {
          "type": "code",
          "code": "import math\n\nprint(math.sqrt(16))\nprint(math.pi)",
          "output": "4.0\n3.141592653589793"
        },
        {
          "type": "p",
          "html": "<code>sqrt</code> и <code>pi</code> записаны внутри модуля <code>math</code>, поэтому без <code>math.</code> Python их не найдёт."
        },
        {
          "type": "p",
          "html": "Стандартная библиотека Python это набор модулей, которые уже установлены: <code>math</code> для вычислений, <code>random</code> для случайных чисел, <code>datetime</code> для дат."
        },
        {
          "type": "note",
          "html": "Импорты принято писать в самом начале программы, до остального кода."
        }
      ]
    },
    {
      "id": "modules_p1",
      "type": "predict",
      "title": "Функции модуля math",
      "explanation": [
        "Что выведет программа?"
      ],
      "code": "import math\n\nprint(math.floor(2.7))\nprint(math.ceil(2.1))\nprint(math.sqrt(9))\nprint(math.pi > 3)",
      "expectedOutput": "2\n3\n3.0\nTrue",
      "explain": "<code>floor</code> округляет вниз, <code>ceil</code> вверх. <code>sqrt</code> всегда возвращает дробное число, поэтому <code>3.0</code>, а не <code>3</code>."
    },
    {
      "id": "modules_t2",
      "type": "theory",
      "title": "Как именно импортировать",
      "blocks": [
        {
          "type": "p",
          "html": "Есть три записи, и от выбранной зависит, как потом обращаться к имени."
        },
        {
          "type": "table",
          "head": [
            "Запись",
            "Как вызывать",
            "Когда подходит"
          ],
          "rows": [
            [
              "<code>import math</code>",
              "<code>math.sqrt(9)</code>",
              "модуль нужен в нескольких местах"
            ],
            [
              "<code>from math import sqrt</code>",
              "<code>sqrt(9)</code>",
              "нужна одна-две функции"
            ],
            [
              "<code>import random as rnd</code>",
              "<code>rnd.choice(...)</code>",
              "имя модуля длинное или занято"
            ]
          ]
        },
        {
          "type": "code",
          "code": "from math import sqrt, pi\n\nprint(sqrt(25))\nprint(round(pi, 2))",
          "output": "5.0\n3.14"
        },
        {
          "type": "p",
          "html": "После <code>from math import sqrt</code> имя <code>math</code> в программе не появляется. Подключено только то, что перечислено."
        },
        {
          "type": "note",
          "html": "Запись <code>from math import *</code> подтягивает все имена сразу. Так не пишут: непонятно, откуда взялась функция, и новые имена могут затереть твои."
        }
      ]
    },
    {
      "id": "modules_q1",
      "type": "quiz",
      "title": "Какое имя подключено",
      "question": "Что произойдёт при запуске?",
      "code": "from math import sqrt\n\nprint(math.sqrt(16))",
      "options": [
        "Выведется 4.0",
        "NameError: name 'math' is not defined",
        "ModuleNotFoundError",
        "AttributeError"
      ],
      "correct": 1,
      "explain": "Записью <code>from math import sqrt</code> подключено только имя <code>sqrt</code>. Имени <code>math</code> нет, поэтому <code>NameError</code>. Модуль при этом найден, так что ошибка не про отсутствие модуля."
    },
    {
      "id": "modules_c1",
      "type": "code",
      "tier": "warmup",
      "title": "Площадь круга",
      "explanation": [
        "Число <code>pi</code> лежит в модуле <code>math</code>. Берём его оттуда, а не пишем 3.14 вручную."
      ],
      "assignment": "Напиши функцию <code>circle_area(r)</code>, которая возвращает площадь круга радиуса <code>r</code> (число пи умножить на квадрат радиуса). Используй <code>math.pi</code>.",
      "starterCode": "# подключи модуль и напиши circle_area(r)\n",
      "tests": [
        {
          "call": "round(circle_area(2), 2)",
          "returns": 12.57
        },
        {
          "call": "round(circle_area(10), 2)",
          "returns": 314.16
        },
        {
          "call": "circle_area(0)",
          "returns": 0.0,
          "hidden": true
        }
      ],
      "hints": [
        "Сначала <code>import math</code>, затем формула с <code>math.pi</code>.",
        {
          "code": "import math\n\ndef circle_area(r):\n    return math.___ * r ** 2"
        },
        {
          "code": "import math\n\ndef circle_area(r):\n    return math.pi * r ** 2"
        }
      ]
    },
    {
      "id": "modules_c2",
      "type": "code",
      "tier": "main",
      "title": "Сократить дробь",
      "explanation": [
        "В модуле <code>math</code> есть функция <code>gcd(a, b)</code>: наибольший общий делитель двух чисел."
      ],
      "assignment": "Напиши функцию <code>simplify(a, b)</code>, которая принимает числитель и знаменатель (натуральные числа) и возвращает строку с сокращённой дробью вида <code>\"3/4\"</code>. Чтобы получить целые числа, используй <code>//</code>. Воспользуйся <code>math.gcd</code>.",
      "starterCode": "# напиши simplify(a, b)\n",
      "tests": [
        {
          "call": "simplify(6, 8)",
          "returns": "3/4"
        },
        {
          "call": "simplify(5, 7)",
          "returns": "5/7"
        },
        {
          "call": "simplify(10, 5)",
          "returns": "2/1"
        },
        {
          "call": "simplify(1, 1)",
          "returns": "1/1",
          "hidden": true
        }
      ],
      "hints": [
        "Найди общий делитель, затем раздели на него и числитель, и знаменатель.",
        {
          "code": "from math import gcd\n\ndef simplify(a, b):\n    d = gcd(___, ___)\n    return f\"{___ // d}/{___ // d}\""
        },
        {
          "code": "from math import gcd\n\ndef simplify(a, b):\n    d = gcd(a, b)\n    return f\"{a // d}/{b // d}\""
        }
      ]
    },
    {
      "id": "modules_f1",
      "type": "code",
      "tier": "main",
      "title": "Имя не подключено",
      "explanation": [
        "Программа останавливается с <code>NameError</code>."
      ],
      "assignment": "Исправь код, не меняя тело функции: <code>hyp(a, b)</code> должна возвращать длину гипотенузы.",
      "starterCode": "from math import sqrt\n\ndef hyp(a, b):\n    return math.sqrt(a * a + b * b)\n\nprint(hyp(3, 4))\n",
      "tests": [
        {
          "call": "hyp(3, 4)",
          "returns": 5.0
        },
        {
          "call": "hyp(5, 12)",
          "returns": 13.0
        },
        {
          "call": "hyp(0, 0)",
          "returns": 0.0,
          "hidden": true
        }
      ],
      "hints": [
        "Прочитай, какое имя подключено строкой <code>from ... import</code> и какое используется в функции. Замени строку импорта так, чтобы имя <code>math</code> стало доступно.",
        {
          "code": "import ___"
        },
        {
          "code": "import math\n\ndef hyp(a, b):\n    return math.sqrt(a * a + b * b)\n\nprint(hyp(3, 4))"
        }
      ],
      "kind": "fix"
    },
    {
      "id": "modules_t3",
      "type": "theory",
      "title": "Свои имена и главный файл",
      "blocks": [
        {
          "type": "p",
          "html": "Модуль это обычный файл с расширением <code>.py</code>. Поэтому <code>import models</code> подключает файл <code>models.py</code>, лежащий рядом с программой. В тренажёре программа состоит из одного файла, а подключать свои файлы ты будешь в обычной среде разработки. Правило там то же самое."
        },
        {
          "type": "note",
          "html": "Из этого следует ловушка. Если назвать свой файл <code>random.py</code>, то <code>import random</code> подключит его, а не стандартный модуль. Ошибки при этом странные: <code>random.choice</code> «не существует». Не называй свои файлы как модули стандартной библиотеки."
        },
        {
          "type": "p",
          "html": "Второе правило: код модуля выполняется при импорте. Чтобы часть кода запускалась только когда файл запущен напрямую, её оборачивают в проверку <code>__name__</code>."
        },
        {
          "type": "code",
          "code": "def main():\n    print(\"работаю\")\n\nif __name__ == \"__main__\":\n    main()",
          "output": "работаю"
        },
        {
          "type": "p",
          "html": "Этот вывод получится, если запустить файл. Если же его импортировать из другого, функция <code>main</code> появится, но сама не запустится."
        }
      ]
    },
    {
      "id": "modules_q2",
      "type": "quiz",
      "title": "Файл с именем библиотеки",
      "question": "Ты создал в папке проекта файл <code>random.py</code> и в другом файле пишешь <code>import random</code>. Что вероятнее всего получится?",
      "options": [
        "Python возьмёт стандартный модуль random",
        "Python возьмёт твой файл, и стандартные функции random окажутся недоступны",
        "Python сам переименует твой файл",
        "Ничего не изменится: имена модулей не проверяются"
      ],
      "correct": 1,
      "explain": "Python ищет модуль сначала рядом с запущенной программой, поэтому твой файл закроет стандартный. Назови свой файл иначе."
    },
    {
      "id": "modules_s1",
      "type": "code",
      "tier": "star",
      "title": "Случайный выбор",
      "explanation": [
        "Модуль <code>random</code> умеет выбирать случайный элемент."
      ],
      "assignment": "Напиши функцию <code>pick(items)</code>, которая возвращает случайный элемент непустого списка. Список менять нельзя. Используй функцию <code>choice</code> из модуля <code>random</code>.",
      "starterCode": "# подключи random и напиши pick(items)\n",
      "tests": [
        {
          "call": "pick([\"a\"])",
          "returns": "a"
        },
        {
          "call": "pick([1, 2, 3]) in [1, 2, 3]",
          "returns": true
        },
        {
          "call": "len({pick([1, 2, 3]) for _ in range(300)}) == 3",
          "returns": true
        },
        {
          "call": "(x := [5, 6], pick(x), x)[-1]",
          "returns": [
            5,
            6
          ],
          "hidden": true
        }
      ],
      "hints": [
        "Для выбора случайного элемента у модуля есть готовая функция, искать её надо среди функций <code>random</code>.",
        {
          "code": "import random\n\ndef pick(items):\n    return random.___(items)"
        },
        {
          "code": "import random\n\ndef pick(items):\n    return random.choice(items)"
        }
      ],
      "optional": true
    }
  ]
});
