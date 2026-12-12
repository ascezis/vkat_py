window.COURSE_SOLUTIONS = window.COURSE_SOLUTIONS || [];
window.COURSE_SOLUTIONS.push(
  {
    taskId: "l1_tup_f1",
    title: "Сдвиг точки без изменения кортежа",
    intro: "Элементы кортежа нельзя заменить присваиванием по индексу.",
    steps: [
      {
        title: "Ход решения",
        text: "point[0] += dx вызывает TypeError, потому что пытается переписать элемент. Распаковка даёт обычные переменные x и y."
      },
      {
        title: "Как получается результат",
        text: "Для точки (1, 2) и смещения (3, 4) складываем координаты по отдельности. Новый кортеж равен (4, 6)."
      }
    ],
    code: "def move(point, dx, dy):\n    x, y = point\n    return (x + dx, y + dy)\n\nprint(move((1, 2), 3, 4))",
    output: "(4, 6)"
  },
  {
    taskId: "l1_tup_c1",
    title: "Границы списка в одной паре",
    intro: "Кортеж даёт удобный способ вернуть два связанных значения одним результатом.",
    steps: [
      {
        title: "Ход решения",
        text: "min и max находят границы в непустом списке. Для [3, 1, 4] это 1 и 4."
      },
      {
        title: "Как получается результат",
        text: "Запятая собирает значения в порядке условия: сначала минимум, затем максимум."
      }
    ],
    code: "def min_max(nums):\n    return min(nums), max(nums)\n\nprint(min_max([3, 1, 4]))",
    output: "(1, 4)"
  },
  {
    taskId: "l1_tup_c2",
    title: "Перестановка двух элементов",
    intro: "Новый порядок получается при создании нового кортежа.",
    steps: [
      {
        title: "Ход решения",
        text: "Распаковка (1, 2) присваивает 1 переменной a и 2 переменной b."
      },
      {
        title: "Как получается результат",
        text: "В return указываем b перед a. Получается (2, 1), а входная пара остаётся прежней."
      }
    ],
    code: "def swap_pair(pair):\n    a, b = pair\n    return b, a\n\nprint(swap_pair((1, 2)))",
    output: "(2, 1)"
  },
  {
    taskId: "l1_tup_c3",
    title: "Из списка пар в два списка",
    intro: "Из каждой пары нужно взять по одному элементу для каждого списка.",
    steps: [
      {
        title: "Ход решения",
        text: "Цикл назначает имя переменной name, а очки — score. Оба append происходят за один проход по записи."
      },
      {
        title: "Как получается результат",
        text: "Списки растут синхронно: имя Ани и 5 занимают первые позиции. return names, scores возвращает два списка в кортеже."
      }
    ],
    code: "def split_pairs(pairs):\n    names = []\n    scores = []\n    for name, score in pairs:\n        names.append(name)\n        scores.append(score)\n    return names, scores\n\nprint(split_pairs([(\"Аня\", 5), (\"Борис\", 3)]))",
    output: "(['Аня', 'Борис'], [5, 3])"
  },
  {
    taskId: "l1_tup_c4",
    title: "Имя лидера по очкам",
    intro: "Запись лидера определяется по очкам, а возвращается только имя.",
    steps: [
      {
        title: "Ход решения",
        text: "Первая запись задаёт корректное начальное значение даже для отрицательных очков. Дальше сравниваем текущий счёт с лучшим."
      },
      {
        title: "Как получается результат",
        text: "При 7 очках Борис заменяет Аню с 5 очками. Следующая запись с 6 уже не меняет лидера."
      }
    ],
    code: "def best_player(records):\n    best_name, best_score = records[0]\n    for name, score in records:\n        if score > best_score:\n            best_name = name\n            best_score = score\n    return best_name\n\nprint(best_player([(\"Аня\", 5), (\"Борис\", 7), (\"Вера\", 6)]))",
    output: "Борис"
  },
  {
    taskId: "l1_tup_c5",
    title: "Кортеж как ключ счётчика",
    intro: "Считаем записи с учётом порядка обоих элементов пары.",
    steps: [
      {
        title: "Ход решения",
        text: "Кортеж из целых чисел хешируем, поэтому его можно напрямую использовать как ключ."
      },
      {
        title: "Как получается результат",
        text: "Два появления (1, 2) дают 2. Пара (2, 1) — другой ключ и получает свой счётчик."
      }
    ],
    code: "def count_pairs(pairs):\n    result = {}\n    for p in pairs:\n        result[p] = result.get(p, 0) + 1\n    return result\n\nprint(count_pairs([(1, 2), (1, 2), (2, 1)]))",
    output: "{(1, 2): 2, (2, 1): 1}"
  },
  {
    taskId: "l1_tup_c6",
    title: "Ближайшая точка по квадрату расстояния",
    intro: "Квадрат расстояния сохраняет порядок неотрицательных расстояний.",
    steps: [
      {
        title: "Ход решения",
        text: "Для (3, 4) сумма квадратов равна 25, а для (1, 1) — 2. Значит, вторая точка ближе."
      },
      {
        title: "Как получается результат",
        text: "Обновляем результат только при строго меньшем квадрате расстояния. При равенстве сохраняется первая точка."
      }
    ],
    code: "def closest_to_origin(points):\n    best = points[0]\n    best_d = best[0] ** 2 + best[1] ** 2\n    for x, y in points:\n        d = x * x + y * y\n        if d < best_d:\n            best = (x, y)\n            best_d = d\n    return best\n\nprint(closest_to_origin([(3, 4), (1, 1), (5, 0)]))",
    output: "(1, 1)"
  }
);
