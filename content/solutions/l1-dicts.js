window.COURSE_SOLUTIONS = window.COURSE_SOLUTIONS || [];
window.COURSE_SOLUTIONS.push(
  {
    taskId: "l1_dict_c1",
    title: "Цена по ключу с запасным значением",
    intro: "Один вызов словаря обрабатывает и известный товар, и отсутствующий.",
    steps: [
      {
        title: "Ход решения",
        text: "Первый аргумент get указывает ключ. Если ключ «чай» есть в словаре, метод возвращает 100."
      },
      {
        title: "Как получается результат",
        text: "Второй аргумент срабатывает только при отсутствии ключа. Для «сок» получаем 0 без исключения."
      }
    ],
    code: "def get_price(prices, name):\n    return prices.get(name, 0)\n\nmenu = {\"чай\": 100, \"кофе\": 150}\nprint(get_price(menu, \"чай\"))\nprint(get_price(menu, \"сок\"))",
    output: "100\n0"
  },
  {
    taskId: "l1_dict_f1",
    title: "Пополнение склада без KeyError",
    intro: "Увеличение остатка должно работать и при первом появлении товара.",
    steps: [
      {
        title: "Ход решения",
        text: "Выражение stock[name] += count сначала читает stock[name]. Для груш чтение падает, потому что ключ ещё не создан."
      },
      {
        title: "Как получается результат",
        text: "get подставляет 0 для груш. Запись по ключу создаёт их остаток 3 или обновляет уже существующий остаток яблок до 7."
      }
    ],
    code: "def add_item(stock, name, count):\n    stock[name] = stock.get(name, 0) + count\n    return stock[name]\n\nstock = {\"яблоки\": 5}\nprint(add_item(stock, \"яблоки\", 2))\nprint(add_item(stock, \"груши\", 3))",
    output: "7\n3"
  },
  {
    taskId: "l1_dict_c2",
    title: "Счётчик символов в словаре",
    intro: "Ключ хранит символ, а значение показывает, сколько раз он уже встретился.",
    steps: [
      {
        title: "Ход решения",
        text: "До цикла словарь пуст. При первой букве a метод get даёт 0, после прибавления единицы записываем 1."
      },
      {
        title: "Как получается результат",
        text: "Вторая a найдёт существующую единицу и увеличит её до 2. При пустой строке цикл пропускается, и результат остаётся пустым."
      }
    ],
    code: "def count_chars(text):\n    result = {}\n    for ch in text:\n        result[ch] = result.get(ch, 0) + 1\n    return result\n\nprint(count_chars(\"abca\"))",
    output: "{'a': 2, 'b': 1, 'c': 1}"
  },
  {
    taskId: "l1_dict_c3",
    title: "Сумма корзины по двум словарям",
    intro: "У корзины и прайс-листа общий ключ — название товара.",
    steps: [
      {
        title: "Ход решения",
        text: "items выдаёт количество вместе с названием. По названию находим цену одной единицы в prices."
      },
      {
        title: "Как получается результат",
        text: "Две упаковки чая стоят 200, одна пачка кофе — 150. Накопитель даёт 350, а для пустой корзины остаётся равным 0."
      }
    ],
    code: "def total_price(prices, cart):\n    total = 0\n    for name, qty in cart.items():\n        total += prices[name] * qty\n    return total\n\nprint(total_price({\"чай\": 100, \"кофе\": 150}, {\"чай\": 2, \"кофе\": 1}))",
    output: "350"
  },
  {
    taskId: "l1_dict_c4",
    title: "Группы слов по длине",
    intro: "Словарь позволяет каждой длине собрать собственный список слов.",
    steps: [
      {
        title: "Ход решения",
        text: "Для первого слова длины 1 создаём пустую группу. Для bb создаём другую группу под ключом 2."
      },
      {
        title: "Как получается результат",
        text: "Когда приходит c, ключ 1 уже существует. append дописывает слово в ту же группу, сохраняя исходный порядок."
      }
    ],
    code: "def group_by_length(words):\n    result = {}\n    for word in words:\n        n = len(word)\n        if n not in result:\n            result[n] = []\n        result[n].append(word)\n    return result\n\nprint(group_by_length([\"a\", \"bb\", \"c\"]))",
    output: "{1: ['a', 'c'], 2: ['bb']}"
  }
);
