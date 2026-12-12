window.COURSE_SOLUTIONS = window.COURSE_SOLUTIONS || [];
window.COURSE_SOLUTIONS.push(
  {
    taskId: "l1_nest_f1",
    title: "Доступ к полю текущей записи",
    intro: "Вложенность определяет, к какому объекту применим ключ name.",
    steps: [
      {
        title: "Ход решения",
        text: "users — список. Его элементы выбираются по индексу, а не по имени поля."
      },
      {
        title: "Как получается результат",
        text: "Цикл уже достал очередной словарь в user. Обращение user[\"name\"] добавляет имя этого человека в список результата."
      }
    ],
    code: "def get_names(users):\n    result = []\n    for user in users:\n        result.append(user[\"name\"])\n    return result\n\nprint(get_names([{\"name\": \"Анна\", \"score\": 82}]))",
    output: "['Анна']"
  },
  {
    taskId: "l1_nest_c1",
    title: "Лучшая запись с сохранением первого места при ничьей",
    intro: "В словаре лидера остаются и имя, и счёт.",
    steps: [
      {
        title: "Ход решения",
        text: "Пустой список обрабатываем до обращения к первому элементу. В непустом списке первая запись задаёт начального лидера."
      },
      {
        title: "Как получается результат",
        text: "Равный счёт не меняет best. После прохода из лучшей записи берём имя, не сам словарь."
      }
    ],
    code: "def top_scorer(users):\n    if not users:\n        return None\n    best = users[0]\n    for user in users:\n        if user[\"score\"] > best[\"score\"]:\n            best = user\n    return best[\"name\"]\n\nprint(top_scorer([{\"name\": \"Анна\", \"score\": 82}, {\"name\": \"Вера\", \"score\": 91}]))",
    output: "Вера"
  },
  {
    taskId: "l1_nest_c2",
    title: "Фильтр записей по вложенному списку",
    intro: "Вложенный список используется для отбора, а результатом служит другое поле записи.",
    steps: [
      {
        title: "Ход решения",
        text: "post[\"tags\"] даёт список тегов конкретного поста. in проверяет наличие конкретной строки."
      },
      {
        title: "Как получается результат",
        text: "При совпадении добавляем post[\"title\"]. Прямой обход сохраняет порядок, а отсутствие совпадений оставляет пустой список."
      }
    ],
    code: "def filter_by_tag(posts, tag):\n    titles = []\n    for post in posts:\n        if tag in post[\"tags\"]:\n            titles.append(post[\"title\"])\n    return titles\n\nprint(filter_by_tag([{\"title\": \"Гайд\", \"tags\": [\"python\"]}], \"python\"))",
    output: "['Гайд']"
  },
  {
    taskId: "l1_nest_c3",
    title: "Имена по убыванию счёта",
    intro: "Сначала упорядочиваем целые записи, затем извлекаем имена.",
    steps: [
      {
        title: "Ход решения",
        text: "Ключ get_score определяет порядок по счёту. sorted создаёт новый список, reverse=True даёт убывание."
      },
      {
        title: "Как получается результат",
        text: "Сортировка стабильна и сохраняет порядок записей с одинаковым счётом. Из упорядоченных записей достаём имена."
      }
    ],
    code: "def get_score(user):\n    return user[\"score\"]\n\ndef sort_names_by_score(users):\n    ranking = sorted(users, key=get_score, reverse=True)\n    names = []\n    for user in ranking:\n        names.append(user[\"name\"])\n    return names\n\nprint(sort_names_by_score([{\"name\": \"Анна\", \"score\": 82}, {\"name\": \"Вера\", \"score\": 91}]))",
    output: "['Вера', 'Анна']"
  },
  {
    taskId: "l1_nest_c4",
    title: "Отдельная группа имён на каждый город",
    intro: "В результирующем словаре каждый город хранит свой список.",
    steps: [
      {
        title: "Ход решения",
        text: "setdefault возвращает существующий список либо создаёт его для нового города. append выполняется для возвращённого списка."
      },
      {
        title: "Как получается результат",
        text: "Люди идут по исходному порядку, поэтому в каждой группе имена сохраняют этот порядок. Для пустого ввода словарь остаётся пустым."
      }
    ],
    code: "def group_names_by_city(people):\n    groups = {}\n    for person in people:\n        groups.setdefault(person[\"city\"], []).append(person[\"name\"])\n    return groups\n\nprint(group_names_by_city([{\"name\": \"Анна\", \"city\": \"Омск\"}]))",
    output: "{'Омск': ['Анна']}"
  },
  {
    taskId: "l1_nest_c5",
    title: "Движение по пути во вложенном словаре",
    intro: "На каждом шаге текущим становится значение очередного ключа.",
    steps: [
      {
        title: "Ход решения",
        text: "Для пути db, port сначала current становится словарём настроек базы, затем числом 5432."
      },
      {
        title: "Как получается результат",
        text: "Если очередного ключа не хватает, сразу возвращаем default. При пустом пути цикл пропускается, и current остаётся равен data."
      }
    ],
    code: "def get_in(data, path, default):\n    current = data\n    for key in path:\n        if key not in current:\n            return default\n        current = current[key]\n    return current\n\nprint(get_in({\"db\": {\"port\": 5432}}, [\"db\", \"port\"], 0))",
    output: "5432"
  },
  {
    taskId: "l1_nest_f2",
    title: "Независимые списки групп",
    intro: "Группы смешиваются, когда разные ключи указывают на один список.",
    steps: [
      {
        title: "Ход решения",
        text: "Если для всех ключей взять один общий список, добавление «лиса» видно даже в группе длины 3."
      },
      {
        title: "Как получается результат",
        text: "setdefault с новым пустым списком при каждом вызове создаёт отдельную группу при первом появлении длины. Для существующей группы используется её собственный список."
      }
    ],
    code: "def collect_by_length(words):\n    groups = {}\n    for w in words:\n        groups.setdefault(len(w), []).append(w)\n    return groups\n\nprint(collect_by_length([\"кот\", \"сом\", \"лиса\"]))",
    output: "{3: ['кот', 'сом'], 4: ['лиса']}"
  },
  {
    taskId: "l1_nest_c6",
    title: "Слияние настроек с сохранением исходников",
    intro: "Переопределения нужно наложить на самостоятельную копию настроек.",
    steps: [
      {
        title: "Ход решения",
        text: "deepcopy копирует уровни defaults, поэтому обновление вложенного порта не меняет исходный словарь."
      },
      {
        title: "Как получается результат",
        text: "Проходим по разделам и ключам overrides. Создаём недостающие разделы и копируем новые значения, чтобы результат не делил изменяемые объекты с исходными настройками."
      }
    ],
    code: "import copy\n\ndef merge_settings(defaults, overrides):\n    result = copy.deepcopy(defaults)\n    for section, options in overrides.items():\n        if section not in result:\n            result[section] = {}\n        for key, value in options.items():\n            result[section][key] = copy.deepcopy(value)\n    return result\n\nprint(merge_settings({\"db\": {\"port\": 5432}}, {\"db\": {\"port\": 6543}}))",
    output: "{'db': {'port': 6543}}"
  },
  {
    taskId: "l1_nest_c7",
    title: "Столбцы с заполнением пропусков",
    intro: "Каждому столбцу нужно по одному значению на запись.",
    steps: [
      {
        title: "Ход решения",
        text: "Первый проход находит a, затем b. Повторный a уже есть в списке, поэтому позиция столбца не меняется."
      },
      {
        title: "Как получается результат",
        text: "get возвращает None для отсутствующего ключа. Поэтому b получает [None, 3], а не столбец длины один."
      }
    ],
    code: "def columns(records):\n    keys = []\n    for record in records:\n        for key in record:\n            if key not in keys:\n                keys.append(key)\n    result = {}\n    for key in keys:\n        result[key] = []\n        for record in records:\n            result[key].append(record.get(key))\n    return result\n\nprint(columns([{\"a\": 1}, {\"a\": 2, \"b\": 3}]))",
    output: "{'a': [1, 2], 'b': [None, 3]}"
  }
);
