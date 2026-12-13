/**
 * Тема: __init__ и self
 * Модуль: классы, тема 2
 */

window.COURSE_TOPICS = window.COURSE_TOPICS || [];

window.COURSE_TOPICS.push({
  "id": "oop_init",
  "title": "__init__ и self",
  "minutes": 45,
  "items": [
    {
      "id": "oop_init_t1",
      "type": "theory",
      "title": "Объект сразу с данными",
      "blocks": [
        {
          "type": "p",
          "html": "В прошлой теме атрибуты добавлялись вручную. Если забыть один, ошибка появится позже, при чтении."
        },
        {
          "type": "p",
          "html": "Метод <code>__init__</code> Python вызывает сам, когда создаётся объект. В нём объект получает начальные данные. Пишется с двумя подчёркиваниями с каждой стороны."
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nhero = Hero(\"Арон\", 100)\nprint(hero.name)\nprint(hero.health)",
          "output": "Арон\n100"
        },
        {
          "type": "p",
          "html": "Внутри метода <code>self</code> указывает на объект, для которого вызвали этот метод. Здесь Python вызывает <code>__init__</code> для нового персонажа и сам передаёт его первым аргументом. <code>\"Арон\"</code> попадает в <code>name</code>, а <code>100</code> в <code>health</code>."
        },
        {
          "type": "note",
          "html": "<code>name</code> это параметр, он существует только пока работает <code>__init__</code>. <code>self.name</code> это атрибут, он остаётся в объекте."
        }
      ]
    },
    {
      "id": "oop_init_c1",
      "type": "code",
      "tier": "warmup",
      "title": "Допиши __init__",
      "explanation": [
        "Имя уже сохраняется в объекте, а здоровье теряется."
      ],
      "assignment": "Допиши <code>__init__</code> так, чтобы значение параметра <code>health</code> сохранялось в атрибуте <code>health</code>.",
      "starterCode": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        # сохрани здоровье\n",
      "tests": [
        {
          "call": "Hero(\"Мира\", 80).health",
          "returns": 80
        },
        {
          "call": "Hero(\"Мира\", 15).health",
          "returns": 15
        },
        {
          "call": "Hero(\"Мира\", 80).name",
          "returns": "Мира"
        }
      ],
      "hints": [
        "Сделай так же, как со строкой про имя.",
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.___ = ___"
        },
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health"
        }
      ]
    },
    {
      "id": "oop_init_p1",
      "type": "predict",
      "title": "Порядок значений",
      "explanation": [
        "Что выведет программа?"
      ],
      "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nfirst = Hero(\"Лия\", 90)\nsecond = Hero(\"Борис\", 40)\nprint(second.name)\nprint(first.health)",
      "expectedOutput": "Борис\n90",
      "explain": "Каждый вызов <code>Hero(...)</code> запускает <code>__init__</code> заново, и <code>self</code> каждый раз другой объект. Значения второго вызова не заменяют данные первого."
    },
    {
      "id": "oop_init_t2",
      "type": "theory",
      "title": "Значения по умолчанию и вычисляемые атрибуты",
      "blocks": [
        {
          "type": "p",
          "html": "<code>__init__</code> это функция, поэтому у параметров могут быть значения по умолчанию. Атрибут не обязан приходить из параметра: его можно задать прямо внутри."
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self, name, health=100):\n        self.name = name\n        self.health = health\n        self.coins = 0\n\nhero = Hero(\"Арон\")\nprint(hero.health)\nprint(hero.coins)",
          "output": "100\n0"
        },
        {
          "type": "p",
          "html": "Если у каждого объекта должен быть свой список, создавай его внутри <code>__init__</code>:"
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self):\n        self.items = []\n\na = Hero()\nb = Hero()\na.items.append(\"ключ\")\nprint(b.items)",
          "output": "[]"
        }
      ]
    },
    {
      "id": "oop_init_p2",
      "type": "predict",
      "title": "Параметр и атрибут",
      "explanation": [
        "Что выведет программа?"
      ],
      "code": "class Hero:\n    def __init__(self, health):\n        self.health = health\n        health = 0\n\nhero = Hero(70)\nprint(hero.health)",
      "expectedOutput": "70",
      "explain": "В <code>self.health</code> записали 70. Строка <code>health = 0</code> меняет только локальную переменную, атрибут она не трогает. Если у тебя получилось 0, сравни имена слева: одно с <code>self.</code>, другое без."
    },
    {
      "id": "oop_init_q1",
      "type": "quiz",
      "title": "Что такое self",
      "question": "Что означает <code>self</code> внутри <code>__init__</code>?",
      "options": [
        "Сам класс Hero",
        "Объект, который сейчас создаётся",
        "Первое значение в скобках при вызове",
        "Все объекты этого класса сразу"
      ],
      "correct": 1,
      "explain": "<code>self</code> это конкретный новый объект. Первое значение в скобках попадает уже в следующий за <code>self</code> параметр."
    },
    {
      "id": "oop_init_f1",
      "type": "code",
      "tier": "main",
      "title": "Атрибуты пропадают",
      "explanation": [
        "Программа останавливается с <code>AttributeError</code>."
      ],
      "assignment": "Исправь <code>__init__</code>, чтобы программа вывела имя и здоровье.",
      "starterCode": "class Hero:\n    def __init__(self, name, health):\n        name = name\n        health = health\n\nhero = Hero(\"Арон\", 100)\nprint(hero.name)\nprint(hero.health)\n",
      "tests": [
        {
          "call": "Hero(\"Мира\", 5).name",
          "returns": "Мира"
        },
        {
          "call": "Hero(\"Мира\", 5).health",
          "returns": 5
        }
      ],
      "hints": [
        "Куда сейчас записываются значения: в объект или в локальные переменные?",
        {
          "code": "self.___ = name\nself.___ = health"
        },
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nhero = Hero(\"Арон\", 100)\nprint(hero.name)\nprint(hero.health)"
        }
      ],
      "kind": "fix",
      "expectedOutput": "Арон\n100"
    },
    {
      "id": "oop_init_c2",
      "type": "code",
      "tier": "main",
      "title": "Монстр с настройками по умолчанию",
      "explanation": [
        "Напиши <code>__init__</code> самостоятельно."
      ],
      "assignment": "Объяви класс <code>Monster</code>. При создании он получает <code>name</code> и <code>damage</code>, причём <code>damage</code> по умолчанию равен <code>10</code>. Оба значения сохрани в одноимённых атрибутах. Ещё добавь атрибут <code>alive</code> со значением <code>True</code>.",
      "starterCode": "# объяви класс Monster\n",
      "tests": [
        {
          "call": "Monster(\"Гоблин\").name",
          "returns": "Гоблин"
        },
        {
          "call": "Monster(\"Гоблин\").damage",
          "returns": 10
        },
        {
          "call": "Monster(\"Тролль\", 35).damage",
          "returns": 35
        },
        {
          "call": "Monster(\"a\").alive",
          "returns": true
        }
      ],
      "hints": [
        "Параметра три вместе с <code>self</code>, а атрибута три без учёта <code>self</code>: один из них не приходит снаружи.",
        {
          "code": "class Monster:\n    def __init__(self, name, damage=___):\n        self.name = ___\n        self.damage = ___\n        self.alive = ___"
        },
        {
          "code": "class Monster:\n    def __init__(self, name, damage=10):\n        self.name = name\n        self.damage = damage\n        self.alive = True"
        }
      ]
    },
    {
      "id": "oop_init_c3",
      "type": "code",
      "tier": "main",
      "title": "У каждого свой рюкзак",
      "explanation": [
        "Список внутри объекта должен быть собственным."
      ],
      "assignment": "Объяви класс <code>Backpack</code>. При создании он получает <code>owner</code> и сохраняет его в атрибуте <code>owner</code>. Атрибут <code>items</code> у нового рюкзака это пустой список. Затем напиши обычную функцию (вне класса) <code>put(backpack, item)</code>, которая добавляет предмет в его список.",
      "starterCode": "# объяви класс Backpack и функцию put(backpack, item)\n",
      "tests": [
        {
          "call": "Backpack(\"Лия\").owner",
          "returns": "Лия"
        },
        {
          "call": "len(Backpack(\"Лия\").items)",
          "returns": 0
        },
        {
          "call": "(a := Backpack(\"a\"), put(a, \"ключ\"), a.items[0])[-1]",
          "returns": "ключ"
        },
        {
          "call": "(a := Backpack(\"a\"), b := Backpack(\"b\"), put(a, \"ключ\"), len(b.items))[-1]",
          "returns": 0
        }
      ],
      "hints": [
        "Пустой список создаётся внутри <code>__init__</code>, тогда при каждом создании он новый.",
        {
          "code": "class Backpack:\n    def __init__(self, owner):\n        self.owner = ___\n        self.items = ___\n\ndef put(backpack, item):\n    backpack.items.___(item)"
        },
        {
          "code": "class Backpack:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = []\n\ndef put(backpack, item):\n    backpack.items.append(item)"
        }
      ]
    },
    {
      "id": "oop_init_s1",
      "type": "code",
      "tier": "star",
      "title": "Здоровье в границах",
      "explanation": [
        "В <code>__init__</code> можно проверять входные значения."
      ],
      "assignment": "Объяви класс <code>Hero</code>, который получает <code>health</code>. Если передано меньше 0, сохрани 0, если больше 100, сохрани 100, иначе само значение. Сохрани результат в атрибуте <code>health</code>.",
      "starterCode": "# объяви класс Hero\n",
      "tests": [
        {
          "call": "Hero(50).health",
          "returns": 50
        },
        {
          "call": "Hero(-5).health",
          "returns": 0
        },
        {
          "call": "Hero(300).health",
          "returns": 100
        },
        {
          "call": "Hero(100).health",
          "returns": 100,
          "hidden": true
        },
        {
          "call": "Hero(-1).health",
          "returns": 0,
          "hidden": true
        },
        {
          "call": "Hero(101).health",
          "returns": 100,
          "hidden": true
        }
      ],
      "hints": [
        "Проверь две границы по очереди перед тем, как закончить <code>__init__</code>.",
        {
          "code": "class Hero:\n    def __init__(self, health):\n        if health < ___:\n            health = ___\n        if health > ___:\n            health = ___\n        self.health = health"
        },
        {
          "code": "class Hero:\n    def __init__(self, health):\n        if health < 0:\n            health = 0\n        if health > 100:\n            health = 100\n        self.health = health"
        }
      ],
      "optional": true
    }
  ]
});
