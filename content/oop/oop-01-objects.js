/**
 * Тема: Класс и объект
 * Модуль: классы, тема 1
 */

window.COURSE_TOPICS = window.COURSE_TOPICS || [];

window.COURSE_TOPICS.push({
  "id": "oop_class_objects",
  "title": "Класс и объект",
  "minutes": 45,
  "items": [
    {
      "id": "oop_obj_t1",
      "type": "theory",
      "title": "Свой первый класс",
      "blocks": [
        {
          "type": "p",
          "html": "<b>Класс</b> это описание нового вида объектов. Объявляется он словом <code>class</code>, а имя по традиции пишут с большой буквы."
        },
        {
          "type": "code",
          "code": "class Hero:\n    pass\n\nhero = Hero()\nhero.name = \"Арон\"\nhero.health = 100\nprint(hero.name)\nprint(hero.health)",
          "output": "Арон\n100"
        },
        {
          "type": "p",
          "html": "<code>pass</code> означает «здесь пока ничего нет». <code>Hero()</code> со скобками создаёт объект."
        },
        {
          "type": "p",
          "html": "Данные объекта называются <b>атрибутами</b>. К ним обращаются через точку: <code>hero.health</code>."
        },
        {
          "type": "note",
          "html": "Здесь атрибуты добавляются вручную, по одному. Так видно, что хранится в объекте. Более удобный способ будет в следующей теме."
        }
      ]
    },
    {
      "id": "oop_obj_c1",
      "type": "code",
      "tier": "warmup",
      "title": "Заполни персонажа",
      "explanation": [
        "Класс уже объявлен и объект создан. Осталось добавить ему данные."
      ],
      "assignment": "Добавь объекту <code>hero</code> атрибуты: <code>name</code> со значением <code>\"Мира\"</code> и <code>health</code> со значением <code>80</code>.",
      "starterCode": "class Hero:\n    pass\n\nhero = Hero()\n# добавь атрибуты name и health\n",
      "tests": [
        {
          "call": "hero.name",
          "returns": "Мира"
        },
        {
          "call": "hero.health",
          "returns": 80
        }
      ],
      "shortHint": {
        "text": "Запиши атрибут прямо на объекте <code>hero</code> через точку, а здоровье задай числом.",
        "code": "hero.name = ___\nhero.health = ___"
      }
    },
    {
      "id": "oop_obj_p1",
      "type": "predict",
      "title": "У каждого объекта свои данные",
      "explanation": [
        "Что выведет программа?"
      ],
      "code": "class Hero:\n    pass\n\nfirst = Hero()\nsecond = Hero()\nfirst.health = 100\nsecond.health = 60\n\nfirst.health -= 30\nprint(first.health)\nprint(second.health)",
      "expectedOutput": "70\n60",
      "explain": "<code>Hero()</code> вызвали дважды, поэтому объектов два. Изменение атрибута у <code>first</code> не затрагивает <code>second</code>."
    },
    {
      "id": "oop_obj_t2",
      "type": "theory",
      "title": "Новый объект или второе имя",
      "blocks": [
        {
          "type": "p",
          "html": "Каждый вызов <code>Hero()</code> создаёт новый объект. А присваивание <code>b = a</code> нового объекта не создаёт: это второе имя того же самого. Ты уже встречал такое со списками."
        },
        {
          "type": "code",
          "code": "class Hero:\n    pass\n\na = Hero()\na.health = 100\nb = a\nb.health = 10\nprint(a.health)",
          "output": "10"
        },
        {
          "type": "p",
          "html": "Объект можно передать в функцию, как число или список. Функция читает и меняет его атрибуты."
        },
        {
          "type": "code",
          "code": "class Hero:\n    pass\n\ndef heal(hero, points):\n    hero.health += points\n\nhero = Hero()\nhero.health = 40\nheal(hero, 25)\nprint(hero.health)",
          "output": "65"
        },
        {
          "type": "note",
          "html": "Если прочитать атрибут, которого у объекта нет, программа остановится с <code>AttributeError</code>. Проверь, добавлен ли атрибут и нет ли опечатки в имени."
        }
      ]
    },
    {
      "id": "oop_obj_p2",
      "type": "predict",
      "title": "Сколько здесь объектов",
      "explanation": [
        "Что выведет программа? Сначала посчитай, сколько раз создаётся объект."
      ],
      "code": "class Hero:\n    pass\n\nfirst = Hero()\nfirst.name = \"Лия\"\nsecond = first\nthird = Hero()\nthird.name = \"Лия\"\n\nsecond.name = \"Борис\"\nprint(first.name)\nprint(third.name)",
      "expectedOutput": "Борис\nЛия",
      "explain": "Объектов два. Переменные <code>first</code> и <code>second</code> указывают на одного персонажа. Если изменить его атрибут <code>name</code> через <code>second</code>, новое имя можно прочитать и через <code>first</code>. <code>third</code> создан отдельным вызовом, и одинаковое начальное имя его ни с кем не связывает."
    },
    {
      "id": "oop_obj_q1",
      "type": "quiz",
      "title": "Что есть у объекта",
      "question": "Что произойдёт при запуске?",
      "code": "class Hero:\n    pass\n\nfirst = Hero()\nfirst.health = 100\nsecond = Hero()\nprint(second.health)",
      "options": [
        "Выведется 100",
        "Выведется 0",
        "Выведется None",
        "Будет AttributeError"
      ],
      "correct": 3,
      "explain": "Атрибут <code>health</code> добавили только объекту <code>first</code>. У <code>second</code> его нет, и сам по себе он не появляется."
    },
    {
      "id": "oop_obj_f1",
      "type": "code",
      "tier": "main",
      "title": "Два персонажа, одно здоровье",
      "explanation": [
        "Задумано два персонажа: у первого здоровье 100, у второго 50. Программа выводит 50 дважды."
      ],
      "assignment": "Исправь код так, чтобы <code>first</code> и <code>second</code> были разными объектами. Программа должна вывести 100 и 50.",
      "starterCode": "class Hero:\n    pass\n\nfirst = Hero()\nfirst.health = 100\n\nsecond = first\nsecond.health = 50\n\nprint(first.health)\nprint(second.health)\n",
      "tests": [
        {
          "call": "first.health",
          "returns": 100
        },
        {
          "call": "second.health",
          "returns": 50
        },
        {
          "call": "first is second",
          "returns": false
        }
      ],
      "shortHint": {
        "text": "Присваивание <code>second = first</code> не создаёт второго персонажа. Чтобы появился новый объект, вызови класс со скобками.",
        "code": "second = ___()"
      },
      "kind": "fix",
      "expectedOutput": "100\n50"
    },
    {
      "id": "oop_obj_c2",
      "type": "code",
      "tier": "main",
      "title": "Функция получает объект",
      "explanation": [
        "Функция может изменить атрибут переданного ей объекта."
      ],
      "assignment": "Напиши функцию <code>take_damage(hero, damage)</code>, которая уменьшает <code>hero.health</code> на <code>damage</code>. Здоровье не должно стать меньше 0. Возвращать ничего не нужно. Класс <code>Hero</code> уже объявлен.",
      "starterCode": "class Hero:\n    pass\n\n# напиши функцию take_damage(hero, damage)\n",
      "testCode": `for damage, expected in [(20, 30), (80, 0), (50, 0)]:
    hero = Hero()
    hero.health = 50
    take_damage(hero, damage)
    assert hero.health == expected, "Проверь здоровье после получения урона."`,
      "shortHint": {
        "text": "Уменьши атрибут <code>hero.health</code> на <code>damage</code> прямо у переданного объекта, а затем не дай здоровью уйти ниже нуля.",
        "code": "hero.health -= ___"
      }
    },
    {
      "id": "oop_obj_c3",
      "type": "code",
      "tier": "main",
      "title": "Класс с пустого места",
      "explanation": [
        "Теперь объяви класс самостоятельно."
      ],
      "assignment": "Объяви класс <code>Monster</code>. Напиши функцию <code>create_monster(name, health)</code>, которая создаёт новый объект этого класса, добавляет ему атрибуты <code>name</code> и <code>health</code> и возвращает объект.",
      "starterCode": "# объяви класс Monster и функцию create_monster(name, health)\n",
      "tests": [
        {
          "call": "create_monster(\"Гоблин\", 30).name",
          "returns": "Гоблин"
        },
        {
          "call": "create_monster(\"Тролль\", 90).health",
          "returns": 90
        },
        {
          "call": "isinstance(create_monster(\"a\", 1), Monster)",
          "returns": true
        },
        {
          "call": "create_monster(\"a\", 1) is create_monster(\"a\", 1)",
          "returns": false,
          "hidden": true
        }
      ],
      "shortHint": {
        "text": "Объяви пустой класс <code>Monster</code>, а внутри <code>create_monster</code> создавай новый экземпляр при каждом вызове, задавай атрибуты и возвращай объект.",
        "code": "monster = Monster()\nmonster.name = ___"
      }
    },
    {
      "id": "oop_obj_s1",
      "type": "code",
      "tier": "star",
      "title": "Кто крепче",
      "explanation": [
        "Объекты можно сравнивать по их атрибутам."
      ],
      "assignment": "Напиши функцию <code>strongest(heroes)</code>. Она получает непустой список объектов и возвращает объект с наибольшим <code>health</code>. Если таких несколько, верни первый из них.",
      "starterCode": "class Hero:\n    pass\n\n# напиши функцию strongest(heroes)\n",
      "testCode": `first, second = Hero(), Hero()
first.health, second.health = 10, 70
assert strongest([first, second]) is second, "Верни самого крепкого персонажа."
first.health = 70
assert strongest([first, second]) is first, "При равном здоровье верни первого."
first.health = 0
assert strongest([first]) is first, "Проверь список из одного персонажа."`,
      "shortHint": {
        "text": "Возьми первого персонажа из <code>heroes</code> за начального лидера, затем в цикле проверяй атрибут <code>health</code>. При равенстве должен остаться первый.",
        "code": "if hero.health ___ best.health:"
      },
      "optional": true
    }
  ]
});
