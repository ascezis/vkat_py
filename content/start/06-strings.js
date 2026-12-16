/**
 * Тема 6: Строки (методы, срезы, f-строки)
 */

window.COURSE_TOPICS = window.COURSE_TOPICS || [];

window.COURSE_TOPICS.push({
  id: "strings",
  title: "Строки",
  tasks: [
    {
      id: "str_1",
      title: "Форматирование строк: f-строки",
      explanation: [
        "f-строка — это самый современный и удобный способ вставлять значения переменных в текст. Перед открывающей кавычкой ставится буква f, а переменные или выражения внутри текста оборачиваются в фигурные скобки {}.",
        "Это гораздо удобнее и читаемее старой склейки строк через плюс."
      ],
      example: {
        code: 'name = "Алекс"\nlevel = 10\nprint(f"Игрок {name} достиг уровня {level}!")',
        output: "Игрок Алекс достиг уровня 10!"
      },
      assignment: "Даны переменные user = \"Катя\" и score = 99. С помощью f-строки сформируй и напечатай фразу: «Катя набрала 99 очков».",
      starterCode: 'user = "Катя"\nscore = 99\n# Выведи фразу через f-строку\n',
      hint: 'print(f"{user} набрала {score} очков")',
      expectedOutput: "Катя набрала 99 очков",
      astRequirements: {},
      improveTip: "f-строки работают быстрее и нагляднее, чем str(score) + ' очков'. Используй их везде для форматирования текста.",
      successMessage: "f-строка составлена идеально!"
    },
    {
      id: "str_2",
      title: "Срезы строк [start:stop]",
      explanation: [
        "Строка в Python — это последовательность символов. Как и в списках, у каждого символа есть индекс от 0.",
        "Срез [start:stop] позволяет «вырезать» часть строки: от индекса start до stop (не включая stop)."
      ],
      example: {
        code: 'word = "питон"\nprint(word[0:3])',
        output: "пит"
      },
      assignment: "Дана строка code = \"RU-10495\". Вырежи первые 2 символа (префикс страны \"RU\") с помощью среза [0:2] и выведи их через print().",
      starterCode: 'code = "RU-10495"\n# Сделай срез первых двух символов и выведи\n',
      hint: 'print(code[0:2])',
      expectedOutput: "RU",
      // Регистр — суть задания: вывод сравнивается точно
      strictOutput: true,
      astRequirements: {},
      improveTip: "Если срез начинается с нуля, 0 можно не писать: code[:2] делает то же самое.",
      successMessage: "Срез строки получен точно!"
    },
    {
      id: "str_3",
      title: "Методы регистра: .upper() и .lower()",
      explanation: [
        "Строки имеют встроенные методы. Метод text.upper() возвращает копию строки, где все буквы заглавные.",
        "Метод text.lower() переводит все буквы в строчные. Это часто нужно для поиска и сравнения без учета регистра."
      ],
      example: {
        code: 'msg = "Привет"\nprint(msg.upper())\nprint(msg.lower())',
        output: "ПРИВЕТ\nпривет"
      },
      assignment: "Дана строка command = \"start\". Преврати её в верхний регистр через .upper() и напечатай результат.",
      starterCode: 'command = "start"\n# Выведи command в верхнем регистре\n',
      hint: 'print(command.upper())',
      expectedOutput: "START",
      // Регистр — суть задания: вывод сравнивается точно
      strictOutput: true,
      astRequirements: {
        require_calls: ["upper"]
      },
      improveTip: "Строки в Python неизменяемы (immutable): метод command.upper() не меняет саму переменную command, а возвращает новую строку.",
      successMessage: "Регистр строки успешно изменён!"
    },
    {
      id: "str_4",
      title: "Замена подстроки через .replace()",
      explanation: [
        "Метод text.replace(старое, новое) заменяет все вхождения одного фрагмента текста на другой.",
        "Он часто используется для очистки текста, исправления ссылок и форматирования данных."
      ],
      example: {
        code: 'text = "кот и пёс"\nprint(text.replace("кот", "кит"))',
        output: "кит и пёс"
      },
      assignment: "Дана строка phone = \"8-900-123-45\". Замени все дефисы \"-\" на пробелы \" \" с помощью .replace() и выведи полученный номер.",
      starterCode: 'phone = "8-900-123-45"\n# Замени дефисы на пробелы и выведи строку\n',
      hint: 'print(phone.replace("-", " "))',
      expectedOutput: "8 900 123 45",
      // Задание про точную замену: двойные пробелы не засчитываются
      strictOutput: true,
      astRequirements: {
        require_calls: ["replace"]
      },
      improveTip: "Метод replace чувствителен к регистру и заменяет все найденные фрагменты по умолчанию.",
      successMessage: "Все задания финальной темы выполнены!"
    }
  ]
});
