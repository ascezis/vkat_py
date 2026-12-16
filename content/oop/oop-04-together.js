/**
 * Тема: Объекты вместе
 * Модуль: классы, тема 4
 */

window.COURSE_TOPICS = window.COURSE_TOPICS || [];

window.COURSE_TOPICS.push({
  "id": "oop_together",
  "title": "Объекты вместе",
  "minutes": 45,
  "items": [
    {
      "id": "oop_tog_t1",
      "type": "theory",
      "title": "Объект хранит объекты",
      "blocks": [
        {
          "type": "p",
          "html": "В атрибуте можно хранить что угодно, в том числе другие объекты. Например, отряд хранит список персонажей."
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\nparty = Party()\nparty.add(Hero(\"Арон\", 100))\nparty.add(Hero(\"Мира\", 80))\nprint(len(party.heroes))\nprint(party.heroes[1].name)",
          "output": "2\nМира"
        },
        {
          "type": "p",
          "html": "Читай длинную запись слева направо: <code>party.heroes</code> это список, <code>party.heroes[1]</code> это персонаж из него, <code>party.heroes[1].name</code> это имя персонажа."
        },
        {
          "type": "note",
          "html": "Каждый класс отвечает за своё: персонаж знает про своё здоровье, отряд знает, кто в нём состоит."
        }
      ]
    },
    {
      "id": "oop_tog_c1",
      "type": "code",
      "tier": "warmup",
      "title": "Пополнение отряда",
      "explanation": [
        "Отряду нужен метод, принимающий нового участника."
      ],
      "assignment": "Допиши метод <code>add(self, hero)</code>: он добавляет переданного персонажа в список <code>self.heroes</code>.",
      "starterCode": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        pass\n",
      "tests": [
        {
          "call": "(p := Party(), p.add(Hero(\"a\", 1)), len(p.heroes))[-1]",
          "returns": 1
        },
        {
          "call": "(p := Party(), p.add(Hero(\"a\", 1)), p.add(Hero(\"b\", 2)), p.heroes[1].name)[-1]",
          "returns": "b"
        }
      ],
      "hints": [
        "Это обычный список, только лежит он в атрибуте.",
        {
          "code": "def add(self, hero):\n    self.heroes.___(___)"
        },
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)"
        }
      ]
    },
    {
      "id": "oop_tog_p1",
      "type": "predict",
      "title": "Тот же персонаж в списке",
      "explanation": [
        "Что выведет программа?"
      ],
      "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\nhero = Hero(\"Лия\", 100)\nparty = Party()\nparty.add(hero)\nhero.health = 40\nprint(party.heroes[0].health)",
      "expectedOutput": "40",
      "explain": "В список попал не копия персонажа, а тот же самый объект. Изменение через имя <code>hero</code> видно и через отряд."
    },
    {
      "id": "oop_tog_t2",
      "type": "theory",
      "title": "Обход объектов и разговор между ними",
      "blocks": [
        {
          "type": "p",
          "html": "Чтобы посчитать что-то по всему отряду, метод проходит по списку и у каждого объекта читает атрибут или вызывает метод."
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def total_health(self):\n        total = 0\n        for hero in self.heroes:\n            total += hero.health\n        return total\n\nparty = Party()\nparty.add(Hero(\"Арон\", 30))\nparty.add(Hero(\"Мира\", 50))\nprint(party.total_health())",
          "output": "80"
        },
        {
          "type": "p",
          "html": "Метод может получить другой объект параметром и изменить его через его же метод."
        },
        {
          "type": "code",
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def attack(self, other):\n        other.take_damage(10)\n\na = Hero(\"Арон\", 100)\nb = Hero(\"Борис\", 100)\na.attack(b)\nprint(a.health)\nprint(b.health)",
          "output": "100\n90"
        }
      ]
    },
    {
      "id": "oop_tog_p2",
      "type": "predict",
      "title": "Урон всему отряду",
      "explanation": [
        "Что выведет программа?"
      ],
      "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def hit_all(self, damage):\n        for hero in self.heroes:\n            hero.health -= damage\n\nfirst = Hero(\"a\", 50)\nsecond = Hero(\"b\", 20)\noutsider = Hero(\"c\", 70)\nparty = Party()\nparty.add(first)\nparty.add(second)\nparty.hit_all(10)\nprint(first.health)\nprint(second.health)\nprint(outsider.health)",
      "expectedOutput": "40\n10\n70",
      "explain": "Метод обходит только тех, кого добавили в отряд. <code>outsider</code> в списке не был."
    },
    {
      "id": "oop_tog_q1",
      "type": "quiz",
      "title": "Где место действию",
      "question": "Нужно узнать, сколько персонажей отряда ещё в строю. Где лучше записать этот метод?",
      "options": [
        "В классе Hero",
        "В классе Party",
        "В каждом объекте отдельно",
        "Метод здесь невозможен"
      ],
      "correct": 1,
      "explain": "Вопрос про весь отряд, а список участников есть у <code>Party</code>. Один персонаж ничего не знает об остальных."
    },
    {
      "id": "oop_tog_f1",
      "type": "code",
      "tier": "main",
      "title": "Список вместо персонажа",
      "explanation": [
        "Программа останавливается с <code>AttributeError</code> при подсчёте."
      ],
      "assignment": "Исправь метод <code>total_health</code>, чтобы программа вывела 80.",
      "starterCode": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def total_health(self):\n        total = 0\n        for hero in self.heroes:\n            total += self.heroes.health\n        return total\n\nparty = Party()\nparty.add(Hero(\"Арон\", 30))\nparty.add(Hero(\"Мира\", 50))\nprint(party.total_health())\n",
      "tests": [
        {
          "call": "(p := Party(), p.add(Hero(\"a\", 7)), p.total_health())[-1]",
          "returns": 7
        },
        {
          "call": "Party().total_health()",
          "returns": 0,
          "hidden": true
        }
      ],
      "hints": [
        "У кого есть здоровье: у списка или у одного персонажа из него?",
        {
          "code": "total += ___.health"
        },
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def total_health(self):\n        total = 0\n        for hero in self.heroes:\n            total += hero.health\n        return total\n\nparty = Party()\nparty.add(Hero(\"Арон\", 30))\nparty.add(Hero(\"Мира\", 50))\nprint(party.total_health())"
        }
      ],
      "kind": "fix",
      "expectedOutput": "80"
    },
    {
      "id": "oop_tog_c2",
      "type": "code",
      "tier": "main",
      "title": "Кто в строю",
      "explanation": [
        "Метод отряда отбирает участников по условию."
      ],
      "assignment": "Добавь в класс <code>Party</code> метод <code>alive_names(self)</code>. Он возвращает список имён персонажей, у которых здоровье больше 0, в порядке добавления.",
      "starterCode": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    # напиши метод alive_names\n",
      "tests": [
        {
          "call": "(p := Party(), p.add(Hero(\"a\", 5)), p.add(Hero(\"b\", 0)), p.add(Hero(\"c\", 1)), \",\".join(p.alive_names()))[-1]",
          "returns": "a,c"
        },
        {
          "call": "(p := Party(), p.add(Hero(\"b\", 0)), len(p.alive_names()))[-1]",
          "returns": 0
        },
        {
          "call": "len(Party().alive_names())",
          "returns": 0,
          "hidden": true
        }
      ],
      "hints": [
        "Заведи пустой список, пройди по участникам и добавляй имя, если условие выполнено.",
        {
          "code": "def alive_names(self):\n    names = []\n    for hero in self.heroes:\n        if ___:\n            names.append(___)\n    return ___"
        },
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def alive_names(self):\n        names = []\n        for hero in self.heroes:\n            if hero.health > 0:\n                names.append(hero.name)\n        return names"
        }
      ]
    },
    {
      "id": "oop_tog_c3",
      "type": "code",
      "tier": "main",
      "title": "Корзина покупок",
      "explanation": [
        "Тот же приём в другой ситуации: корзина хранит товары."
      ],
      "assignment": "Объяви класс <code>Product</code> с атрибутами <code>title</code> и <code>price</code>, получаемыми при создании. Объяви класс <code>Cart</code>: новая корзина пуста, метод <code>add(self, product)</code> добавляет товар, метод <code>total(self)</code> возвращает сумму цен.",
      "starterCode": "# объяви классы Product и Cart\n",
      "tests": [
        {
          "call": "Cart().total()",
          "returns": 0
        },
        {
          "call": "(c := Cart(), c.add(Product(\"чай\", 100)), c.add(Product(\"мёд\", 250)), c.total())[-1]",
          "returns": 350
        },
        {
          "call": "(a := Cart(), b := Cart(), a.add(Product(\"чай\", 100)), b.total())[-1]",
          "returns": 0
        }
      ],
      "hints": [
        "Устройство такое же, как у отряда: список в <code>__init__</code>, метод добавления и метод с циклом.",
        {
          "code": "class Product:\n    def __init__(self, title, price):\n        ___\n\nclass Cart:\n    def __init__(self):\n        self.items = ___\n\n    def add(self, product):\n        ___\n\n    def total(self):\n        result = 0\n        for product in self.items:\n            result += ___\n        return result"
        },
        {
          "code": "class Product:\n    def __init__(self, title, price):\n        self.title = title\n        self.price = price\n\nclass Cart:\n    def __init__(self):\n        self.items = []\n\n    def add(self, product):\n        self.items.append(product)\n\n    def total(self):\n        result = 0\n        for product in self.items:\n            result += product.price\n        return result"
        }
      ]
    },
    {
      "id": "oop_tog_s1",
      "type": "code",
      "tier": "star",
      "title": "Самый слабый",
      "explanation": [
        "Метод может вернуть сам объект."
      ],
      "assignment": "Добавь в <code>Party</code> метод <code>weakest(self)</code>. Он возвращает персонажа с наименьшим здоровьем среди тех, у кого оно больше 0. Если таких нет, возвращает <code>None</code>.",
      "starterCode": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    # напиши метод weakest\n",
      "tests": [
        {
          "call": "(p := Party(), p.add(Hero(\"a\", 50)), p.add(Hero(\"b\", 0)), p.add(Hero(\"c\", 10)), p.weakest().name)[-1]",
          "returns": "c"
        },
        {
          "call": "(p := Party(), p.add(Hero(\"b\", 0)), p.weakest() is None)[-1]",
          "returns": true
        },
        {
          "call": "Party().weakest() is None",
          "returns": true,
          "hidden": true
        },
        {
          "call": "(p := Party(), p.add(Hero(\"a\", 50)), p.add(Hero(\"b\", 1)), p.add(Hero(\"c\", 10)), p.weakest().name)[-1]",
          "returns": "b",
          "hidden": true
        }
      ],
      "hints": [
        "Начни с <code>None</code> и заменяй кандидата, когда найден живой персонаж слабее.",
        {
          "code": "def weakest(self):\n    best = None\n    for hero in self.heroes:\n        if hero.health > 0 and (best is None or ___):\n            best = ___\n    return best"
        },
        {
          "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def weakest(self):\n        best = None\n        for hero in self.heroes:\n            if hero.health > 0 and (best is None or hero.health < best.health):\n                best = hero\n        return best"
        }
      ],
      "optional": true
    }
  ]
});
