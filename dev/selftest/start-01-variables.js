/**
 * Эталоны и некорректные решения для темы «Переменные и вывод» этапа «Начало»
 * Хранятся отдельно от контента ученика.
 */

window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};

window.COURSE_SELFTEST["var_1"] = {
  reference: "print(\"вкат в python\")",
  wrong: [
  ]
};

window.COURSE_SELFTEST["var_2"] = {
  reference: "coins = 50\nprint(coins)",
  wrong: [
    {
      name: "печатают имя переменной",
      code: "print(\"coins\")"
    },
    {
      name: "другое число",
      code: "coins = 5\nprint(coins)"
    },
    {
      name: "обход: print(50) без переменной coins",
      code: "print(50)"
    }
  ]
};

window.COURSE_SELFTEST["var_3"] = {
  reference: "level1 = 20\nlevel2 = 35\ntotal = level1 + level2\nprint(total)",
  wrong: [
    {
      name: "умножение",
      code: "level1 = 20\nlevel2 = 35\ntotal = level1 * level2\nprint(total)"
    },
    {
      name: "лишняя единица",
      code: "level1 = 20\nlevel2 = 35\ntotal = level1 + level2\nprint(total + 1)"
    },
    {
      name: "опечатка во втором уровне",
      code: "level1 = 20\nlevel2 = 30\ntotal = level1 + level2\nprint(total)"
    },
    {
      name: "обход: print(55) без переменных level2 и total",
      code: "level1 = 20\nprint(55)"
    }
  ]
};

window.COURSE_SELFTEST["var_4"] = {
  reference: "price_str = \"120\"\nprice = int(price_str) + 30\nprint(price)",
  wrong: [
    {
      name: "строка склеилась",
      code: "price_str = \"120\"\nprint(price_str + 30)"
    },
    {
      name: "не преобразовал: умножение строки",
      code: "price_str = \"120\"\nprint(price_str * 2)"
    },
    {
      name: "другая надбавка",
      code: "price_str = \"120\"\nprint(int(price_str) + 300)"
    },
    {
      name: "обход: print(150) без вызова int()",
      code: "price_str = \"120\"\nprint(150)"
    }
  ]
};

window.COURSE_SELFTEST["var_5"] = {
  reference: "name = input()\nprint(f\"Привет, {name}!\")",
  wrong: [
    {
      name: "без имени",
      code: "name = input()\nprint(\"Привет!\")"
    },
    {
      name: "хардкод первого теста (должен падать на втором)",
      code: "print(\"Привет, Алекс!\")"
    },
    {
      name: "не читает, а повторяет ввод без приветствия",
      code: "name = input()\nprint(name)"
    }
  ]
};
