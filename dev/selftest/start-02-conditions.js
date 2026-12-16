/**
 * Эталоны и некорректные решения для темы «Условия» этапа «Начало»
 * Хранятся отдельно от контента ученика.
 */

window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};

window.COURSE_SELFTEST["cond_1"] = {
  reference: "energy = 80\nif energy > 50:\n    print(\"Хватит сил для рывка\")",
  wrong: [
    {
      name: "без if (только печать)",
      code: "energy = 80\nprint(\"Хватит сил для рывка\")"
    },
    {
      name: "знак не в ту сторону",
      code: "energy = 80\nif energy < 50:\n    print(\"Хватит сил для рывка\")"
    },
    {
      name: "опечатка в фразе",
      code: "energy = 80\nif energy > 50:\n    print(\"Хватит сил\")"
    }
  ]
};

window.COURSE_SELFTEST["cond_2"] = {
  reference: "speed = 45\nif speed > 60:\n    print(\"Штраф\")\nelse:\n    print(\"В пределах нормы\")",
  wrong: [
    {
      name: "else не тот текст",
      code: "speed = 45\nif speed > 60:\n    print(\"Штраф\")\nelse:\n    print(\"Превышение\")"
    },
    {
      name: "без if",
      code: "speed = 45\nprint(\"В пределах нормы\")"
    },
    {
      name: "ветки перепутаны",
      code: "speed = 45\nif speed > 60:\n    print(\"В пределах нормы\")\nelse:\n    print(\"Штраф\")"
    }
  ]
};

window.COURSE_SELFTEST["cond_3"] = {
  reference: "rating = 4\nif rating == 5:\n    print(\"Отлично\")\nelif rating == 4:\n    print(\"Хорошо\")\nelse:\n    print(\"Нужно подучить\")",
  wrong: [
    {
      name: "elif по 3",
      code: "rating = 4\nif rating == 5:\n    print(\"Отлично\")\nelif rating == 3:\n    print(\"Хорошо\")\nelse:\n    print(\"Нужно подучить\")"
    },
    {
      name: "= вместо == (SyntaxError)",
      code: "rating = 4\nif rating = 5:\n    print(\"Отлично\")\nelif rating == 4:\n    print(\"Хорошо\")\nelse:\n    print(\"Нужно подучить\")"
    }
  ]
};

window.COURSE_SELFTEST["cond_4"] = {
  reference: "age = 16\nhas_ticket = True\nif age >= 14 and has_ticket == True:\n    print(\"Проходи на сеанс\")",
  wrong: [
    {
      name: "порог 18",
      code: "age = 16\nhas_ticket = True\nif age >= 18 and has_ticket:\n    print(\"Проходи на сеанс\")"
    },
    {
      name: "вывернутое условие",
      code: "age = 16\nhas_ticket = True\nif age < 14 or not has_ticket:\n    print(\"Проходи на сеанс\")"
    }
  ]
};
