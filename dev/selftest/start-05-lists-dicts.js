/**
 * Эталоны и некорректные решения для темы «Списки и словари» этапа «Начало»
 * Хранятся отдельно от контента ученика.
 */

window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};

window.COURSE_SELFTEST["ld_1"] = {
  reference: "heroes = [\"Маг\", \"Воин\", \"Лучник\"]\nprint(heroes[1])",
  wrong: [
    {
      name: "нулевой индекс",
      code: "heroes = [\"Маг\", \"Воин\", \"Лучник\"]\nprint(heroes[0])"
    },
    {
      name: "второй индекс",
      code: "heroes = [\"Маг\", \"Воин\", \"Лучник\"]\nprint(heroes[2])"
    },
    {
      name: "весь список",
      code: "heroes = [\"Маг\", \"Воин\", \"Лучник\"]\nprint(heroes)"
    },
    {
      name: "обход: print(\"Воин\") без списка heroes",
      code: "print(\"Воин\")"
    }
  ]
};

window.COURSE_SELFTEST["ld_2"] = {
  reference: "quest = [\"лес\", \"пещера\"]\nquest.append(\"замок\")\nprint(len(quest))",
  wrong: [
    {
      name: "забыл append",
      code: "quest = [\"лес\", \"пещера\"]\nprint(len(quest))"
    },
    {
      name: "append возвращает None",
      code: "quest = [\"лес\", \"пещера\"]\nquest = quest.append(\"замок\")\nprint(len(quest))"
    },
    {
      name: "вложенный список дважды",
      code: "quest = [\"лес\", \"пещера\"]\nquest.append(\"замок\")\nquest.append(\"замок\")\nprint(len(quest))"
    },
    {
      name: "обход: print(3) без append и len",
      code: "quest = [\"лес\", \"пещера\"]\nprint(3)"
    }
  ]
};

window.COURSE_SELFTEST["ld_3"] = {
  reference: "scores = [10, 20, 30]\nfor s in scores:\n    print(s)",
  wrong: [
    {
      name: "пустое тело",
      code: "scores = [10, 20, 30]\nfor s in scores:\n    pass"
    },
    {
      name: "print списка без for",
      code: "scores = [10, 20, 30]\nprint(scores)"
    },
    {
      name: "print(*scores) без for",
      code: "scores = [10, 20, 30]\nprint(*scores, sep=\"\\n\")"
    }
  ]
};

window.COURSE_SELFTEST["ld_4"] = {
  reference: "item = {\"title\": \"Факел\", \"cost\": 15}\nprint(item[\"cost\"])",
  wrong: [
    {
      name: "не тот ключ",
      code: "item = {\"title\": \"Факел\", \"cost\": 15}\nprint(item[\"title\"])"
    },
    {
      name: "ключ без кавычек",
      code: "item = {\"title\": \"Факел\", \"cost\": 15}\nprint(item[cost])"
    },
    {
      name: "весь словарь",
      code: "item = {\"title\": \"Факел\", \"cost\": 15}\nprint(item)"
    },
    {
      name: "обход: print(15) без словаря item",
      code: "print(15)"
    }
  ]
};
