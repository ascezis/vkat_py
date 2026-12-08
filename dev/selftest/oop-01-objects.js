window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};
Object.assign(window.COURSE_SELFTEST, {
  "oop_obj_c1": {
    "reference": "class Hero:\n    pass\n\nhero = Hero()\nhero.name = \"Мира\"\nhero.health = 80",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    pass\n\nhero = Hero()\nname = \"Мира\"\nhealth = 80"
      },
      {
        "name": "Case 2",
        "code": "class Hero:\n    pass\n\nhero = Hero()\nhero.name = \"Мира\"\nhero.health = \"80\""
      }
    ]
  },
  "oop_obj_f1": {
    "reference": "class Hero:\n    pass\n\nfirst = Hero()\nfirst.health = 100\n\nsecond = Hero()\nsecond.health = 50\n\nprint(first.health)\nprint(second.health)",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    pass\n\nfirst = Hero()\nsecond = first\nprint(100)\nprint(50)"
      }
    ]
  },
  "oop_obj_c2": {
    "reference": "class Hero:\n    pass\n\ndef take_damage(hero, damage):\n    hero.health -= damage\n    if hero.health < 0:\n        hero.health = 0",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    pass\n\ndef take_damage(hero, damage):\n    hero.health -= damage"
      },
      {
        "name": "Case 2",
        "code": "class Hero:\n    pass\n\ndef take_damage(hero, damage):\n    return max(hero.health - damage, 0)"
      }
    ]
  },
  "oop_obj_c3": {
    "reference": "class Monster:\n    pass\n\ndef create_monster(name, health):\n    monster = Monster()\n    monster.name = name\n    monster.health = health\n    return monster",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Monster:\n    pass\n\nm = Monster()\ndef create_monster(name, health):\n    m.name = name\n    m.health = health\n    return m"
      },
      {
        "name": "Case 2",
        "code": "class Monster:\n    pass\n\ndef create_monster(name, health):\n    monster = Monster()\n    monster.name = name\n    monster.health = health"
      }
    ]
  },
  "oop_obj_s1": {
    "reference": "class Hero:\n    pass\n\ndef strongest(heroes):\n    best = heroes[0]\n    for hero in heroes:\n        if hero.health > best.health:\n            best = hero\n    return best",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Hero:\n    pass\n\ndef strongest(heroes):\n    best = heroes[0]\n    for hero in heroes:\n        if hero.health >= best.health:\n            best = hero\n    return best"
      }
    ]
  }
});
