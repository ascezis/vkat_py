/**
 * Эталоны и некорректные решения для темы «Строки» этапа «Начало»
 * Хранятся отдельно от контента ученика.
 */

window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};

window.COURSE_SELFTEST["str_1"] = {
  reference: "user = \"Катя\"\nscore = 99\nprint(f\"{user} набрала {score} очков\")",
  wrong: [
    {
      name: "не согласовано число",
      code: "user = \"Катя\"\nscore = 99\nprint(f\"{user} набрала {score} очка\")"
    },
    {
      name: "переменные перепутаны",
      code: "user = \"Катя\"\nscore = 99\nprint(f\"{score} набрала {user} очков\")"
    },
    {
      name: "забыл f",
      code: "user = \"Катя\"\nscore = 99\nprint(\"{user} набрала {score} очков\")"
    }
  ]
};

window.COURSE_SELFTEST["str_2"] = {
  reference: "code = \"RU-10495\"\nprint(code[0:2])",
  wrong: [
    {
      name: "срез [1:3]",
      code: "code = \"RU-10495\"\nprint(code[1:3])"
    },
    {
      name: "срез [0:3]",
      code: "code = \"RU-10495\"\nprint(code[0:3])"
    },
    {
      name: "вся строка",
      code: "code = \"RU-10495\"\nprint(code)"
    }
  ]
};

window.COURSE_SELFTEST["str_3"] = {
  reference: "command = \"start\"\nprint(command.upper())",
  wrong: [
    {
      name: "обход: print(\"START\") без .upper()",
      code: "command = \"start\"\nprint(\"START\")"
    }
  ]
};

window.COURSE_SELFTEST["str_4"] = {
  reference: "phone = \"8-900-123-45\"\nprint(phone.replace(\"-\", \" \"))",
  wrong: [
    {
      name: "удалил дефисы",
      code: "phone = \"8-900-123-45\"\nprint(phone.replace(\"-\", \"\"))"
    },
    {
      name: "заменил только первый",
      code: "phone = \"8-900-123-45\"\nprint(phone.replace(\"-\", \" \", 1))"
    },
    {
      name: "заменил на подчёркивание",
      code: "phone = \"8-900-123-45\"\nprint(phone.replace(\"-\", \"_\"))"
    },
    {
      name: "обход: готовая строка без .replace()",
      code: "phone = \"8-900-123-45\"\nprint(\"8 900 123 45\")"
    }
  ]
};
