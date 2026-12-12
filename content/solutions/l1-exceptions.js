window.COURSE_SOLUTIONS = window.COURSE_SOLUTIONS || [];
window.COURSE_SOLUTIONS.push(
  {
    taskId: "l1_exc_f1",
    title: "Исключение при неверном тексте для int",
    intro: "Тип исключения определяет, выполнится ли обработчик.",
    steps: [
      {
        title: "Ход решения",
        text: "У int правильный тип аргумента — строка. Ошибка связана с её содержимым, поэтому возникает ValueError."
      },
      {
        title: "Как получается результат",
        text: "Заменяем тип в except. Для «abc» обработчик возвращает 0, а для «42» срабатывает возврат из try."
      }
    ],
    code: "def to_number(text):\n    try:\n        return int(text)\n    except ValueError:\n        return 0"
  },
  {
    taskId: "l1_exc_c1",
    title: "Резервное значение при ошибке преобразования",
    intro: "Один вызов int даёт либо целое число, либо понятную ошибку.",
    steps: [
      {
        title: "Ход решения",
        text: "Если текст равен «42», функция сразу возвращает 42. Если текст равен «3.5», int выбрасывает ValueError."
      },
      {
        title: "Как получается результат",
        text: "Обработчик возвращает переданный default. Без аргумента применяется 0, а при вызове safe_int(\"3.5\", -1) получается −1."
      }
    ],
    code: "def safe_int(text, default=0):\n    try:\n        return int(text)\n    except ValueError:\n        return default"
  },
  {
    taskId: "l1_exc_c2",
    title: "Безопасное деление через try и except",
    intro: "Успешное деление должно вернуть число, нулевой делитель — None.",
    steps: [
      {
        title: "Ход решения",
        text: "Обычный оператор / сохраняет дробную часть, поэтому 10 / 4 даёт 2.5."
      },
      {
        title: "Как получается результат",
        text: "При нуле Python выбрасывает ZeroDivisionError. Этот обработчик возвращает None, прочие ошибки он не перехватывает."
      }
    ],
    code: "def safe_divide(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None"
  },
  {
    taskId: "l1_exc_c3",
    title: "Разные ответы для ключа и индекса",
    intro: "Тип ошибки сообщает, на каком уровне не удалось прочитать значение.",
    steps: [
      {
        title: "Ход решения",
        text: "Если ключ отсутствует, data[key] выбрасывает KeyError ещё до обращения к списку."
      },
      {
        title: "Как получается результат",
        text: "Если список найден, но индекс недопустим, возникает IndexError. Два обработчика возвращают разные сообщения."
      }
    ],
    code: "def read_value(data, key, index):\n    try:\n        return data[key][index]\n    except KeyError:\n        return 'нет ключа'\n    except IndexError:\n        return 'нет элемента'"
  },
  {
    taskId: "l1_exc_c4",
    title: "Сумма с пропуском неверных строк",
    intro: "Ошибка одной строки не должна завершать обработку остальных.",
    steps: [
      {
        title: "Ход решения",
        text: "Преобразование и сложение выполняются внутри try текущей итерации. Для «x» сложение не происходит, потому что int завершился ошибкой."
      },
      {
        title: "Как получается результат",
        text: "Обработчик продолжает цикл. Для 1, 2, x, 4 накапливается 7. Пустой список оставляет сумму 0."
      }
    ],
    code: "def sum_valid(items):\n    total = 0\n    for item in items:\n        try:\n            total += int(item)\n        except ValueError:\n            continue\n    return total"
  },
  {
    taskId: "l1_exc_c5",
    title: "Проверка возраста и обработка ошибки в вызывающем коде",
    intro: "Проверку диапазона удобно вынести в отдельную функцию.",
    steps: [
      {
        title: "Ход решения",
        text: "Границы 0 и 150 допустимы. За пределами диапазона validate_age выбрасывает ValueError, внутри него возвращает возраст."
      },
      {
        title: "Как получается результат",
        text: "is_valid_age возвращает False только при ValueError. Если вызов завершился без ошибки, после try возвращается True."
      }
    ],
    code: "def validate_age(age):\n    if age < 0 or age > 150:\n        raise ValueError('Недопустимый возраст')\n    return age\n\ndef is_valid_age(age):\n    try:\n        validate_age(age)\n    except ValueError:\n        return False\n    return True"
  },
  {
    taskId: "l1_exc_f2",
    title: "Узкое исключение перед общим",
    intro: "Порядок except влияет на итог функции.",
    steps: [
      {
        title: "Ход решения",
        text: "KeyError является частным видом Exception, поэтому общий блок выше перехватит его первым."
      },
      {
        title: "Как получается результат",
        text: "После перестановки отсутствующий ключ попадает в свой блок. Например, ошибка индексации числа по-прежнему попадёт в общий обработчик."
      }
    ],
    code: "def describe(data, key):\n    try:\n        return data[key]\n    except KeyError:\n        return 'нет ключа'\n    except Exception:\n        return 'ошибка'"
  },
  {
    taskId: "l1_exc_c6",
    title: "Как работают except, else и finally",
    intro: "Каждый блок записывает своё событие в историю обработки.",
    steps: [
      {
        title: "Ход решения",
        text: "Перед try список уже содержит start. Если int падает, except добавляет error. Если преобразование удалось, else добавляет ok."
      },
      {
        title: "Как получается результат",
        text: "В обоих случаях finally дописывает done последним. Возврат списка выполняется после всей конструкции."
      }
    ],
    code: "def parse_log(text):\n    steps = ['start']\n    try:\n        int(text)\n    except ValueError:\n        steps.append('error')\n    else:\n        steps.append('ok')\n    finally:\n        steps.append('done')\n    return steps"
  },
  {
    taskId: "l1_exc_c7",
    title: "Среднее по значениям, которые удалось прочитать",
    intro: "Разбор строки и подсчёт среднего удобно выполнить отдельно.",
    steps: [
      {
        title: "Ход решения",
        text: "split по запятой выделяет части, strip убирает пробелы по краям. ValueError пропускает отдельную неверную часть и сохраняет остальные числа."
      },
      {
        title: "Как получается результат",
        text: "Для «4, x, 6» список равен [4, 6] и среднее равно 5.0. Если список пуст, деление на его длину приводит к ZeroDivisionError, и функция возвращает None."
      }
    ],
    code: "def average_of_valid(text):\n    numbers = []\n    for part in text.split(','):\n        try:\n            numbers.append(int(part.strip()))\n        except ValueError:\n            continue\n    try:\n        return sum(numbers) / len(numbers)\n    except ZeroDivisionError:\n        return None"
  }
);
