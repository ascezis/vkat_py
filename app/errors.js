/**
 * вкат.py — Дружелюбные пояснения к ошибкам Python
 * Сопоставляет технический traceback или SyntaxError с понятными объяснениями для ученика.
 */

(function (root) {
  'use strict';

  const RULES = [
    {
      test: (msg) => /IndentationError/i.test(msg) || /expected an indented block/i.test(msg) || /unexpected indent/i.test(msg) || /unindent does not match/i.test(msg),
      explain: () => 'Строки внутри функции, цикла или условия сдвигаются на 4 пробела вправо. Остальной код пишется без отступа.'
    },
    {
      test: (msg) => /expected ':'/i.test(msg),
      explain: () => 'В конце строки с def, if, elif, else, for, while нужно двоеточие.'
    },
    {
      test: (msg) => /was never closed/i.test(msg) || /unmatched/i.test(msg) || /unterminated string literal/i.test(msg) || /EOL while scanning string literal/i.test(msg),
      explain: () => 'Не хватает или лишняя скобка или кавычка. Проверь, что каждая открывающая скобка и кавычка закрыта.'
    },
    {
      test: (msg) => /UnboundLocalError:/i.test(msg),
      explain: () => 'Функция читает локальную переменную до того, как ей присвоено значение. Проверь порядок строк и ветки if: присваивание внутри функции может скрыть одноимённую переменную снаружи.'
    },
    {
      test: (msg) => /name '([^']+)' is not defined/i.test(msg),
      explain: (msg) => {
        const match = msg.match(/name '([^']+)' is not defined/i);
        const name = match ? match[1] : 'переменной';
        return `Python не знает имя \`${name}\`. Проверь написание (регистр важен), создана ли переменная или функция до использования, и не создана ли она внутри функции: снаружи она не видна.`;
      }
    },
    {
      test: (msg) => /TypeError/i.test(msg) && /missing \d+ required positional argument/i.test(msg),
      explain: () => 'Функции передано меньше аргументов, чем параметров в def. Сравни вызов со строкой def.'
    },
    {
      test: (msg) => /TypeError/i.test(msg) && /positional argument.*given/i.test(msg),
      explain: () => 'Функции передано больше аргументов, чем параметров в def.'
    },
    {
      test: (msg) => /TypeError: .*(?:got an unexpected keyword argument|is an invalid keyword argument)/i.test(msg),
      explain: () => 'У функции нет такого именованного параметра. Сверь имена перед знаком = в вызове с параметрами в def.'
    },
    {
      test: (msg) => /TypeError: .*object is not callable/i.test(msg),
      explain: () => 'Круглые скобки вызывают функцию, но перед ними оказалось значение, которое нельзя вызвать. Проверь, не присвоил ли ты число, строку или список переменной с именем функции.'
    },
    {
      test: (msg) => /TypeError: .*object is not subscriptable/i.test(msg),
      explain: () => 'Квадратные скобки обращаются к элементу по индексу или ключу. Проверь тип значения перед скобками: например, у целого числа нет элементов.'
    },
    {
      test: (msg) => /TypeError: ['"](?:str|tuple)['"] object does not support item assignment/i.test(msg),
      explain: () => 'Элементы строки или кортежа нельзя заменить по индексу. Собери новую строку или новый кортеж с нужным значением.'
    },
    {
      test: (msg) => /TypeError/i.test(msg) && /unsupported operand type.*NoneType/i.test(msg),
      explain: () => 'Один из операндов равен None. Скорее всего, функция печатает результат через print, а нужно вернуть его через return.'
    },
    {
      test: (msg) => /TypeError/i.test(msg) && (/can only concatenate str/i.test(msg) || /unsupported operand type\(s\) for \+: 'int' and 'str'/i.test(msg) || /unsupported operand type\(s\) for \+: 'str' and 'int'/i.test(msg)),
      explain: () => 'Строку и число нельзя сложить через +. Преврати число в строку через str(x) или перечисли значения через запятую в print.'
    },
    {
      test: (msg) => /TypeError: (?:can only concatenate list \(not ['"]int['"]\) to list|unsupported operand type\(s\) for \+: (?:'list' and 'int'|'int' and 'list'))/i.test(msg),
      explain: () => 'Через + список соединяется с другим списком. Чтобы добавить одно число в конец, используй append().'
    },
    {
      test: (msg) => /RecursionError:/i.test(msg),
      explain: () => 'Слишком много вложенных вызовов функции. Если функция вызывает себя, проверь условие остановки и меняется ли аргумент так, чтобы до этого условия дойти.'
    },
    {
      test: (msg) => /ModuleNotFoundError:/i.test(msg),
      explain: () => 'Python не нашёл модуль. Проверь имя в import и доступен ли этот модуль в текущей среде.'
    },
    {
      test: (msg) => /ZeroDivisionError/i.test(msg),
      explain: () => 'Деление на ноль. Добавь проверку делителя перед делением.'
    },
    {
      test: (msg) => /IndexError: list assignment index out of range/i.test(msg),
      explain: () => 'Присваивание по индексу заменяет существующий элемент списка. Чтобы добавить новый элемент в конец, используй append().'
    },
    {
      test: (msg) => /IndexError: (list|string|tuple) index out of range/i.test(msg),
      explain: () => 'Такого индекса нет в списке или строке. Индексы начинаются с 0, последний элемент: len(a) - 1 или a[-1].'
    },
    {
      test: (msg) => /KeyError/i.test(msg),
      explain: () => 'Такого ключа нет в словаре. Проверь написание ключа или используй метод get().'
    },
    {
      test: (msg) => /ValueError: invalid literal for int\(\)/i.test(msg),
      explain: () => 'Строку нельзя превратить в число: в ней есть не только цифры.'
    },
    {
      test: (msg) => /AttributeError:.*has no attribute/i.test(msg),
      explain: () => 'У значения такого типа нет этого метода или атрибута. Проверь имя метода и тип значения.'
    },
    {
      test: (msg) => /EOFError/i.test(msg),
      explain: () => 'Команда input() попыталась прочитать строку, но строки ввода закончились. Добавь нужные данные в панель «Ввод» (каждый ввод — с новой строки) или проверь, нет ли лишнего вызова input().'
    }
  ];

  function explain(errorText) {
    if (!errorText || typeof errorText !== 'string') return null;
    for (const rule of RULES) {
      if (rule.test(errorText)) {
        return rule.explain(errorText);
      }
    }
    return null;
  }

  root.FriendlyErrors = {
    explain
  };

  if (root.Vkat) root.Vkat.define('errors', root.FriendlyErrors);
})(typeof window !== 'undefined' ? window : self);
