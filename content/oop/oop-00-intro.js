/**
 * Тема: Зачем нужны классы
 * Модуль: классы, тема 0
 */

window.COURSE_TOPICS = window.COURSE_TOPICS || [];

window.COURSE_TOPICS.push({
  id: "oop_intro",
  title: "Зачем нужны классы",
  minutes: 15,
  items: [
    {
      id: "oop_intro_t1",
      type: "theory",
      title: "Персонаж в словаре",
      blocks: [
        { type: "p", html: "Представь, что ты пишешь игру. У персонажа есть имя и здоровье. Их можно хранить в словаре, а урон наносить функцией." },
        { type: "p", html: "У игры есть правило: здоровье не бывает меньше нуля. Функция <code>take_damage</code> за этим следит." },
        { type: "code", code: "def take_damage(hero, damage):\n    hero[\"health\"] -= damage\n    if hero[\"health\"] < 0:\n        hero[\"health\"] = 0\n\nhero = {\"name\": \"Арон\", \"health\": 50}\ntake_damage(hero, 80)\nprint(hero[\"health\"])", output: "0" },
        { type: "p", html: "Всё это тебе уже знакомо, и такой код работает." }
      ]
    },
    {
      id: "oop_intro_p1",
      type: "predict",
      title: "Урон в обход функции",
      explanation: ["В другом месте игры здоровье уменьшили напрямую. Что выведет программа?"],
      code: "def take_damage(hero, damage):\n    hero[\"health\"] -= damage\n    if hero[\"health\"] < 0:\n        hero[\"health\"] = 0\n\nhero = {\"name\": \"Мира\", \"health\": 50}\ntake_damage(hero, 30)\nprint(hero[\"health\"])\n\nhero[\"health\"] -= 40\nprint(hero[\"health\"])",
      expectedOutput: "20\n-20",
      explain: "Первый удар прошёл через функцию: 50 - 30 = 20. Второй изменил словарь напрямую, поэтому проверка не выполнилась. Если у тебя получилось 0 во второй строке, обрати внимание: правило работает только там, где вызвали <code>take_damage</code>."
    },
    {
      id: "oop_intro_t2",
      type: "theory",
      title: "Когда игра растёт",
      blocks: [
        { type: "p", html: "Добавим лечение, предметы, монстров и двери. Появятся десятки словарей и функций." },
        { type: "list", items: [
          "Какие функции предназначены для персонажа, а какие для двери?",
          "Какие ключи должны быть в словаре, чтобы функция сработала?",
          "Где записано правило про здоровье?"
        ] },
        { type: "p", html: "Данные лежат в одном месте, действия с ними в другом. Связь между ними приходится помнить самому." },
        { type: "p", html: "<b>Класс</b> позволяет записать вместе, какие данные есть у персонажа и что с ним можно делать." }
      ]
    },
    {
      id: "oop_intro_q1",
      type: "quiz",
      title: "Данные и действия",
      question: "У персонажа есть имя и здоровье, он умеет лечиться и получать урон. Что из этого действия?",
      options: [
        "Имя и здоровье",
        "Лечиться и получать урон",
        "Здоровье и получать урон",
        "Всё перечисленное"
      ],
      correct: 1,
      explain: "Имя и здоровье персонаж хранит: это данные. Лечиться и получать урон он умеет: это действия. Действие может менять данные, например урон меняет здоровье."
    },
    {
      id: "oop_intro_t3",
      type: "theory",
      title: "Тот же персонаж как класс",
      blocks: [
        { type: "p", html: "Начни с трёх последних строк. Какое здоровье у Арона сначала? Какая строка его меняет? Затем найди внутри класса правило, по которому здоровье останавливается на нуле." },
        { type: "code", code: "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n        if self.health < 0:\n            self.health = 0\n\nhero = Hero(\"Арон\", 50)\nhero.take_damage(80)\nprint(hero.health)", output: "0" },
        { type: "list", items: [
          "<code>class Hero</code> описывает, как устроен любой персонаж.",
          "<code>Hero(\"Арон\", 50)</code> создаёт по этому описанию конкретного персонажа. Он называется <b>объектом</b>.",
          "<code>hero.health</code> это данные объекта.",
          "<code>hero.take_damage(80)</code> это действие объекта. Функция, записанная внутри класса, называется <b>методом</b>."
        ] },
        { type: "p", html: "Что означают <code>__init__</code> и <code>self</code>, разберём в отдельной теме. Сейчас достаточно видеть, что данные и действия записаны рядом." },
        { type: "note", html: "Класс не запрещает написать <code>hero.health -= 80</code> в обход метода. Но теперь понятно, где искать правило и каким действием пользоваться." }
      ]
    },
    {
      id: "oop_intro_p2",
      type: "predict",
      title: "Два персонажа",
      explanation: ["По одному классу создали двух персонажей. Урон получил только один. Что выведет программа?"],
      code: "class Hero:\n    def __init__(self, name, health):\n        self.name = name\n        self.health = health\n\n    def take_damage(self, damage):\n        self.health -= damage\n        if self.health < 0:\n            self.health = 0\n\nfirst = Hero(\"Лия\", 100)\nsecond = Hero(\"Борис\", 100)\n\nfirst.take_damage(25)\n\nprint(first.health)\nprint(second.health)",
      expectedOutput: "75\n100",
      explain: "Класс у персонажей общий, а здоровье у каждого своё. Вызов <code>first.take_damage(25)</code> меняет только объект <code>first</code>. Если у тебя получилось 75 дважды, запомни: класс это описание, а не общий персонаж."
    },
    {
      id: "oop_intro_q2",
      type: "quiz",
      title: "Нужен ли класс",
      question: "В каком случае класс принесёт больше всего пользы?",
      options: [
        "Нужно один раз сложить два числа",
        "Нужно хранить цены трёх товаров по их названиям",
        "В игре много персонажей, у каждого своё здоровье и общие правила его изменения",
        "Нужно вывести список имён"
      ],
      correct: 2,
      explain: "Класс удобен, когда есть много похожих объектов, у которых есть и данные, и действия с правилами. Для цен хватит словаря, для имён списка, а для сложения не нужно ни то ни другое."
    }
  ]
});
