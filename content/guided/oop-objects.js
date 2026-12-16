window.COURSE_TOPICS = window.COURSE_TOPICS || [];
window.COURSE_TOPICS.push({
  "id": "oop_objects",
  "title": "Объекты и состояние",
  "minutes": 45,
  "items": [
    {
      "id": "oop_objects_memo",
      "type": "theory",
      "title": "Памятка: класс, экземпляр, self",
      "blocks": [
        {
          "type": "p",
          "html": "<b>Класс</b> описывает, какие данные и действия есть у объектов. <b>Экземпляр</b> — конкретный объект, созданный вызовом <code>Order(1)</code>. Метод <code>__init__</code> запускается при создании и задаёт начальное состояние."
        },
        {
          "type": "code",
          "code": "class Order:\n    def __init__(self, number):\n        self.number = number\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\norder = Order(1)\norder.add(\"кофе\", 150)\norder.add(\"булка\", 80)\nprint(order.number, order.total())",
          "output": "1 230"
        },
        {
          "type": "p",
          "html": "<code>self</code> — тот экземпляр, у которого вызвали метод. Данные в <code>self.items</code>, созданные в <code>__init__</code>, у каждого экземпляра свои."
        },
        {
          "type": "code",
          "code": "class Order:\n    def __init__(self, number):\n        self.number = number\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\norder = Order(1)\norder.add(\"кофе\", 150)\norder.add(\"булка\", 80)\nother = Order(2)\nprint(other.total(), order.total())",
          "output": "0 230"
        },
        {
          "type": "p",
          "html": "<b>Ловушка:</b> изменяемый атрибут, объявленный в теле класса (<code>items = {}</code> вне <code>__init__</code>), общий для всех экземпляров. Состояние экземпляра создавай в <code>__init__</code>."
        }
      ]
    },
    {
      "id": "oop_objects_predict_01",
      "type": "predict",
      "title": "Прогноз: две корзины",
      "explanation": [
        "Что выведет программа? Прежде чем запускать, прикинь, сколько товаров окажется в каждой корзине."
      ],
      "code": "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\na = Cart(\"Аня\")\nb = Cart(\"Борис\")\na.add(\"тетрадь\", 50)\nb.add(\"ручка\", 30)\na.add(\"пенал\", 120)\nprint(a.total(), b.total())",
      "expectedOutput": "170 30",
      "explain": "У каждого экземпляра свой словарь items, созданный в __init__. В корзине Ани тетрадь и пенал (50 + 120 = 170), в корзине Бориса только ручка (30)."
    },
    {
      "id": "oop_objects_predict_02",
      "type": "predict",
      "title": "Прогноз: словарь в теле класса",
      "explanation": [
        "Здесь items объявлен в теле класса. Что выведет программа?",
        "Сравни с предыдущим прогнозом: что изменилось?"
      ],
      "code": "class Cart:\n    items = {}\n\n    def __init__(self, owner):\n        self.owner = owner\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\na = Cart(\"Аня\")\nb = Cart(\"Борис\")\na.add(\"тетрадь\", 50)\nb.add(\"ручка\", 30)\nprint(a.total(), b.total())",
      "expectedOutput": "80 80",
      "explain": "Словарь items создан один раз вместе с классом, и оба экземпляра меняют один и тот же словарь. Поэтому обе корзины видят 50 + 30 = 80."
    },
    {
      "id": "oop_objects_fix_01",
      "type": "code",
      "kind": "fix",
      "title": "Починка: общая корзина",
      "explanation": [
        "Функция two_carts должна работать с двумя независимыми корзинами, но у Бориса оказываются товары Ани."
      ],
      "assignment": "Исправь класс Cart так, чтобы у каждого экземпляра был свой словарь items. Функцию two_carts не меняй: она создаёт корзины Ани и Бориса, добавляет в первую (name_a, price_a), во вторую (name_b, price_b) и возвращает список [сумма первой, сумма второй, число товаров в первой, число товаров во второй]. Если в обе корзины добавлен товар с одним названием, у каждой корзины он остаётся один и со своей ценой.",
      "starterCode": "class Cart:\n    items = {}\n\n    def __init__(self, owner):\n        self.owner = owner\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n\ndef two_carts(name_a, price_a, name_b, price_b):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    a.add(name_a, price_a)\n    b.add(name_b, price_b)\n    return [a.total(), b.total(), len(a.items), len(b.items)]\n",
      "hints": [
        "Где создаётся словарь items: один раз для класса или для каждого экземпляра?",
        "Состояние экземпляра создают в методе __init__.",
        "Перенеси строку items = {} в __init__ и напиши self.items = {}."
      ],
      "tests": [
        {
          "call": "two_carts('тетрадь', 50, 'ручка', 30)",
          "returns": [
            50,
            30,
            1,
            1
          ]
        },
        {
          "call": "two_carts('тетрадь', 50, 'тетрадь', 20)",
          "returns": [
            50,
            20,
            1,
            1
          ]
        },
        {
          "call": "two_carts('а', 0, 'б', 100)",
          "returns": [
            0,
            100,
            1,
            1
          ],
          "hidden": true
        },
        {
          "call": "(lambda cart: (cart.add('x', 1), cart.add('y', 2), cart.total())[-1])(Cart('Вика'))",
          "returns": 3,
          "hidden": true
        }
      ]
    },
    {
      "id": "oop_objects_code_01",
      "type": "code",
      "title": "Метод count и сборка корзины",
      "explanation": [
        "Новый метод работает с состоянием экземпляра через self."
      ],
      "assignment": "Допиши в классе Cart метод count(): он возвращает число позиций в корзине. Затем напиши функцию build_cart(owner, goods): она создаёт Cart для владельца owner, добавляет все товары из словаря goods (название: цена) и возвращает список [cart.count(), cart.total()]. Для пустого словаря результат [0, 0].",
      "starterCode": "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def count(self):\n        pass\n\n\ndef build_cart(owner, goods):\n    pass\n",
      "hints": [
        "Позиции корзины лежат в self.items.",
        "Число элементов словаря возвращает len(...).",
        "В build_cart пройди циклом по goods.items() и вызови cart.add(name, price)."
      ],
      "tests": [
        {
          "call": "build_cart('Аня', {'тетрадь': 50, 'ручка': 30})",
          "returns": [
            2,
            80
          ]
        },
        {
          "call": "build_cart('Борис', {})",
          "returns": [
            0,
            0
          ]
        },
        {
          "call": "build_cart('Вика', {'пенал': 120})",
          "returns": [
            1,
            120
          ],
          "hidden": true
        },
        {
          "call": "(lambda c: (c.add('a', 3), c.add('b', 4), [c.count(), c.total()])[-1])(Cart('Тест'))",
          "returns": [
            2,
            7
          ],
          "hidden": true
        }
      ],
      "astRequirements": {
        "require_calls": [
          "Cart",
          "add"
        ]
      }
    },
    {
      "id": "oop_objects_code_02",
      "type": "code",
      "title": "Удаление из одной корзины",
      "explanation": [
        "Метод меняет состояние только того экземпляра, у которого его вызвали."
      ],
      "assignment": "Напиши метод remove(name) класса Cart: если товар с таким названием есть, он удаляется и метод возвращает True; если товара нет, корзина не меняется и метод возвращает False. Затем напиши функцию remove_from_first(removed_name): она создаёт корзины a (Аня) и b (Борис), кладёт в каждую тетрадь за 50 и ручку за 30, вызывает a.remove(removed_name) и возвращает список [результат remove, сумма a, сумма b].",
      "starterCode": "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def remove(self, name):\n        pass\n\n\ndef remove_from_first(removed_name):\n    pass\n",
      "hints": [
        "Проверить наличие ключа в словаре можно через name in self.items.",
        "Удалить ключ можно через del self.items[name].",
        "Корзину b не трогай: её состояние должно остаться прежним."
      ],
      "tests": [
        {
          "call": "remove_from_first('ручка')",
          "returns": [
            true,
            50,
            80
          ]
        },
        {
          "call": "remove_from_first('пенал')",
          "returns": [
            false,
            80,
            80
          ]
        },
        {
          "call": "remove_from_first('тетрадь')",
          "returns": [
            true,
            30,
            80
          ],
          "hidden": true
        }
      ]
    },
    {
      "id": "oop_objects_star_01",
      "type": "code",
      "tier": "star",
      "optional": true,
      "title": "Объединение корзин",
      "explanation": [
        "Метод может принимать другой экземпляр как аргумент."
      ],
      "assignment": "Напиши метод merge(other) класса Cart: он переносит товары из корзины other в текущую. Если название уже есть в текущей корзине, остаётся большая цена. Корзина other не меняется. Затем напиши функцию merge_carts(first, second): a (Аня) собирается из словаря first, b (Борис) из словаря second; вызывается a.merge(b); функция возвращает [сумма a, сумма b, число позиций в a].",
      "starterCode": "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def count(self):\n        return len(self.items)\n\n    def merge(self, other):\n        pass\n\n\ndef merge_carts(first, second):\n    pass\n",
      "hints": [
        "У other тоже есть словарь items: пройди по other.items.items().",
        "Перед записью сравни цену с уже существующей, если название есть в self.items.",
        "Не изменяй other.items внутри merge."
      ],
      "tests": [
        {
          "call": "merge_carts({'тетрадь': 50, 'ручка': 30}, {'ручка': 40, 'пенал': 100})",
          "returns": [
            190,
            140,
            3
          ]
        },
        {
          "call": "merge_carts({}, {'а': 5})",
          "returns": [
            5,
            5,
            1
          ]
        },
        {
          "call": "merge_carts({'а': 9}, {'а': 3})",
          "returns": [
            9,
            3,
            1
          ],
          "hidden": true
        }
      ]
    }
  ]
});
