window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};
Object.assign(window.COURSE_SELFTEST, {
  "oop_meth_c1": {
    "reference": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def heal(self, points):\n        self.health += points",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def heal(self, points):\n        self.health = points"
      }
    ]
  },
  "oop_meth_f1": {
    "reference": "class Hero:\n    def __init__(self, health):\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n\nhero = Hero(100)\nhero.take_damage(30)\nprint(hero.health)",
    "wrong": [
      {
        "name": "Case 1",
        "code": "print(70)"
      }
    ]
  },
  "oop_meth_c2": {
    "reference": "class Wallet:\n    def __init__(self, coins):\n        self.coins = coins\n\n    def spend(self, amount):\n        if amount > self.coins:\n            return False\n        self.coins -= amount\n        return True",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Wallet:\n    def __init__(self, coins):\n        self.coins = coins\n\n    def spend(self, amount):\n        self.coins -= amount\n        return self.coins >= 0"
      },
      {
        "name": "Case 2",
        "code": "class Wallet:\n    def __init__(self, coins):\n        self.coins = coins\n\n    def spend(self, amount):\n        if amount >= self.coins:\n            return False\n        self.coins -= amount\n        return True"
      }
    ]
  },
  "oop_meth_c3": {
    "reference": "class Score:\n    def __init__(self):\n        self.points = 0\n\n    def add(self, value):\n        self.points += value\n\n    def reset(self):\n        self.points = 0\n\n    def is_win(self):\n        return self.points >= 100",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Score:\n    def __init__(self):\n        self.points = 0\n\n    def add(self, value):\n        self.points += value\n\n    def reset(self):\n        self.points = 0\n\n    def is_win(self):\n        return self.points > 100"
      }
    ]
  },
  "oop_meth_s1": {
    "reference": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def __str__(self):\n        return f\"{self.name}: {self.health}\"",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def __str__(self):\n        print(f\"{self.name}: {self.health}\")"
      }
    ]
  }
});
