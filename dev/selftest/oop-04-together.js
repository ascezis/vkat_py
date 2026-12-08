window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};
Object.assign(window.COURSE_SELFTEST, {
  "oop_tog_c1": {
    "reference": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes = [hero]"
      }
    ]
  },
  "oop_tog_f1": {
    "reference": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def total_health(self):\n        total = 0\n        for hero in self.heroes:\n            total += hero.health\n        return total\n\nparty = Party()\nparty.add(Hero(\"Арон\", 30))\nparty.add(Hero(\"Мира\", 50))\nprint(party.total_health())",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def total_health(self):\n        return 80\n\nprint(80)"
      }
    ]
  },
  "oop_tog_c2": {
    "reference": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def alive_names(self):\n        names = []\n        for hero in self.heroes:\n            if hero.health > 0:\n                names.append(hero.name)\n        return names",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def alive_names(self):\n        return [hero.name for hero in self.heroes]"
      }
    ]
  },
  "oop_tog_c3": {
    "reference": "class Product:\n    def __init__(self, title, price):\n        self.title = title\n        self.price = price\n\nclass Cart:\n    def __init__(self):\n        self.items = []\n\n    def add(self, product):\n        self.items.append(product)\n\n    def total(self):\n        result = 0\n        for product in self.items:\n            result += product.price\n        return result",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Product:\n    def __init__(self, title, price):\n        self.title = title\n        self.price = price\n\nclass Cart:\n    items = []\n\n    def add(self, product):\n        self.items.append(product)\n\n    def total(self):\n        return sum(p.price for p in self.items)"
      }
    ]
  },
  "oop_tog_s1": {
    "reference": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def weakest(self):\n        best = None\n        for hero in self.heroes:\n            if hero.health > 0 and (best is None or hero.health < best.health):\n                best = hero\n        return best",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\nclass Party:\n    def __init__(self):\n        self.heroes = []\n\n    def add(self, hero):\n        self.heroes.append(hero)\n\n    def weakest(self):\n        best = None\n        for hero in self.heroes:\n            if best is None or hero.health < best.health:\n                best = hero\n        return best"
      }
    ]
  }
});
