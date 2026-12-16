/**
 * Эталоны и некорректные решения для темы «Композиция и Стратегия» этапа «Разборы»
 * Хранятся отдельно от контента ученика.
 */

window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};

window.COURSE_SELFTEST["oop_strategy_code_01"] = {
  reference: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass ThresholdDiscount:\n    def __init__(self, limit, value):\n        self.limit = limit\n        self.value = value\n\n    def discount(self, amount):\n        if amount >= self.limit:\n            return min(self.value, amount)\n        return 0\n\n\ndef total_with_threshold(amount, limit, value):\n    return Order(amount, ThresholdDiscount(limit, value)).total()\n",
  wrong: [
    {
      name: "строгий знак на границе",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass ThresholdDiscount:\n    def __init__(self, limit, value):\n        self.limit = limit\n        self.value = value\n\n    def discount(self, amount):\n        if amount > self.limit:\n            return min(self.value, amount)\n        return 0\n\n\ndef total_with_threshold(amount, limit, value):\n    return Order(amount, ThresholdDiscount(limit, value)).total()\n"
    },
    {
      name: "скидка не ограничена суммой",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass ThresholdDiscount:\n    def __init__(self, limit, value):\n        self.limit = limit\n        self.value = value\n\n    def discount(self, amount):\n        if amount >= self.limit:\n            return self.value\n        return 0\n\n\ndef total_with_threshold(amount, limit, value):\n    return Order(amount, ThresholdDiscount(limit, value)).total()\n"
    },
    {
      name: "граница «строго меньше» вывернута",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass ThresholdDiscount:\n    def __init__(self, limit, value):\n        self.limit = limit\n        self.value = value\n\n    def discount(self, amount):\n        if amount <= self.limit:\n            return min(self.value, amount)\n        return 0\n\n\ndef total_with_threshold(amount, limit, value):\n    return Order(amount, ThresholdDiscount(limit, value)).total()\n"
    }
  ]
};

window.COURSE_SELFTEST["oop_strategy_code_02"] = {
  reference: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass BestOf:\n    def __init__(self, rules):\n        self.rules = rules\n\n    def discount(self, amount):\n        best = 0\n        for rule in self.rules:\n            current = rule.discount(amount)\n            if current > best:\n                best = current\n        return best\n\n\ndef best_of_total(amount, percent, fixed):\n    rule = BestOf([PercentDiscount(percent), FixedDiscount(fixed)])\n    return Order(amount, rule).total()\n",
  wrong: [
    {
      name: "берёт первую скидку",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass BestOf:\n    def __init__(self, rules):\n        self.rules = rules\n\n    def discount(self, amount):\n        best = 0\n        for rule in self.rules:\n            current = rule.discount(amount)\n            if best == 0:\n                best = current\n        return best\n\n\ndef best_of_total(amount, percent, fixed):\n    rule = BestOf([PercentDiscount(percent), FixedDiscount(fixed)])\n    return Order(amount, rule).total()\n"
    },
    {
      name: "складывает скидки",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass BestOf:\n    def __init__(self, rules):\n        self.rules = rules\n\n    def discount(self, amount):\n        best = 0\n        for rule in self.rules:\n            current = rule.discount(amount)\n            best += current\n        return best\n\n\ndef best_of_total(amount, percent, fixed):\n    rule = BestOf([PercentDiscount(percent), FixedDiscount(fixed)])\n    return Order(amount, rule).total()\n"
    },
    {
      name: "берёт меньшую",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass BestOf:\n    def __init__(self, rules):\n        self.rules = rules\n\n    def discount(self, amount):\n        best = amount\n        for rule in self.rules:\n            current = rule.discount(amount)\n            if current < best:\n                best = current\n        return best\n\n\ndef best_of_total(amount, percent, fixed):\n    rule = BestOf([PercentDiscount(percent), FixedDiscount(fixed)])\n    return Order(amount, rule).total()\n"
    },
    {
      name: "пустой список: max() без защиты (в условии «для пустого списка скидка 0»)",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass BestOf:\n    def __init__(self, rules):\n        self.rules = rules\n\n    def discount(self, amount):\n        return max([rule.discount(amount) for rule in self.rules])\n\n\ndef best_of_total(amount, percent, fixed):\n    rule = BestOf([PercentDiscount(percent), FixedDiscount(fixed)])\n    return Order(amount, rule).total()\n"
    }
  ]
};

