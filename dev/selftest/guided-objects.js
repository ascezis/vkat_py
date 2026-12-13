/**
 * Эталоны и некорректные решения для темы «Объекты и состояние» этапа «Разборы»
 * Хранятся отдельно от контента ученика.
 */

window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};

window.COURSE_SELFTEST["oop_objects_code_01"] = {
  reference: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def count(self):\n        return len(self.items)\n\n\ndef build_cart(owner, goods):\n    cart = Cart(owner)\n    for name in goods:\n        cart.add(name, goods[name])\n    return [cart.count(), cart.total()]\n",
  wrong: [
    {
      name: "порядок в результате перепутан",
      code: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def count(self):\n        return len(self.items)\n\n\ndef build_cart(owner, goods):\n    cart = Cart(owner)\n    for name, price in goods.items():\n        cart.add(name, price)\n    return [cart.total(), cart.count()]\n"
    },
    {
      name: "count всегда 0",
      code: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def count(self):\n        return 0\n\n\ndef build_cart(owner, goods):\n    cart = Cart(owner)\n    for name in goods:\n        cart.add(name, goods[name])\n    return [cart.count(), cart.total()]\n"
    },
    {
      name: "корзина пустая, результат посчитан по goods",
      code: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def count(self):\n        return len(self.items)\n\n\ndef build_cart(owner, goods):\n    cart = Cart(owner)\n    return [len(goods), sum(goods.values())]\n"
    }
  ]
};

window.COURSE_SELFTEST["oop_objects_code_02"] = {
  reference: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def remove(self, name):\n        if name in self.items:\n            del self.items[name]\n            return True\n        return False\n\n\ndef remove_from_first(removed_name):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    a.add(\"тетрадь\", 50)\n    a.add(\"ручка\", 30)\n    b.add(\"тетрадь\", 50)\n    b.add(\"ручка\", 30)\n    return [a.remove(removed_name), a.total(), b.total()]\n",
  wrong: [
    {
      name: "возвращает цену вместо True/False",
      code: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def remove(self, name):\n        return self.items.pop(name, None)\n\n\ndef remove_from_first(removed_name):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    a.add(\"тетрадь\", 50)\n    a.add(\"ручка\", 30)\n    b.add(\"тетрадь\", 50)\n    b.add(\"ручка\", 30)\n    return [a.remove(removed_name), a.total(), b.total()]\n"
    },
    {
      name: "del без проверки: KeyError",
      code: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def remove(self, name):\n        del self.items[name]\n        return True\n\n\ndef remove_from_first(removed_name):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    a.add(\"тетрадь\", 50)\n    a.add(\"ручка\", 30)\n    b.add(\"тетрадь\", 50)\n    b.add(\"ручка\", 30)\n    return [a.remove(removed_name), a.total(), b.total()]\n"
    },
    {
      name: "удаление из обеих корзин",
      code: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def remove(self, name):\n        if name in self.items:\n            del self.items[name]\n            return True\n        return False\n\n\ndef remove_from_first(removed_name):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    a.add(\"тетрадь\", 50)\n    a.add(\"ручка\", 30)\n    b.add(\"тетрадь\", 50)\n    b.add(\"ручка\", 30)\n    a.remove(removed_name)\n    b.remove(removed_name)\n    return [True, a.total(), b.total()]\n"
    }
  ]
};

window.COURSE_SELFTEST["oop_objects_fix_01"] = {
  reference: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n\ndef two_carts(name_a, price_a, name_b, price_b):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    a.add(name_a, price_a)\n    b.add(name_b, price_b)\n    return [a.total(), b.total(), len(a.items), len(b.items)]\n",
  wrong: [
    {
      name: "без исправления: общий словарь",
      code: "class Cart:\n    items = {}\n\n    def __init__(self, owner):\n        self.owner = owner\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n\ndef two_carts(name_a, price_a, name_b, price_b):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    a.add(name_a, price_a)\n    b.add(name_b, price_b)\n    return [a.total(), b.total(), len(a.items), len(b.items)]\n"
    },
    {
      name: "items обнуляется в add при каждом вызове",
      code: "class Cart:\n    items = {}\n\n    def __init__(self, owner):\n        self.owner = owner\n\n    def add(self, name, price):\n        self.items = {}\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n\ndef two_carts(name_a, price_a, name_b, price_b):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    a.add(name_a, price_a)\n    b.add(name_b, price_b)\n    return [a.total(), b.total(), len(a.items), len(b.items)]\n"
    }
  ]
};

window.COURSE_SELFTEST["oop_objects_star_01"] = {
  reference: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def count(self):\n        return len(self.items)\n\n    def merge(self, other):\n        for name in other.items:\n            price = other.items[name]\n            if name not in self.items or price > self.items[name]:\n                self.items[name] = price\n\n\ndef merge_carts(first, second):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    for name in first:\n        a.add(name, first[name])\n    for name in second:\n        b.add(name, second[name])\n    a.merge(b)\n    return [a.total(), b.total(), a.count()]\n",
  wrong: [
    {
      name: "цена всегда перезаписывается",
      code: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def count(self):\n        return len(self.items)\n\n    def merge(self, other):\n        self.items.update(other.items)\n\n\ndef merge_carts(first, second):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    a.items.update(first)\n    b.items.update(second)\n    a.merge(b)\n    return [a.total(), b.total(), a.count()]\n"
    },
    {
      name: "остаётся меньшая цена",
      code: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def count(self):\n        return len(self.items)\n\n    def merge(self, other):\n        for name, price in other.items.items():\n            self.items[name] = min(price, self.items.get(name, price))\n\n\ndef merge_carts(first, second):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    a.items.update(first)\n    b.items.update(second)\n    a.merge(b)\n    return [a.total(), b.total(), a.count()]\n"
    },
    {
      name: "other очищается («переносит» буквально)",
      code: "class Cart:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = {}\n\n    def add(self, name, price):\n        self.items[name] = price\n\n    def total(self):\n        result = 0\n        for price in self.items.values():\n            result += price\n        return result\n\n    def count(self):\n        return len(self.items)\n\n    def merge(self, other):\n        for name, price in other.items.items():\n            self.items[name] = max(price, self.items.get(name, price))\n        other.items = {}\n\n\ndef merge_carts(first, second):\n    a = Cart(\"Аня\")\n    b = Cart(\"Борис\")\n    a.items.update(first)\n    b.items.update(second)\n    a.merge(b)\n    return [a.total(), b.total(), a.count()]\n"
    }
  ]
};
