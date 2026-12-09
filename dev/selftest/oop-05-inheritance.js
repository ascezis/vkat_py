window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};
Object.assign(window.COURSE_SELFTEST, {
  "oop_inh_c1": {
    "reference": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Healer(Hero):\n    def action(self):\n        return \"лечит\"",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Healer:\n    def __init__(self, name, health):\n        pass\n\n    def action(self):\n        return \"лечит\""
      }
    ]
  },
  "oop_inh_f1": {
    "reference": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Warrior(Hero):\n    def __init__(self, name, health, armor):\n        super().__init__(name, health)\n        self.armor = armor\n\nw = Warrior(\"Арон\", 100, 5)\nprint(w.name)\nprint(w.armor)",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Warrior(Hero):\n    def __init__(self, name, health, armor):\n        self.name = name\n        self.health = health\n        self.armor = armor\n\nprint(\"Арон\")\nprint(5)"
      }
    ]
  },
  "oop_inh_c2": {
    "reference": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Knight(Hero):\n    def take_damage(self, damage):\n        reduced = damage - 5\n        if reduced < 0:\n            reduced = 0\n        super().take_damage(reduced)",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Knight(Hero):\n    def take_damage(self, damage):\n        super().take_damage(damage - 5)"
      },
      {
        "name": "Case 2",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Knight(Hero):\n    def take_damage(self, damage):\n        self.health -= max(damage - 5, 0)"
      }
    ]
  },
  "oop_inh_c3": {
    "reference": "class Order:\n    def __init__(self, price):\n        self.price = price\n\n    def total(self):\n        return self.price\n\nclass DeliveryOrder(Order):\n    def __init__(self, price, fee):\n        super().__init__(price)\n        self.fee = fee\n\n    def total(self):\n        return super().total() + self.fee",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Order:\n    def __init__(self, price):\n        self.price = price\n\n    def total(self):\n        return self.price\n\nclass DeliveryOrder(Order):\n    def __init__(self, price, fee):\n        self.price = price\n        self.fee = fee\n\n    def total(self):\n        return self.price + self.fee"
      }
    ]
  },
  "oop_inh_s1": {
    "reference": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Warrior(Hero):\n    def action(self):\n        return \"атакует\"\n\nclass Healer(Hero):\n    def action(self):\n        return \"лечит\"\n\ndef report(heroes):\n    lines = []\n    for hero in heroes:\n        lines.append(f\"{hero.name}: {hero.action()}\")\n    return lines",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\n    def action(self):\n        return \"ждёт\"\n\nclass Warrior(Hero):\n    pass\n\nclass Healer(Hero):\n    pass\n\ndef report(heroes):\n    return [f\"{h.name}: {h.action()}\" for h in heroes]"
      }
    ]
  }
});