window.COURSE_SELFTEST["oop_strategy_fix_01"] = {
  reference: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\ndef checkout(amount, percent):\n    if percent == 0:\n        rule = NoDiscount()\n    else:\n        rule = PercentDiscount(percent)\n    return Order(amount, rule).total()\n",
  wrong: [
    {
      name: "без исправления: всегда 10%",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = PercentDiscount(10)\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\ndef checkout(amount, percent):\n    if percent == 0:\n        rule = NoDiscount()\n    else:\n        rule = PercentDiscount(percent)\n    return Order(amount, rule).total()\n"
    },
    {
      name: "всегда без скидки",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = NoDiscount()\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\ndef checkout(amount, percent):\n    if percent == 0:\n        rule = NoDiscount()\n    else:\n        rule = PercentDiscount(percent)\n    return Order(amount, rule).total()\n"
    },
    {
      name: "скидка удваивается",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - 2 * self.rule.discount(self.amount)\n\n\ndef checkout(amount, percent):\n    if percent == 0:\n        rule = NoDiscount()\n    else:\n        rule = PercentDiscount(percent)\n    return Order(amount, rule).total()\n"
    }
  ]
};

window.COURSE_SELFTEST["oop_strategy_star_01"] = {
  reference: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass Stacked:\n    def __init__(self, rules):\n        self.rules = rules\n\n    def discount(self, amount):\n        rest = amount\n        for rule in self.rules:\n            rest -= rule.discount(rest)\n        return amount - rest\n\n\ndef stacked_total(amount, percent, fixed):\n    rule = Stacked([PercentDiscount(percent), FixedDiscount(fixed)])\n    return Order(amount, rule).total()\n",
  wrong: [
    {
      name: "все правила к исходной сумме",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass Stacked:\n    def __init__(self, rules):\n        self.rules = rules\n\n    def discount(self, amount):\n        total = 0\n        for rule in self.rules:\n            total += rule.discount(amount)\n        return total\n\n\ndef stacked_total(amount, percent, fixed):\n    rule = Stacked([PercentDiscount(percent), FixedDiscount(fixed)])\n    return Order(amount, rule).total()\n"
    },
    {
      name: "порядок правил перевёрнут",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass Stacked:\n    def __init__(self, rules):\n        self.rules = rules\n\n    def discount(self, amount):\n        rest = amount\n        for rule in self.rules:\n            rest -= rule.discount(rest)\n        return amount - rest\n\n\ndef stacked_total(amount, percent, fixed):\n    rule = Stacked([FixedDiscount(fixed), PercentDiscount(percent)])\n    return Order(amount, rule).total()\n"
    },
    {
      name: "возвращает остаток вместо скидки",
      code: "class NoDiscount:\n    def discount(self, amount):\n        return 0\n\n\nclass PercentDiscount:\n    def __init__(self, percent):\n        self.percent = percent\n\n    def discount(self, amount):\n        return amount * self.percent // 100\n\n\nclass FixedDiscount:\n    def __init__(self, value):\n        self.value = value\n\n    def discount(self, amount):\n        return min(self.value, amount)\n\n\nclass Order:\n    def __init__(self, amount, rule):\n        self.amount = amount\n        self.rule = rule\n\n    def total(self):\n        return self.amount - self.rule.discount(self.amount)\n\n\nclass Stacked:\n    def __init__(self, rules):\n        self.rules = rules\n\n    def discount(self, amount):\n        rest = amount\n        for rule in self.rules:\n            rest -= rule.discount(rest)\n        return rest\n\n\ndef stacked_total(amount, percent, fixed):\n    rule = Stacked([PercentDiscount(percent), FixedDiscount(fixed)])\n    return Order(amount, rule).total()\n"
    }
  ]
};
