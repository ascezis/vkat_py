/**
 * Тема: Наследование
 * Модуль: классы, тема 5
 */

window.COURSE_TOPICS = window.COURSE_TOPICS || [];

window.COURSE_TOPICS.push({
  "id": "oop_inheritance",
  "title": "Наследование",
  "minutes": 45,
  "items": [
    {
      "id": "oop_inh_t1",
      "type": "theory",
      "title": "Класс на основе класса",
      "blocks": [
        {
          "type": "p",
          "html": "Воину и лекарю нужны имя, здоровье и получение урона. Копировать этот код в два класса неудобно: правку придётся делать дважды."
        },
        {
          "type": "p",
          "html": "<b>Наследование</b> позволяет создать класс на основе другого. Родительский класс указывают в скобках."
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Warrior(Hero):\n    pass\n\nw = Warrior(\"Арон\", 100)\nw.take_damage(30)\nprint(w.health)\nprint(w.action())",
          "output": "70\nждёт"
        },
        {
          "type": "p",
          "html": "<code>Warrior</code> ничего не объявил сам, но получил от <code>Hero</code> и <code>__init__</code>, и методы."
        },
        {
          "type": "p",
          "html": "Наследник может добавить новый метод или <b>переопределить</b> родительский: записать метод с тем же именем."
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Warrior(Hero):\n    def action(self):\n        return \"атакует\"\n\nprint(Warrior(\"Арон\", 100).action())\nprint(Hero(\"Мира\", 80).action())",
          "output": "атакует\nждёт"
        }
      ]
    },
    {
      "id": "oop_inh_c1",
      "type": "code",
      "tier": "warmup",
      "title": "Лекарь",
      "explanation": [
        "Класс <code>Hero</code> уже готов."
      ],
      "assignment": "Объяви класс <code>Healer</code>, наследник <code>Hero</code>. Переопредели метод <code>action</code>, чтобы он возвращал строку <code>\"лечит\"</code>.",
      "starterCode": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\n# объяви класс Healer\n",
      "tests": [
        {
          "call": "Healer(\"a\", 5).action()",
          "returns": "лечит"
        },
        {
          "call": "isinstance(Healer(\"a\", 5), Hero)",
          "returns": true
        },
        {
          "call": "Hero(\"a\", 5).action()",
          "returns": "ждёт"
        }
      ],
      "hints": [
        "Родитель указывается в скобках после имени класса, а метод называется так же, как у родителя.",
        {
          "code": "class Healer(___):\n    def ___(self):\n        return ___"
        },
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Healer(Hero):\n    def action(self):\n        return \"лечит\""
        }
      ]
    },
    {
      "id": "oop_inh_p1",
      "type": "predict",
      "title": "Какой метод выберется",
      "explanation": [
        "Что выведет программа?"
      ],
      "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Warrior(Hero):\n    def action(self):\n        return \"атакует\"\n\nclass Healer(Hero):\n    pass\n\nfor hero in [Warrior(\"a\", 1), Healer(\"b\", 1), Hero(\"c\", 1)]:\n    print(hero.action())",
      "expectedOutput": "атакует\nждёт\nждёт",
      "explain": "Python сначала ищет метод в классе объекта, а если там его нет, в родительском. У <code>Healer</code> своего <code>action</code> нет, поэтому берётся метод <code>Hero</code>."
    },
    {
      "id": "oop_inh_t2",
      "type": "theory",
      "title": "super(): дополнить, а не заменить",
      "blocks": [
        {
          "type": "p",
          "html": "Если наследнику нужен свой <code>__init__</code> с дополнительными данными, родительский сам уже не вызовется. Его вызывают через <code>super()</code>."
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Warrior(Hero):\n    def __init__(self, name, health, armor):\n        super().__init__(name, health)\n        self.armor = armor\n\nw = Warrior(\"Арон\", 100, 5)\nprint(w.name)\nprint(w.armor)",
          "output": "Арон\n5"
        },
        {
          "type": "p",
          "html": "Так же можно дополнить обычный метод: изменить значение и передать работу родителю."
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Knight(Hero):\n    def take_damage(self, damage):\n        super().take_damage(damage // 2)\n\nk = Knight(\"Борис\", 100)\nk.take_damage(30)\nprint(k.health)",
          "output": "85"
        },
        {
          "type": "note",
          "html": "Наследуй, когда про новый класс можно честно сказать «это тоже персонаж». Отряд не является персонажем, он хранит персонажей. Там нужен список в атрибуте, как в прошлой теме."
        }
      ]
    },
    {
      "id": "oop_inh_p2",
      "type": "predict",
      "title": "Порядок действий с super()",
      "explanation": [
        "Что выведет программа?"
      ],
      "code": "class Hero:\n    def greet(self):\n        print(\"Я персонаж\")\n\nclass Warrior(Hero):\n    def greet(self):\n        print(\"Приветствую\")\n        super().greet()\n        print(\"Я воин\")\n\nWarrior().greet()",
      "expectedOutput": "Приветствую\nЯ персонаж\nЯ воин",
      "explain": "Строки метода выполняются по порядку. Родительский метод запускается там, где стоит <code>super().greet()</code>, а не обязательно в начале."
    },
    {
      "id": "oop_inh_q1",
      "type": "quiz",
      "title": "Наследовать или хранить",
      "question": "Есть класс <code>Hero</code>. Для чего из перечисленного подходит наследование?",
      "options": [
        "Отряд из нескольких персонажей",
        "Рюкзак персонажа",
        "Лучник, который стреляет вместо обычного действия",
        "Список имён персонажей"
      ],
      "correct": 2,
      "explain": "Лучник сам является персонажем и меняет часть поведения. Отряд и рюкзак персонажами не являются: отряд их хранит, а рюкзак принадлежит одному из них."
    },
    {
      "id": "oop_inh_f1",
      "type": "code",
      "tier": "main",
      "title": "Воин без имени",
      "explanation": [
        "Программа останавливается с <code>AttributeError</code>."
      ],
      "assignment": "Исправь класс <code>Warrior</code>, чтобы программа вывела имя и броню. Используй <code>super()</code>.",
      "starterCode": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Warrior(Hero):\n    def __init__(self, name, health, armor):\n        self.armor = armor\n\nw = Warrior(\"Арон\", 100, 5)\nprint(w.name)\nprint(w.armor)\n",
      "astRequirements": { "require_calls": ["super"] },
      "tests": [
        {
          "call": "Warrior(\"Мира\", 7, 1).name",
          "returns": "Мира"
        },
        {
          "call": "Warrior(\"Мира\", 7, 1).health",
          "returns": 7
        }
      ],
      "testCode": `class ParentProbe(Hero):
    def __init__(self, name, health):
        super().__init__(name, health)
        self.parent_initialized = True

class CheckedWarrior(Warrior, ParentProbe):
    pass

assert getattr(CheckedWarrior("Арон", 20, 1), "parent_initialized", False), "В Warrior.__init__ вызови super().__init__."`,
      "hints": [
        "Свой <code>__init__</code> заменил родительский. Кто теперь сохраняет имя и здоровье?",
        {
          "code": "super().___(___, ___)"
        },
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Warrior(Hero):\n    def __init__(self, name, health, armor):\n        super().__init__(name, health)\n        self.armor = armor\n\nw = Warrior(\"Арон\", 100, 5)\nprint(w.name)\nprint(w.armor)"
        }
      ],
      "kind": "fix",
      "expectedOutput": "Арон\n5"
    },
    {
      "id": "oop_inh_c2",
      "type": "code",
      "tier": "main",
      "title": "Рыцарь в броне",
      "explanation": [
        "Наследник может изменить значение перед тем, как отдать его родителю."
      ],
      "assignment": "Объяви класс <code>Knight</code>, наследник <code>Hero</code>. Переопредели <code>take_damage(self, damage)</code>: урон уменьшается на 5, но не становится меньше 0, а затем передаётся родительскому методу через <code>super()</code>.",
      "starterCode": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\n# объяви класс Knight\n",
      "astRequirements": { "require_calls": ["super"] },
      "tests": [
        {
          "call": "(k := Knight(\"a\", 50), k.take_damage(20), k.health)[-1]",
          "returns": 35
        },
        {
          "call": "(k := Knight(\"a\", 50), k.take_damage(3), k.health)[-1]",
          "returns": 50
        }
      ],
      "testCode": `class ParentProbe(Hero):
    def take_damage(self, damage):
        self.forwarded_damage = damage

class CheckedKnight(Knight, ParentProbe):
    pass

knight = CheckedKnight("Арон", 50)
knight.take_damage(20)
assert getattr(knight, "forwarded_damage", None) == 15, "Передай уменьшенный урон в super().take_damage."`,
      "hints": [
        "Посчитай уменьшенный урон, замени отрицательное значение нулём и вызови родительский метод.",
        {
          "code": "class Knight(Hero):\n    def take_damage(self, damage):\n        reduced = damage - ___\n        if reduced < 0:\n            reduced = ___\n        super().___(___)"
        },
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Knight(Hero):\n    def take_damage(self, damage):\n        reduced = damage - 5\n        if reduced < 0:\n            reduced = 0\n        super().take_damage(reduced)"
        }
      ]
    },
    {
      "id": "oop_inh_c3",
      "type": "code",
      "tier": "main",
      "title": "Два вида доставки",
      "explanation": [
        "Напиши родителя и наследника самостоятельно, в новой ситуации."
      ],
      "assignment": "Объяви класс <code>Order</code>: при создании получает <code>price</code>, метод <code>total(self)</code> возвращает <code>price</code>. Объяви наследника <code>DeliveryOrder</code>: при создании получает <code>price</code> и <code>fee</code>, а его <code>total(self)</code> возвращает цену заказа вместе с доставкой. В обоих методах наследника используй <code>super()</code>.",
      "starterCode": "# объяви классы Order и DeliveryOrder\n",
      "astRequirements": { "require_calls": ["super"] },
      "tests": [
        {
          "call": "Order(500).total()",
          "returns": 500
        },
        {
          "call": "DeliveryOrder(500, 150).total()",
          "returns": 650
        },
        {
          "call": "isinstance(DeliveryOrder(1, 1), Order)",
          "returns": true
        }
      ],
      "testCode": `class ParentProbe(Order):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.parent_initialized = True

    def total(self):
        return 101

class CheckedChild(DeliveryOrder, ParentProbe):
    pass

child = CheckedChild(80, 5)
assert getattr(child, "parent_initialized", False), "В DeliveryOrder.__init__ вызови super().__init__."
assert child.total() == 106, "Используй результат super().total()."`,
      "hints": [
        "Родитель сохраняет цену и умеет её вернуть. Наследник добавляет только то, что связано с доставкой.",
        {
          "code": "class Order:\n    def __init__(self, price):\n        ___\n\n    def total(self):\n        return ___\n\nclass DeliveryOrder(Order):\n    def __init__(self, price, fee):\n        super().___\n        self.fee = fee\n\n    def total(self):\n        return super().___ + ___"
        },
        {
          "code": "class Order:\n    def __init__(self, price):\n        self.price = price\n\n    def total(self):\n        return self.price\n\nclass DeliveryOrder(Order):\n    def __init__(self, price, fee):\n        super().__init__(price)\n        self.fee = fee\n\n    def total(self):\n        return super().total() + self.fee"
        }
      ]
    },
    {
      "id": "oop_inh_s1",
      "type": "code",
      "tier": "star",
      "title": "Отряд действует",
      "explanation": [
        "Один цикл может работать с разными классами, если у всех есть метод с одним именем."
      ],
      "assignment": "Объяви наследников <code>Hero</code>: <code>Warrior</code> с действием <code>\"атакует\"</code> и <code>Healer</code> с действием <code>\"лечит\"</code>. Напиши функцию <code>report(heroes)</code>, которая возвращает список строк вида <code>имя: действие</code>. Проверять класс объекта внутри функции не нужно.",
      "starterCode": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\n# объяви Warrior, Healer и report(heroes)\n",
      "tests": [
        {
          "call": "\"; \".join(report([Warrior(\"a\", 1), Healer(\"b\", 1), Hero(\"c\", 1)]))",
          "returns": "a: атакует; b: лечит; c: ждёт"
        },
        {
          "call": "len(report([]))",
          "returns": 0,
          "hidden": true
        }
      ],
      "hints": [
        "У каждого объекта вызови <code>action()</code>: подходящий метод Python выберет сам.",
        {
          "code": "def report(heroes):\n    lines = []\n    for hero in heroes:\n        lines.append(f\"{___}: {___}\")\n    return lines"
        },
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Warrior(Hero):\n    def action(self):\n        return \"атакует\"\n\nclass Healer(Hero):\n    def action(self):\n        return \"лечит\"\n\ndef report(heroes):\n    lines = []\n    for hero in heroes:\n        lines.append(f\"{hero.name}: {hero.action()}\")\n    return lines"
        }
      ],
      "optional": true
    }
  ]
});
