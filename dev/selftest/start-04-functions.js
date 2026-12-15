/**
 * Эталоны и некорректные решения для темы «Функции» этапа «Начало»
 * Хранятся отдельно от контента ученика.
 */

window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};

window.COURSE_SELFTEST["fn_1"] = {
  reference: "def say_hello():\n    print(\"Привет, Python!\")\n\n\nsay_hello()",
  wrong: [
    {
      name: "не тот текст",
      code: "def say_hello():\n    print(\"Привет\")\n\n\nsay_hello()"
    },
    {
      name: "без def",
      code: "print(\"Привет, Python!\")"
    },
    {
      name: "другое имя",
      code: "def hello():\n    print(\"Привет, Python!\")\n\n\nhello()"
    },
    {
      name: "функция объявлена, но не вызвана",
      code: "def say_hello():\n    print(\"Привет, Python!\")"
    },
    {
      name: "обход: пустая say_hello и print снаружи",
      code: "def say_hello():\n    pass\n\n\nsay_hello()\nprint(\"Привет, Python!\")"
    }
  ]
};

window.COURSE_SELFTEST["fn_2"] = {
  reference: "def show_score(player, points):\n    print(player, points)\n\n\nshow_score(\"Max\", 100)",
  wrong: [
    {
      name: "аргументы перепутаны",
      code: "def show_score(player, points):\n    print(points, player)\n\n\nshow_score(\"Max\", 100)"
    },
    {
      name: "один параметр",
      code: "def show_score(player):\n    print(player, 100)\n\n\nshow_score(\"Max\")"
    },
    {
      name: "без def",
      code: "print(\"Max 100\")"
    },
    {
      name: "игнорирует аргументы",
      code: "def show_score(player, points):\n    print(\"Max 100\")\n\n\nshow_score(\"Max\", 100)"
    }
  ]
};

window.COURSE_SELFTEST["fn_3"] = {
  reference: "def double(x):\n    return x * 2\n\n\nprint(double(21))",
  wrong: [
    {
      name: "x + 2",
      code: "def double(x):\n    return x + 2\n\n\nprint(double(21))"
    },
    {
      name: "print вместо return",
      code: "def double(x):\n    print(x * 2)\n\n\nprint(double(21))"
    },
    {
      name: "забыл return у x * 2",
      code: "def double(x):\n    x * 2\n\n\nprint(double(21))"
    },
    {
      name: "константа",
      code: "def double(x):\n    return 42\n\n\nprint(double(21))"
    }
  ]
};

window.COURSE_SELFTEST["fn_4"] = {
  reference: "def check_pass(score):\n    if score >= 50:\n        return \"Сдал\"\n    else:\n        return \"Не сдал\"\n\n\nprint(check_pass(75))",
  wrong: [
    {
      name: "строгий знак",
      code: "def check_pass(score):\n    if score > 50:\n        return \"Сдал\"\n    return \"Не сдал\"\n\n\nprint(check_pass(75))"
    },
    {
      name: "нет else и нет возврата",
      code: "def check_pass(score):\n    if score >= 50:\n        return \"Сдал\"\n\n\nprint(check_pass(75))"
    },
    {
      name: "print вместо return",
      code: "def check_pass(score):\n    if score >= 50:\n        print(\"Сдал\")\n    else:\n        print(\"Не сдал\")\n\n\nprint(check_pass(75))"
    },
    {
      name: "другой регистр в «Не сдал»",
      code: "def check_pass(score):\n    if score >= 50:\n        return \"Сдал\"\n    return \"не сдал\"\n\n\nprint(check_pass(75))"
    }
  ]
};

window.COURSE_SELFTEST["fn_5"] = {
  reference: "def calc_damage(base_attack, bonus):\n    return base_attack + bonus\n\n\nprint(calc_damage(30, 15))",
  wrong: [
    {
      name: "умножение",
      code: "def calc_damage(base_attack, bonus):\n    return base_attack * bonus\n\n\nprint(calc_damage(30, 15))"
    },
    {
      name: "print вместо return",
      code: "def calc_damage(base_attack, bonus):\n    print(base_attack + bonus)\n\n\ncalc_damage(30, 15)"
    },
    {
      name: "обход: константа 15 и print(45)",
      code: "def calc_damage(base_attack, bonus):\n    return 15\n\n\nprint(45)"
    }
  ]
};
