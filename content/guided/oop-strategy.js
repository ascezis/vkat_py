window.COURSE_TOPICS = window.COURSE_TOPICS || [];
window.COURSE_TOPICS.push({
  "id": "oop_strategy",
  "title": "Композиция и Стратегия",
  "minutes": 45,
  "items": [
    {
      "id": "oop_strategy_memo",
      "type": "theory",
      "title": "Памятка: Стратегия и композиция",
      "blocks": [
        {
          "type": "p",
          "html": "Цепочка <code>if</code> в заказе растёт с каждым новым правилом скидки, и код заказа приходится править. <b>Стратегия</b>: заказ получает объект-правило и делегирует ему расчёт через единый метод <code>discount(amount)</code>. Сумма в целых рублях, скидка округляется вниз (<code>//</code>)."
        },
        {
          "type": "code",
          "code": "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\nprint(Order(2000, NoDiscount()).total(), Order(2000, PercentDiscount(10)).total())",
          "output": "2000 1800"
        },
        {
          "type": "p",
          "html": "Новое правило — новый класс с тем же методом. Класс <code>Order</code> не меняется."
        },
        {
          "type": "code",
          "code": "class Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\nprint(Order(2000, FixedDiscount(500)).total())",
          "output": "1500"
        },
        {
          "type": "p",
          "html": "Правило из одной строки и без настроек проще оставить функцией или условием. Стратегия нужна, когда правил несколько, они растут или хранят свои настройки."
        },
        {
          "type": "code",
          "code": "def total_with_bonus(amount):\n    if amount >= 2000:\n        return amount - 100\n    return amount\n\nprint(total_with_bonus(2500), total_with_bonus(1500))",
          "output": "2400 1500"
        }
      ]
    },
    {
      "id": "oop_strategy_predict_01",
      "type": "predict",
      "title": "Прогноз: фиксированная скидка",
      "explanation": [
        "Что выведет программа? Обрати внимание на размер скидки и сумму заказа."
      ],
      "code": "class FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\nprint(Order(300, FixedDiscount(500)).total(), Order(2000, FixedDiscount(500)).total())",
      "expectedOutput": "0 1500",
      "explain": "Скидка не больше суммы заказа: min(500, 300) = 300, итог 0. Для заказа в 2000 скидка 500, итог 1500."
    },
    {
      "id": "oop_strategy_predict_02",
      "type": "predict",
      "title": "Прогноз: смена правила на лету",
      "explanation": [
        "Что выведет программа? Заказ один, правило меняется между двумя вызовами."
      ],
      "code": "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\norder = Order(999, NoDiscount())\nprint(order.total())\norder.rule = PercentDiscount(15)\nprint(order.total())",
      "expectedOutput": "999\n850",
      "explain": "Сначала правило NoDiscount, итог 999. Затем правило заменено: 999 * 15 // 100 = 149, итог 999 - 149 = 850. Заказ не менялся, поменялся подставленный объект."
    },
    {
      "id": "oop_strategy_quiz_01",
      "type": "quiz",
      "title": "Нужна ли стратегия",
      "question": "Есть одно правило: при сумме от 2000 скидка 100. Оно не меняется и не имеет настроек. Что разумнее?",
      "options": [
        "Три класса-стратегии и отдельная фабрика",
        "Обычное условие или небольшая функция",
        "Наследование от базового класса заказа",
        "Глобальная переменная с названием правила"
      ],
      "correct": 1,
      "explain": "Для одного простого правила достаточно условия или функции. Стратегия окупается, когда вариантов расчёта несколько и они добавляются со временем."
    },
    {
      "id": "oop_strategy_fix_01",
      "type": "code",
      "kind": "fix",
      "title": "Починка: заказ игнорирует правило",
      "explanation": [
        "Функция checkout выбирает правило, но итоговая цена всегда считается со скидкой 10%."
      ],
      "assignment": "Исправь класс Order так, чтобы он использовал правило, переданное в конструктор. Функцию checkout не меняй: при percent равном 0 она берёт NoDiscount, иначе PercentDiscount(percent), и возвращает итог заказа. Скидка считается целочисленно, округление вниз.",
      "starterCode": "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = PercentDiscount(10)\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\ndef checkout(amount, percent):\n    if percent == 0:\n        rule = NoDiscount()\n    else:\n        rule = PercentDiscount(percent)\n    return Order(amount, rule).total()\n",
      "hints": [
        "Посмотри, чему равно self.rule в __init__.",
        "Конструктор получает аргумент rule, но не использует его.",
        "Замени строку на self.rule = rule."
      ],
      "tests": [
        {
          "call": "checkout(2000, 0)",
          "returns": 2000
        },
        {
          "call": "checkout(2000, 25)",
          "returns": 1500
        },
        {
          "call": "checkout(999, 15)",
          "returns": 850,
          "hidden": true
        }
      ]
    },
    {
      "id": "oop_strategy_code_01",
      "type": "code",
      "title": "Новое правило: скидка от порога",
      "explanation": [
        "Добавь новую стратегию, не меняя класс Order."
      ],
      "assignment": "Напиши класс ThresholdDiscount(limit, value) с методом discount(amount): если amount >= limit, скидка равна value, но не больше amount; иначе скидка 0. Затем напиши функцию total_with_threshold(amount, limit, value): она создаёт Order с этим правилом и возвращает итог. Граница включена: при amount равном limit скидка применяется.",
      "starterCode": "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass ThresholdDiscount:\n    pass\n\n\ndef total_with_threshold(amount, limit, value):\n    pass\n",
      "hints": [
        "Правило — класс с методом discount(self, amount), как у PercentDiscount.",
        "Настройки limit и value сохрани в __init__ через self.",
        "Класс Order менять не нужно: передай ему объект правила."
      ],
      "tests": [
        {
          "call": "total_with_threshold(3000, 2000, 300)",
          "returns": 2700
        },
        {
          "call": "total_with_threshold(1999, 2000, 300)",
          "returns": 1999
        },
        {
          "call": "total_with_threshold(100, 50, 500)",
          "returns": 0
        },
        {
          "call": "total_with_threshold(2000, 2000, 300)",
          "returns": 1700,
          "hidden": true
        }
      ]
    },
    {
      "id": "oop_strategy_code_02",
      "type": "code",
      "title": "Выбор лучшей скидки",
      "explanation": [
        "Стратегия может сама содержать другие стратегии и делегировать им расчёт."
      ],
      "assignment": "Напиши класс BestOf(rules): он хранит список правил, а его метод discount(amount) возвращает наибольшую скидку среди них; для пустого списка скидка 0. Затем напиши функцию best_of_total(amount, percent, fixed): она создаёт Order с правилом BestOf из PercentDiscount(percent) и FixedDiscount(fixed) и возвращает итог. Скидки считай через методы discount правил, не повторяя их формулы.",
      "starterCode": "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass BestOf:\n    pass\n\n\ndef best_of_total(amount, percent, fixed):\n    pass\n",
      "hints": [
        "BestOf хранит список rules и в discount обходит его циклом.",
        "У каждого правила спроси rule.discount(amount) и запомни максимум.",
        "Начни с best = 0, чтобы пустой список давал 0."
      ],
      "tests": [
        {
          "call": "best_of_total(1000, 10, 50)",
          "returns": 900
        },
        {
          "call": "best_of_total(1000, 5, 200)",
          "returns": 800
        },
        {
          "call": "best_of_total(1000, 0, 0)",
          "returns": 1000
        },
        {
          "call": "best_of_total(100, 10, 500)",
          "returns": 0,
          "hidden": true
        },
        {
          "call": "BestOf([]).discount(500)",
          "returns": 0,
          "hidden": true
        }
      ]
    },
    {
      "id": "oop_strategy_star_01",
      "type": "code",
      "tier": "star",
      "optional": true,
      "title": "Скидки друг за другом",
      "explanation": [
        "Правила можно не выбирать, а применять по очереди к оставшейся сумме."
      ],
      "assignment": "Напиши класс Stacked(rules): его метод discount(amount) применяет правила по порядку, каждое к сумме, оставшейся после предыдущих, и возвращает общую скидку (исходная сумма минус остаток). Затем напиши функцию stacked_total(amount, percent, fixed): правило Stacked из PercentDiscount(percent), затем FixedDiscount(fixed), итог через Order. Остаток не может стать отрицательным.",
      "starterCode": "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass Stacked:\n    pass\n\n\ndef stacked_total(amount, percent, fixed):\n    pass\n",
      "hints": [
        "Заведи переменную remaining = amount и уменьшай её в цикле.",
        "Каждому правилу передавай remaining, а не исходную сумму.",
        "Общая скидка равна amount - remaining."
      ],
      "tests": [
        {
          "call": "stacked_total(1000, 10, 50)",
          "returns": 850
        },
        {
          "call": "stacked_total(100, 50, 80)",
          "returns": 0
        },
        {
          "call": "stacked_total(999, 15, 100)",
          "returns": 750,
          "hidden": true
        }
      ]
    }
  ]
});
