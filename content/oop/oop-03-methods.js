/**
 * Тема: Методы
 * Модуль: классы, тема 3
 */

window.COURSE_TOPICS = window.COURSE_TOPICS || [];

window.COURSE_TOPICS.push({
  "id": "oop_methods",
  "title": "Методы",
  "minutes": 45,
  "items": [
    {
      "id": "oop_meth_t1",
      "type": "theory",
      "title": "Функция внутри класса",
      "blocks": [
        {
          "type": "p",
          "html": "<b>Метод</b> это функция, записанная внутри класса. Первым параметром он получает <code>self</code>: объект, у которого его вызвали."
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\nhero = Hero(100)\nhero.take_damage(30)\nprint(hero.health)",
          "output": "70"
        },
        {
          "type": "p",
          "html": "В вызове <code>hero.take_damage(30)</code> объект стоит слева от точки и попадает в <code>self</code>, а <code>30</code> попадает в <code>damage</code>."
        },
        {
          "type": "note",
          "html": "Метод вызывают со скобками, даже если передавать нечего: <code>hero.rest()</code>."
        }
      ]
    },
    {
      "id": "oop_meth_c1",
      "type": "code",
      "tier": "warmup",
      "title": "Допиши лечение",
      "explanation": [
        "Метод уже объявлен, но ничего не делает."
      ],
      "assignment": "Допиши метод <code>heal(self, points)</code>: он увеличивает здоровье объекта на <code>points</code>.",
      "starterCode": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def heal(self, points):\n        pass\n",
      "tests": [
        {
          "call": "(h := Hero(40), h.heal(25), h.health)[-1]",
          "returns": 65
        },
        {
          "call": "(h := Hero(1), h.heal(2), h.heal(3), h.health)[-1]",
          "returns": 6
        }
      ],
      "hints": [
        "Здоровье лежит в атрибуте объекта, добраться до него можно через <code>self</code>.",
        {
          "code": "def heal(self, points):\n    self.___ += ___"
        },
        {
          "code": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def heal(self, points):\n        self.health += points"
        }
      ]
    },
    {
      "id": "oop_meth_p1",
      "type": "predict",
      "title": "Состояние сохраняется",
      "explanation": [
        "Что выведет программа?"
      ],
      "code": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\nfirst = Hero(100)\nsecond = Hero(100)\nfirst.take_damage(10)\nfirst.take_damage(15)\nsecond.take_damage(5)\nprint(first.health)\nprint(second.health)",
      "expectedOutput": "75\n95",
      "explain": "Каждый вызов начинает с того здоровья, которое осталось после предыдущего. У двух объектов оно считается раздельно."
    },
    {
      "id": "oop_meth_t2",
      "type": "theory",
      "title": "Метод может вернуть ответ",
      "blocks": [
        {
          "type": "p",
          "html": "Одни методы меняют объект, другие отвечают на вопрос о нём через <code>return</code>. Метод может вызвать другой метод того же объекта через <code>self</code>."
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def is_alive(self):\n        return self.health > 0\n\n    def status(self):\n        if self.is_alive():\n            return \"в строю\"\n        return \"выбыл\"\n\nprint(Hero(10).status())\nprint(Hero(0).status())",
          "output": "в строю\nвыбыл"
        },
        {
          "type": "note",
          "html": "Без <code>return</code> метод возвращает <code>None</code>, как обычная функция."
        }
      ]
    },
    {
      "id": "oop_meth_p2",
      "type": "predict",
      "title": "Изменить или вернуть",
      "explanation": [
        "Что выведет программа?"
      ],
      "code": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\nhero = Hero(50)\nresult = hero.take_damage(20)\nprint(result)\nprint(hero.health)",
      "expectedOutput": "None\n30",
      "explain": "<code>take_damage</code> меняет атрибут, но не содержит <code>return</code>, поэтому в <code>result</code> попадает <code>None</code>. Новое здоровье надо читать из объекта."
    },
    {
      "id": "oop_meth_q1",
      "type": "quiz",
      "title": "Забытые скобки",
      "question": "Что будет со здоровьем после этих строк?",
      "code": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def rest(self):\n        self.health += 10\n\nhero = Hero(50)\nhero.rest\nprint(hero.health)",
      "options": [
        "Выведется 60",
        "Выведется 50",
        "Будет TypeError",
        "Будет AttributeError"
      ],
      "correct": 1,
      "explain": "Без скобок метод не вызывается: Python только находит его и ничего с ним не делает. Ошибки при этом нет."
    },
    {
      "id": "oop_meth_f1",
      "type": "code",
      "tier": "main",
      "title": "Метод без self",
      "explanation": [
        "Программа останавливается с <code>TypeError</code>."
      ],
      "assignment": "Исправь метод <code>take_damage</code>, чтобы программа вывела 70.",
      "starterCode": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def take_damage(damage):\n        health -= damage\n\nhero = Hero(100)\nhero.take_damage(30)\nprint(hero.health)\n",
      "tests": [
        {
          "call": "(h := Hero(10), h.take_damage(4), h.health)[-1]",
          "returns": 6
        }
      ],
      "hints": [
        "Методу нужен объект первым параметром, и атрибут читается через него.",
        {
          "code": "def take_damage(___, damage):\n    ___.health -= damage"
        },
        {
          "code": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\nhero = Hero(100)\nhero.take_damage(30)\nprint(hero.health)"
        }
      ],
      "kind": "fix",
      "expectedOutput": "70"
    },
    {
      "id": "oop_meth_c2",
      "type": "code",
      "tier": "main",
      "title": "Кошелёк",
      "explanation": [
        "Напиши метод, который меняет объект только при выполнении условия."
      ],
      "assignment": "В классе <code>Wallet</code> напиши метод <code>spend(self, amount)</code>. Если монет хватает, он уменьшает <code>coins</code> на <code>amount</code> и возвращает <code>True</code>. Если не хватает, ничего не меняет и возвращает <code>False</code>.",
      "starterCode": "class Wallet:\n    def __init__(self, coins):\n        self.coins = coins\n\n    # напиши метод spend\n",
      "tests": [
        {
          "call": "Wallet(50).spend(20)",
          "returns": true
        },
        {
          "call": "(w := Wallet(50), w.spend(20), w.coins)[-1]",
          "returns": 30
        },
        {
          "call": "Wallet(10).spend(20)",
          "returns": false
        },
        {
          "call": "(w := Wallet(10), w.spend(20), w.coins)[-1]",
          "returns": 10
        },
        {
          "call": "Wallet(20).spend(20)",
          "returns": true,
          "hidden": true
        }
      ],
      "hints": [
        "Сначала проверь, хватает ли монет. Равной суммы достаточно.",
        {
          "code": "def spend(self, amount):\n    if amount > ___:\n        return ___\n    self.coins -= ___\n    return ___"
        },
        {
          "code": "class Wallet:\n    def __init__(self, coins):\n        self.coins = coins\n\n    def spend(self, amount):\n        if amount > self.coins:\n            return False\n        self.coins -= amount\n        return True"
        }
      ]
    },
    {
      "id": "oop_meth_c3",
      "type": "code",
      "tier": "main",
      "title": "Счётчик очков",
      "explanation": [
        "Напиши класс с методами целиком."
      ],
      "assignment": "Объяви класс <code>Score</code>. Новый объект имеет атрибут <code>points</code>, равный 0. Метод <code>add(self, value)</code> прибавляет <code>value</code> к очкам. Метод <code>reset(self)</code> обнуляет их. Метод <code>is_win(self)</code> возвращает <code>True</code>, если очков 100 или больше, иначе <code>False</code>.",
      "starterCode": "# объяви класс Score\n",
      "tests": [
        {
          "call": "Score().points",
          "returns": 0
        },
        {
          "call": "(s := Score(), s.add(30), s.add(5), s.points)[-1]",
          "returns": 35
        },
        {
          "call": "(s := Score(), s.add(30), s.reset(), s.points)[-1]",
          "returns": 0
        },
        {
          "call": "(s := Score(), s.add(99), s.is_win())[-1]",
          "returns": false
        },
        {
          "call": "(s := Score(), s.add(100), s.is_win())[-1]",
          "returns": true
        }
      ],
      "hints": [
        "Нужны <code>__init__</code> и три метода. Все работают с одним атрибутом.",
        {
          "code": "class Score:\n    def __init__(self):\n        self.points = ___\n\n    def add(self, value):\n        ___\n\n    def reset(self):\n        ___\n\n    def is_win(self):\n        return ___"
        },
        {
          "code": "class Score:\n    def __init__(self):\n        self.points = 0\n\n    def add(self, value):\n        self.points += value\n\n    def reset(self):\n        self.points = 0\n\n    def is_win(self):\n        return self.points >= 100"
        }
      ]
    },
    {
      "id": "oop_meth_s1",
      "type": "code",
      "tier": "star",
      "title": "Объект в виде строки",
      "explanation": [
        "Метод <code>__str__</code> задаёт, что выведет <code>print</code> для объекта. Он должен вернуть строку, а не печатать её."
      ],
      "assignment": "Объяви класс <code>Hero</code> с атрибутами <code>name</code> и <code>health</code>, получаемыми при создании. Добавь <code>__str__</code>, чтобы <code>str(Hero(\"Арон\", 70))</code> давал <code>Арон: 70</code>.",
      "starterCode": "# объяви класс Hero\n",
      "tests": [
        {
          "call": "str(Hero(\"Арон\", 70))",
          "returns": "Арон: 70"
        },
        {
          "call": "str(Hero(\"Мира\", 0))",
          "returns": "Мира: 0"
        }
      ],
      "hints": [
        "Собери строку из двух атрибутов и верни её.",
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def __str__(self):\n        return f\"{___}: {___}\""
        },
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def __str__(self):\n        return f\"{self.name}: {self.health}\""
        }
      ],
      "optional": true
    }
  ]
});
