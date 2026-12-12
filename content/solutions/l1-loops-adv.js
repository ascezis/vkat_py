window.COURSE_SOLUTIONS = window.COURSE_SOLUTIONS || [];
window.COURSE_SOLUTIONS.push(
  {
    taskId: "l1_loop_f1",
    title: "Когда можно объявить число простым",
    intro: "Для отказа достаточно одного делителя. Для успеха нужно проверить все возможные делители.",
    steps: [
      {
        title: "Ход решения",
        text: "Числа меньше 2 сразу дают False. Если поместить True внутрь цикла, 9 признаётся простым после проверки только делителя 2."
      },
      {
        title: "Как получается результат",
        text: "После переноса return True за цикл 9 успевает дойти до делителя 3. Для 7 цикл завершится без делителя, и True будет обоснован."
      }
    ],
    code: "def is_prime(n):\n    if n < 2:\n        return False\n    for d in range(2, n):\n        if n % d == 0:\n            return False\n    return True\n\nprint(is_prime(7), is_prime(9))",
    output: "True False"
  },
  {
    taskId: "l1_loop_c1",
    title: "Разбор числа справа налево",
    intro: "Извлекаем цифры арифметикой, пока в числе что-то осталось.",
    steps: [
      {
        title: "Ход решения",
        text: "Для 1234 получаем 4, затем заменяем число на 123. На следующих шагах добавляются 3, 2 и 1."
      },
      {
        title: "Как получается результат",
        text: "Когда n становится 0, цикл заканчивается и сумма равна 10. Для исходного нуля цикл сразу пропускается."
      }
    ],
    code: "def digit_sum(n):\n    total = 0\n    while n > 0:\n        total += n % 10\n        n //= 10\n    return total\n\nprint(digit_sum(1234))",
    output: "10"
  },
  {
    taskId: "l1_loop_c2",
    title: "Количество переходов до единицы",
    intro: "Считаем переходы между значениями, начиная с нуля.",
    steps: [
      {
        title: "Ход решения",
        text: "Для чётного n делим его пополам целочисленно, для нечётного вычисляем 3n + 1. После любой ветки увеличиваем счётчик один раз."
      },
      {
        title: "Как получается результат",
        text: "У 6 первый переход ведёт к 3, затем к 10. До 1 получается восемь переходов. Для n = 1 ответ сразу равен нулю."
      }
    ],
    code: "def collatz_steps(n):\n    steps = 0\n    while n != 1:\n        if n % 2 == 0:\n            n = n // 2\n        else:\n            n = 3 * n + 1\n        steps += 1\n    return steps\n\nprint(collatz_steps(6))",
    output: "8"
  },
  {
    taskId: "l1_loop_c3",
    title: "Первая пара индексов с нужной суммой",
    intro: "Порядок двух циклов задаёт, какую пару считать первой.",
    steps: [
      {
        title: "Ход решения",
        text: "Для i = 0 последовательно проверяем j = 1, 2 и дальше. Затем увеличиваем i. Так индексы различаются и выполняется i < j."
      },
      {
        title: "Как получается результат",
        text: "Как только сумма совпала, возвращаем i, j. Если перебор завершился без совпадений, возвращаем None после обоих циклов."
      }
    ],
    code: "def pair_sum(nums, target):\n    for i in range(len(nums)):\n        for j in range(i + 1, len(nums)):\n            if nums[i] + nums[j] == target:\n                return i, j\n    return None\n\nprint(pair_sum([2, 7, 11, 15], 9))",
    output: "(0, 1)"
  },
  {
    taskId: "l1_loop_c4",
    title: "Список простых чисел через for и else",
    intro: "Внешний цикл выбирает число, внутренний проверяет, можно ли его добавить.",
    steps: [
      {
        title: "Ход решения",
        text: "Для 9 внутренний цикл доходит до 3 и завершается через break, поэтому ветка else пропускается."
      },
      {
        title: "Как получается результат",
        text: "У 7 делитель не находится, и else добавляет число. Внешний цикл идёт по возрастанию до n включительно."
      }
    ],
    code: "def primes_up_to(n):\n    result = []\n    for k in range(2, n + 1):\n        for d in range(2, k):\n            if k % d == 0:\n                break\n        else:\n            result.append(k)\n    return result\n\nprint(primes_up_to(20))",
    output: "[2, 3, 5, 7, 11, 13, 17, 19]"
  },
  {
    taskId: "l1_loop_c5",
    title: "Цифры без переноса внутри строки",
    intro: "Два цикла отвечают за номер строки и повторение цифры.",
    steps: [
      {
        title: "Ход решения",
        text: "При i = 3 внутренний цикл трижды печатает 3. Пустой end убирает и перенос, и разделитель между цифрами."
      },
      {
        title: "Как получается результат",
        text: "Пустой print после внутреннего цикла завершает строку. Следующее i начинает новую строку."
      }
    ],
    code: "for i in range(1, 6):\n    for _ in range(i):\n        print(i, end=\"\")\n    print()",
    output: "1\n22\n333\n4444\n55555"
  },
  {
    taskId: "l1_loop_f2",
    title: "Остановка подсчёта на первом нуле",
    intro: "Подсчёт префикса заканчивается на первом нуле.",
    steps: [
      {
        title: "Ход решения",
        text: "continue пропустил бы только ноль и продолжил считать 7 и 8. break завершает весь цикл."
      },
      {
        title: "Как получается результат",
        text: "В списке [3, 5, 0, 7, 8] счётчик дважды обновляется до нуля. Команда break срабатывает до очередного увеличения."
      }
    ],
    code: "def count_until_zero(nums):\n    count = 0\n    for x in nums:\n        if x == 0:\n            break\n        count += 1\n    return count\n\nprint(count_until_zero([3, 5, 0, 7, 8]))",
    output: "2"
  },
  {
    taskId: "l1_loop_c6",
    title: "Текущая серия и лучший результат",
    intro: "Серия учитывает только соседние совпадения.",
    steps: [
      {
        title: "Ход решения",
        text: "При совпадении с предыдущим элементом увеличиваем current. Для первого элемента и при смене значения начинаем новую серию длины 1."
      },
      {
        title: "Как получается результат",
        text: "После каждого элемента сравниваем current с best. Так последняя серия тоже учитывается, а пустой список оставляет best равным нулю."
      }
    ],
    code: "def longest_streak(nums):\n    best = 0\n    current = 0\n    for i in range(len(nums)):\n        if i > 0 and nums[i] == nums[i - 1]:\n            current += 1\n        else:\n            current = 1\n        best = max(best, current)\n    return best\n\nprint(longest_streak([1, 1, 2, 2, 2, 3]))",
    output: "3"
  },
  {
    taskId: "l1_loop_c7",
    title: "Двоичная запись через остатки",
    intro: "Двоичную запись можно собрать без bin и format.",
    steps: [
      {
        title: "Ход решения",
        text: "При делении 10 на 2 последовательно получаем остатки 0, 1, 0, 1. Это биты справа налево."
      },
      {
        title: "Как получается результат",
        text: "Добавление каждого нового остатка в начало строки даёт 1010. Для нуля сразу возвращаем строку «0», иначе цикл оставил бы строку пустой."
      }
    ],
    code: "def to_binary(n):\n    if n == 0:\n        return \"0\"\n    result = \"\"\n    while n > 0:\n        result = str(n % 2) + result\n        n //= 2\n    return result\n\nprint(to_binary(10))",
    output: "1010"
  }
);
