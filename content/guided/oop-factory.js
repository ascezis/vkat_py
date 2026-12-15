window.COURSE_TOPICS = window.COURSE_TOPICS || [];
window.COURSE_TOPICS.push({
  "id": "oop_factory",
  "title": "Фабрика и выбор решения",
  "minutes": 45,
  "items": [
    {
      "id": "oop_factory_memo",
      "type": "theory",
      "title": "Памятка: простая фабрика",
      "blocks": [
        {
          "type": "p",
          "html": "<b>Простая фабрика</b> — функция, которая по строке из настройки выбирает класс и создаёт объект. Код заказа не знает, какие классы существуют. Здесь доставка — объект с методом <code>cost(weight)</code>, вес в целых килограммах."
        },
        {
          "type": "code",
          "code": "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Pickup()\n    if kind == \"courier\":\n        return Courier()\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\nsettings = {\"delivery\": \"courier\"}\ndelivery = make_delivery(settings[\"delivery\"])\nprint(delivery.cost(3))",
          "output": "350"
        },
        {
          "type": "p",
          "html": "Неизвестную настройку не скрываем: фабрика вызывает <code>ValueError</code>. Конструкция <code>try/except</code> выполняет блок <code>except</code>, если в блоке <code>try</code> возникла такая ошибка."
        },
        {
          "type": "code",
          "code": "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Pickup()\n    if kind == \"courier\":\n        return Courier()\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\ntry:\n    make_delivery(\"drone\")\nexcept ValueError as error:\n    print(error)",
          "output": "неизвестная доставка: drone"
        },
        {
          "type": "p",
          "html": "Когда вариантов много, цепочку <code>if</code> заменяет словарь «строка → класс»."
        },
        {
          "type": "code",
          "code": "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\nDELIVERIES = {\"pickup\": Pickup, \"courier\": Courier, \"post\": Post}\n\n\ndef make_delivery(kind):\n    if kind not in DELIVERIES:\n        raise ValueError(\"неизвестная доставка: \" + kind)\n    return DELIVERIES[kind]()\n\nprint(make_delivery(\"post\").cost(2))",
          "output": "140"
        },
        {
          "type": "p",
          "html": "<b>Фабрика выбирает и создаёт объект. Стратегия определяет поведение, которое объект выполняет.</b> В примере <code>Courier</code> — стратегия расчёта доставки, а <code>make_delivery</code> — фабрика, которая её выбирает."
        }
      ]
    },
    {
      "id": "oop_factory_predict_01",
      "type": "predict",
      "title": "Прогноз: три настройки",
      "explanation": [
        "Что выведет программа? Для каждой настройки посчитай стоимость доставки двух килограммов."
      ],
      "code": "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Pickup()\n    if kind == \"courier\":\n        return Courier()\n    if kind == \"post\":\n        return Post()\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\nfor kind in [\"pickup\", \"courier\", \"post\"]:\n    print(kind, make_delivery(kind).cost(2))",
      "expectedOutput": "pickup 0\ncourier 300\npost 140",
      "explain": "Самовывоз стоит 0, курьер 200 + 50 * 2 = 300, почта 100 + 20 * 2 = 140."
    },
    {
      "id": "oop_factory_predict_02",
      "type": "predict",
      "title": "Прогноз: неизвестная настройка",
      "explanation": [
        "Что выведет программа? Внимание на вторую настройку в списке."
      ],
      "code": "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Pickup()\n    if kind == \"courier\":\n        return Courier()\n    if kind == \"post\":\n        return Post()\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\nfor kind in [\"post\", \"drone\", \"pickup\"]:\n    try:\n        print(make_delivery(kind).cost(1))\n    except ValueError:\n        print(\"ошибка\")",
      "expectedOutput": "120\nошибка\n0",
      "explain": "Почта: 100 + 20 * 1 = 120. Строка drone неизвестна, фабрика вызывает ValueError, срабатывает except и печатается слово ошибка. Цикл продолжается, самовывоз даёт 0."
    },
    {
      "id": "oop_factory_quiz_01",
      "type": "quiz",
      "title": "Фабрика или стратегия",
      "question": "В настройке заказа записана строка \"express\". Нужно получить объект с методом cost. Чья это задача?",
      "options": [
        "Стратегии: она создаёт объект по строке",
        "Простой фабрики: она выбирает класс и создаёт объект",
        "Атрибута класса: он хранит строку",
        "Метода cost: он выбирает класс"
      ],
      "correct": 1,
      "explain": "Выбор и создание объекта по настройке делает фабрика. Метод cost относится к стратегии: он определяет, как считается стоимость."
    },
    {
      "id": "oop_factory_fix_01",
      "type": "code",
      "kind": "fix",
      "title": "Починка: фабрика возвращает класс",
      "explanation": [
        "Вызов delivery_cost падает с ошибкой, хотя настройки написаны верно."
      ],
      "assignment": "Исправь фабрику make_delivery так, чтобы она возвращала готовый объект доставки, а не сам класс. Функцию delivery_cost не меняй: она получает объект от фабрики и возвращает его cost(weight). Для pickup стоимость 0, для courier 200 + 50 * weight.",
      "starterCode": "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Pickup\n    if kind == \"courier\":\n        return Courier\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\n\ndef delivery_cost(kind, weight):\n    return make_delivery(kind).cost(weight)\n",
      "hints": [
        "Чем отличаются Courier и Courier()?",
        "Метод cost вызывается у объекта, а не у класса.",
        "В обеих ветках фабрики добавь круглые скобки при возврате."
      ],
      "tests": [
        {
          "call": "delivery_cost('pickup', 5)",
          "returns": 0
        },
        {
          "call": "delivery_cost('courier', 3)",
          "returns": 350
        },
        {
          "call": "delivery_cost('courier', 0)",
          "returns": 200,
          "hidden": true
        }
      ]
    },
    {
      "id": "oop_factory_code_01",
      "type": "code",
      "title": "Новый вариант доставки",
      "explanation": [
        "Чтобы добавить вариант, нужен новый класс и новая ветка в фабрике. Код вызова не меняется."
      ],
      "assignment": "Добавь класс <code>Post</code> с методом <code>cost(weight)</code>, который возвращает <code>100 + 20 * weight</code>. Фабрика <code>make_delivery(kind)</code> принимает строку и возвращает объект: <code>Pickup()</code> для <code>pickup</code>, <code>Courier()</code> для <code>courier</code>, <code>Post()</code> для <code>post</code>. Для любой другой строки подними <code>ValueError</code>. <code>delivery_cost(kind, weight)</code> уже получает объект и возвращает его <code>cost(weight)</code>. Оставь эту функцию без изменений.",
      "starterCode": "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Pickup()\n    if kind == \"courier\":\n        return Courier()\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\n\ndef delivery_cost(kind, weight):\n    return make_delivery(kind).cost(weight)\n",
      "hints": [
        "Новый класс устроен как Pickup и Courier.",
        "Добавь в make_delivery ещё одну ветку перед raise.",
        "Фабрика должна возвращать Post(), с круглыми скобками."
      ],
      "tests": [
        {
          "call": "delivery_cost('post', 2)",
          "returns": 140
        },
        {
          "call": "delivery_cost('post', 0)",
          "returns": 100
        },
        {
          "call": "delivery_cost('courier', 1)",
          "returns": 250
        },
        {
          "call": "delivery_cost('pickup', 7)",
          "returns": 0,
          "hidden": true
        },
        {
          "call": "make_delivery('drone')",
          "raises": "ValueError"
        }
      ]
    },
    {
      "id": "oop_factory_code_02",
      "type": "code",
      "title": "Безопасный расчёт доставки",
      "explanation": [
        "Настройка может прийти с пробелами и в другом регистре, а может оказаться неизвестной."
      ],
      "assignment": "Напиши функцию safe_delivery_cost(kind, weight). Она приводит kind к нижнему регистру и убирает пробелы по краям, создаёт доставку через make_delivery и возвращает cost(weight). Если фабрика не знает такую настройку, функция возвращает строку \"неизвестная доставка: \" и нормализованную настройку, например \"неизвестная доставка: drone\". Фабрику и классы не меняй.",
      "starterCode": "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\nDELIVERIES = {\"pickup\": Pickup, \"courier\": Courier, \"post\": Post}\n\n\ndef make_delivery(kind):\n    if kind not in DELIVERIES:\n        raise ValueError(\"неизвестная доставка: \" + kind)\n    return DELIVERIES[kind]()\n\n\ndef safe_delivery_cost(kind, weight):\n    pass\n",
      "hints": [
        "Нормализованная строка: kind.strip().lower().",
        "Вызов фабрики, которая может бросить ValueError, оберни в try/except.",
        "Текст ошибки можно получить через str(error)."
      ],
      "tests": [
        {
          "call": "safe_delivery_cost('courier', 2)",
          "returns": 300
        },
        {
          "call": "safe_delivery_cost('drone', 2)",
          "returns": "неизвестная доставка: drone"
        },
        {
          "call": "safe_delivery_cost(' Post ', 1)",
          "returns": 120
        },
        {
          "call": "safe_delivery_cost(' DRONE ', 3)",
          "returns": "неизвестная доставка: drone",
          "hidden": true
        }
      ]
    },
    {
      "id": "oop_factory_star_01",
      "type": "code",
      "tier": "star",
      "optional": true,
      "title": "Фабрика скидок и доставки",
      "explanation": [
        "Фабрики выбирают объекты, стратегии считают. Здесь они работают вместе."
      ],
      "assignment": "Напиши фабрику <code>make_discount(kind)</code>. Она принимает строку и возвращает объект с методом <code>discount(amount)</code>. Метод возвращает размер скидки: <code>0</code> для <code>none</code>, <code>amount * 10 // 100</code> для <code>ten_percent</code> и <code>min(100, amount)</code> для <code>fixed_100</code>. Для любой другой строки фабрика поднимает <code>ValueError</code>.<br><br>Напиши <code>checkout_total(amount, weight, delivery_kind, discount_kind)</code>. Сначала получи доставку через готовую <code>make_delivery</code>, затем скидку через <code>make_discount</code>. Верни сумму заказа за вычетом скидки плюс стоимость доставки. Если фабрика доставки поднимает <code>ValueError</code>, верни строку «неизвестная доставка: » и исходную настройку. Если фабрика скидок поднимает <code>ValueError</code>, верни строку «неизвестная скидка: » и исходную настройку.",
      "starterCode": "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\nDELIVERIES = {\"pickup\": Pickup, \"courier\": Courier, \"post\": Post}\n\n\ndef make_delivery(kind):\n    if kind not in DELIVERIES:\n        raise ValueError(\"неизвестная доставка: \" + kind)\n    return DELIVERIES[kind]()\n\n\ndef checkout_total(amount, weight, delivery_kind, discount_kind):\n    pass\n",
      "hints": [
        "Скидкам нужен метод discount(amount), как у стратегий из прошлой темы.",
        "Фабрика скидок устроена как make_delivery и вызывает ValueError для неизвестной строки.",
        "Создай доставку раньше скидки: тогда ошибка доставки возникнет первой."
      ],
      "tests": [
        {
          "call": "make_discount('none').discount(200)",
          "returns": 0
        },
        {
          "call": "make_discount('ten_percent').discount(129)",
          "returns": 12
        },
        {
          "call": "make_discount('fixed_100').discount(50)",
          "returns": 50
        },
        {
          "call": "make_discount('fixed_100').discount(250)",
          "returns": 100
        },
        {
          "call": "make_discount('promo')",
          "raises": "ValueError"
        },
        {
          "call": "checkout_total(2000, 2, 'courier', 'ten_percent')",
          "returns": 2100
        },
        {
          "call": "checkout_total(50, 1, 'post', 'fixed_100')",
          "returns": 120
        },
        {
          "call": "checkout_total(1000, 0, 'pickup', 'none')",
          "returns": 1000
        },
        {
          "call": "checkout_total(1000, 1, 'pickup', 'promo')",
          "returns": "неизвестная скидка: promo"
        },
        {
          "call": "checkout_total(1000, 1, 'drone', 'promo')",
          "returns": "неизвестная доставка: drone",
          "hidden": true
        }
      ]
    }
  ]
});
