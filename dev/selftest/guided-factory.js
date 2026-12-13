/**
 * Эталоны и некорректные решения для темы «Фабрика и выбор решения» этапа «Разборы»
 * Хранятся отдельно от контента ученика.
 */

window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};

window.COURSE_SELFTEST["oop_factory_code_01"] = {
  reference: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Pickup()\n    if kind == \"courier\":\n        return Courier()\n    if kind == \"post\":\n        return Post()\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\n\ndef delivery_cost(kind, weight):\n    return make_delivery(kind).cost(weight)\n",
  wrong: [
    {
      name: "другая формула Post",
      code: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 50 * weight\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Pickup()\n    if kind == \"courier\":\n        return Courier()\n    if kind == \"post\":\n        return Post()\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\n\ndef delivery_cost(kind, weight):\n    return make_delivery(kind).cost(weight)\n"
    },
    {
      name: "Post унаследован от Courier",
      code: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post(Courier):\n    pass\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Pickup()\n    if kind == \"courier\":\n        return Courier()\n    if kind == \"post\":\n        return Post()\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\n\ndef delivery_cost(kind, weight):\n    return make_delivery(kind).cost(weight)\n"
    }
  ]
};

window.COURSE_SELFTEST["oop_factory_code_02"] = {
  reference: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\nDELIVERIES = {\"pickup\": Pickup, \"courier\": Courier, \"post\": Post}\n\n\ndef make_delivery(kind):\n    if kind not in DELIVERIES:\n        raise ValueError(\"неизвестная доставка: \" + kind)\n    return DELIVERIES[kind]()\n\n\ndef safe_delivery_cost(kind, weight):\n    kind = kind.strip().lower()\n    try:\n        delivery = make_delivery(kind)\n    except ValueError:\n        return \"неизвестная доставка: \" + kind\n    return delivery.cost(weight)\n",
  wrong: [
    {
      name: "нет lower",
      code: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\nDELIVERIES = {\"pickup\": Pickup, \"courier\": Courier, \"post\": Post}\n\n\ndef make_delivery(kind):\n    if kind not in DELIVERIES:\n        raise ValueError(\"неизвестная доставка: \" + kind)\n    return DELIVERIES[kind]()\n\n\ndef safe_delivery_cost(kind, weight):\n    kind = kind.strip()\n    try:\n        delivery = make_delivery(kind)\n    except ValueError:\n        return \"неизвестная доставка: \" + kind\n    return delivery.cost(weight)\n"
    },
    {
      name: "нет strip",
      code: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\nDELIVERIES = {\"pickup\": Pickup, \"courier\": Courier, \"post\": Post}\n\n\ndef make_delivery(kind):\n    if kind not in DELIVERIES:\n        raise ValueError(\"неизвестная доставка: \" + kind)\n    return DELIVERIES[kind]()\n\n\ndef safe_delivery_cost(kind, weight):\n    kind = kind.lower()\n    try:\n        delivery = make_delivery(kind)\n    except ValueError:\n        return \"неизвестная доставка: \" + kind\n    return delivery.cost(weight)\n"
    },
    {
      name: "в сообщении возвращает настройку без нормализации",
      code: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\nDELIVERIES = {\"pickup\": Pickup, \"courier\": Courier, \"post\": Post}\n\n\ndef make_delivery(kind):\n    if kind not in DELIVERIES:\n        raise ValueError(\"неизвестная доставка: \" + kind)\n    return DELIVERIES[kind]()\n\n\ndef safe_delivery_cost(kind, weight):\n    try:\n        return make_delivery(kind.strip().lower()).cost(weight)\n    except ValueError:\n        return \"неизвестная доставка: \" + kind\n"
    }
  ]
};

window.COURSE_SELFTEST["oop_factory_fix_01"] = {
  reference: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Pickup()\n    if kind == \"courier\":\n        return Courier()\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\n\ndef delivery_cost(kind, weight):\n    return make_delivery(kind).cost(weight)\n",
  wrong: [
    {
      name: "без исправления: возвращает классы",
      code: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Pickup\n    if kind == \"courier\":\n        return Courier\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\n\ndef delivery_cost(kind, weight):\n    return make_delivery(kind).cost(weight)\n"
    },
    {
      name: "ветки перепутаны",
      code: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\ndef make_delivery(kind):\n    if kind == \"pickup\":\n        return Courier()\n    if kind == \"courier\":\n        return Pickup()\n    raise ValueError(\"неизвестная доставка: \" + kind)\n\n\ndef delivery_cost(kind, weight):\n    return make_delivery(kind).cost(weight)\n"
    }
  ]
};

window.COURSE_SELFTEST["oop_factory_star_01"] = {
  reference: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\nDELIVERIES = {\"pickup\": Pickup, \"courier\": Courier, \"post\": Post}\n\n\ndef make_delivery(kind):\n    if kind not in DELIVERIES:\n        raise ValueError(\"неизвестная доставка: \" + kind)\n    return DELIVERIES[kind]()\n\n\ndef make_discount(kind):\n    if kind == \"none\":\n        return FixedDiscount(0)\n    if kind == \"ten_percent\":\n        return PercentDiscount(10)\n    if kind == \"fixed_100\":\n        return FixedDiscount(100)\n    raise ValueError(\"неизвестная скидка: \" + kind)\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\ndef checkout_total(amount, weight, delivery_kind, discount_kind):\n    try:\n        delivery = make_delivery(delivery_kind)\n    except ValueError:\n        return \"неизвестная доставка: \" + delivery_kind\n    try:\n        discount = make_discount(discount_kind)\n    except ValueError:\n        return \"неизвестная скидка: \" + discount_kind\n    return amount - discount.discount(amount) + delivery.cost(weight)\n",
  wrong: [
    {
      name: "сначала скидка, потом доставка",
      code: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\nDELIVERIES = {\"pickup\": Pickup, \"courier\": Courier, \"post\": Post}\n\n\ndef make_delivery(kind):\n    if kind not in DELIVERIES:\n        raise ValueError(\"неизвестная доставка: \" + kind)\n    return DELIVERIES[kind]()\n\n\ndef make_discount(kind):\n    if kind == \"none\":\n        return FixedDiscount(0)\n    if kind == \"ten_percent\":\n        return PercentDiscount(10)\n    if kind == \"fixed_100\":\n        return FixedDiscount(100)\n    raise ValueError(\"неизвестная скидка: \" + kind)\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\ndef checkout_total(amount, weight, delivery_kind, discount_kind):\n    try:\n        discount = make_discount(discount_kind)\n    except ValueError:\n        return \"неизвестная скидка: \" + discount_kind\n    try:\n        delivery = make_delivery(delivery_kind)\n    except ValueError:\n        return \"неизвестная доставка: \" + delivery_kind\n    return amount - discount.discount(amount) + delivery.cost(weight)\n"
    },
    {
      name: "fixed_100 не ограничен суммой",
      code: "class Pickup:\n    def cost(self, weight):\n        return 0\n\n\nclass Courier:\n    def cost(self, weight):\n        return 200 + 50 * weight\n\n\nclass Post:\n    def cost(self, weight):\n        return 100 + 20 * weight\n\n\nDELIVERIES = {\"pickup\": Pickup, \"courier\": Courier, \"post\": Post}\n\n\ndef make_delivery(kind):\n    if kind not in DELIVERIES:\n        raise ValueError(\"неизвестная доставка: \" + kind)\n    return DELIVERIES[kind]()\n\n\ndef make_discount(kind):\n    if kind == \"none\":\n        return FixedDiscount(0)\n    if kind == \"ten_percent\":\n        return PercentDiscount(10)\n    if kind == \"fixed_100\":\n        return FixedDiscount(100)\n    raise ValueError(\"неизвестная скидка: \" + kind)\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return self.value\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\ndef checkout_total(amount, weight, delivery_kind, discount_kind):\n    try:\n        delivery = make_delivery(delivery_kind)\n    except ValueError:\n        return \"неизвестная доставка: \" + delivery_kind\n    try:\n        discount = make_discount(discount_kind)\n    except ValueError:\n        return \"неизвестная скидка: \" + discount_kind\n    return amount - discount.discount(amount) + delivery.cost(weight)\n"
    }
  ]
};
