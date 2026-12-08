window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};
Object.assign(window.COURSE_SELFTEST, {
  "oop_init_c1": {
    "reference": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        health = health"
      },
      {
        "name": "Case 2",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = 80"
      }
    ]
  },
  "oop_init_f1": {
    "reference": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nhero = Hero(\"Арон\", 100)\nprint(hero.name)\nprint(hero.health)",
    "wrong": [
      {
        "name": "Case 1",
        "code": "print(\"Арон\")\nprint(100)"
      }
    ]
  },
  "oop_init_c2": {
    "reference": "class Monster:\n    def __init__(self, name, damage=10):\n        self.name = name\n        self.damage = damage\n        self.alive = True",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Monster:\n    def __init__(self, name, damage=10):\n        self.name = name\n        self.damage = 10\n        self.alive = True"
      }
    ]
  },
  "oop_init_c3": {
    "reference": "class Backpack:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = []\n\ndef put(backpack, item):\n    backpack.items.append(item)",
    "wrong": [
      {
        "name": "Case 1",
        "code": "shared = []\nclass Backpack:\n    def __init__(self, owner):\n        self.owner = owner\n        self.items = shared\n\ndef put(backpack, item):\n    backpack.items.append(item)"
      }
    ]
  },
  "oop_init_s1": {
    "reference": "class Hero:\n    def __init__(self, health):\n        if health < 0:\n            health = 0\n        if health > 100:\n            health = 100\n        self.health = health",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, health):\n        self.health = health"
      }
    ]
  }
});
