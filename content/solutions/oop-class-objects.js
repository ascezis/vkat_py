window.COURSE_SOLUTIONS = window.COURSE_SOLUTIONS || [];
window.COURSE_SOLUTIONS.push(
  {
    taskId: "oop_obj_c1",
    title: "Атрибуты объекта через точку",
    intro: "Объект hero уже создан. Нужно записать имя и здоровье внутрь самого объекта, а не в отдельные переменные.",
    steps: [
      {
        title: "Отличие hero.health от переменной health",
        text: "Запись health = 80 создаёт обычную переменную рядом, но у самого объекта hero атрибута health не появляется. Присваивание через точку hero.health = 80 сохраняет здоровье именно внутри персонажа hero."
      },
      {
        title: "Задай точные значения и типы",
        text: "Имя \"Мира\" передаётся строкой в кавычках, а здоровье 80 — целым числом без кавычек. Если записать hero.health = \"80\", проверка не пройдёт, потому что ожидается число."
      }
    ],
    code: "class Hero:\n    pass\n\nhero = Hero()\nhero.name = \"Мира\"\nhero.health = 80"
  },
  {
    taskId: "oop_obj_f1",
    title: "Почему second = first не создаёт второй объект",
    intro: "Исправим программу так, чтобы first и second были двумя отдельными персонажами с собственным здоровьем.",
    steps: [
      {
        title: "Разбери ошибку с second = first",
        text: "Присваивание second = first не создаёт новый объект — оно только даёт второе имя тому же персонажу. Поэтому second.health = 50 перезаписывает здоровье и для first, и программа печатает 50 дважды."
      },
      {
        title: "Создай второго персонажа вызовом Hero()",
        text: "Новый объект появляется только при вызове класса со скобками: second = Hero(). Теперь у first остаётся health = 100, у second — health = 50, и вывод равен 100 и 50."
      }
    ],
    code: "class Hero:\n    pass\n\nfirst = Hero()\nfirst.health = 100\n\nsecond = Hero()\nsecond.health = 50\n\nprint(first.health)\nprint(second.health)",
    output: "100\n50"
  },
  {
    taskId: "oop_obj_c2",
    title: "Изменение атрибута объекта в функции",
    intro: "Функция take_damage получает объект hero и должна обновить его атрибут health без ухода ниже нуля.",
    steps: [
      {
        title: "Меняй атрибут, а не возвращай вычисление",
        text: "Частая ошибка — написать return max(hero.health - damage, 0). Это вычисляет новое число, но сам атрибут hero.health остаётся прежним (например, 50 вместо 30 при уроне 20)."
      },
      {
        title: "Ограничь здоровье нулём",
        text: "Сначала вычти урон из hero.health. Если при здоровье 50 пришёл урон 80 и получилось -30, условие hero.health < 0 исправит значение на 0. Возвращать из функции ничего не нужно."
      }
    ],
    code: "class Hero:\n    pass\n\ndef take_damage(hero, damage):\n    hero.health -= damage\n    if hero.health < 0:\n        hero.health = 0"
  },
  {
    taskId: "oop_obj_c3",
    title: "Создание и возврат нового объекта из функции",
    intro: "Объявим класс Monster и функцию create_monster, которая при каждом вызове возвращает новый экземпляр.",
    steps: [
      {
        title: "Вызывай Monster() внутри функции",
        text: "Если создать m = Monster() один раз вне функции, то вызов create_monster(\"Тролль\", 90) перезапишет прежнего монстра и оба вызова вернут один и тот же объект. Создание monster = Monster() внутри функции гарантирует новый объект на каждый вызов."
      },
      {
        title: "Заполни атрибуты и верни monster",
        text: "Запиши параметры в monster.name и monster.health, затем верни объект через return monster. Без return функция вернёт None, и обращение к .name вызовет ошибку."
      }
    ],
    code: "class Monster:\n    pass\n\ndef create_monster(name, health):\n    monster = Monster()\n    monster.name = name\n    monster.health = health\n    return monster"
  },
  {
    taskId: "oop_obj_s1",
    title: "Поиск объекта с максимальным атрибутом",
    intro: "Обойдём непустой список героев и сравним их по атрибуту health, чтобы вернуть самого крепкого.",
    steps: [
      {
        title: "Почему нужно строгое > вместо >=",
        text: "Допустим, в списке [first, second] у обоих героев здоровье равно 70. С условием >= на втором шаге 70 >= 70 сработает, и best переключится на second. Строгое > меняет best только при большем значении, сохраняя первого лидера."
      },
      {
        title: "Сравнивай здоровье, а храни сам объект",
        text: "Возьми best = heroes[0] — так сразу обрабатывается и список из одного героя. В цикле сравнивай числа hero.health > best.health, а в best сохраняй найденный объект и верни его после цикла."
      }
    ],
    code: "class Hero:\n    pass\n\ndef strongest(heroes):\n    best = heroes[0]\n    for hero in heroes:\n        if hero.health > best.health:\n            best = hero\n    return best"
  }
);
