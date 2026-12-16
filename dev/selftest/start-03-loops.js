/**
 * Эталоны и некорректные решения для темы «Циклы» этапа «Начало»
 * Хранятся отдельно от контента ученика.
 */

window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};

window.COURSE_SELFTEST["loop_1"] = {
  reference: "for i in range(1, 6):\n    print(i)",
  wrong: [
    {
      name: "range(1, 5): потеряна пятёрка",
      code: "for i in range(1, 5):\n    print(i)"
    },
    {
      name: "с нуля",
      code: "for i in range(0, 5):\n    print(i)"
    },
    {
      name: "без for",
      code: "print(\"1\\n2\\n3\\n4\\n5\")"
    },
    {
      name: "обход: список [1] без range()",
      code: "for _ in [1]:\n    print(\"1\\n2\\n3\\n4\\n5\")"
    }
  ]
};

window.COURSE_SELFTEST["loop_2"] = {
  reference: "for i in range(3, 0, -1):\n    print(i)",
  wrong: [
    {
      name: "положительный шаг: пусто",
      code: "for i in range(3, 0, 1):\n    print(i)"
    },
    {
      name: "по возрастанию",
      code: "for i in range(1, 4):\n    print(i)"
    },
    {
      name: "range(2, 0, -1): потеряна тройка",
      code: "for i in range(2, 0, -1):\n    print(i)"
    },
    {
      name: "print с тремя аргументами (не по строке)",
      code: "for i in range(3, 0, -1):\n    print(i, end=\" \")"
    },
    {
      name: "обход: список [3, 2, 1] без range()",
      code: "for i in [3, 2, 1]:\n    print(i)"
    }
  ]
};

window.COURSE_SELFTEST["loop_3"] = {
  reference: "total = 0\nfor i in range(1, 6):\n    total += i\nprint(total)",
  wrong: [
    {
      name: "print внутри цикла",
      code: "total = 0\nfor i in range(1, 6):\n    total += i\n    print(total)"
    },
    {
      name: "range(1, 5)",
      code: "total = 0\nfor i in range(1, 5):\n    total += i\nprint(total)"
    },
    {
      name: "print(sum) без цикла",
      code: "total = 0\nprint(sum(range(1, 6)))"
    },
    {
      name: "обход: фиктивный цикл и print(15)",
      code: "total = 0\nfor _ in [1]:\n    pass\nprint(15)"
    },
    {
      name: "обход: sum() внутри цикла",
      code: "total = 0\nfor _ in [1]:\n    total = sum(range(1, 6))\nprint(total)"
    }
  ]
};

window.COURSE_SELFTEST["loop_4"] = {
  reference: "coins = 10\nwhile coins > 0:\n    print(coins)\n    coins -= 3",
  wrong: [
    {
      name: "шаг 2",
      code: "coins = 10\nwhile coins > 0:\n    print(coins)\n    coins -= 2"
    },
    {
      name: "шаг 4",
      code: "coins = 10\nwhile coins > 0:\n    print(coins)\n    coins -= 4"
    },
    {
      name: "сначала уменьшение",
      code: "coins = 10\nwhile coins > 0:\n    coins -= 3\n    print(coins)"
    },
    {
      name: "бесконечный цикл (защитник должен остановить)",
      code: "coins = 10\nwhile coins > 0:\n    print(coins)"
    },
    {
      name: "порог > 3",
      code: "coins = 10\nwhile coins > 3:\n    print(coins)\n    coins -= 3"
    },
    {
      name: "обход: while False и готовый вывод",
      code: "coins = 10\nwhile False:\n    pass\nprint(\"10\\n7\\n4\\n1\")"
    }
  ]
};

window.COURSE_SELFTEST["loop_5"] = {
  reference: "for i in range(1, 7):\n    if i % 3 == 0:\n        print(i)",
  wrong: [
    {
      name: "по чётности",
      code: "for i in range(1, 7):\n    if i % 2 == 0:\n        print(i)"
    },
    {
      name: "с нуля: лишний 0",
      code: "for i in range(0, 7):\n    if i % 3 == 0:\n        print(i)"
    },
    {
      name: "нет if: печатаются все",
      code: "for i in range(1, 7):\n    j = i % 3\n    print(i)"
    }
  ]
};
