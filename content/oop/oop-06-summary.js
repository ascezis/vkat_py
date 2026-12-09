/**
 * Тема: Итог
 * Модуль: классы, тема 6
 */

window.COURSE_TOPICS = window.COURSE_TOPICS || [];

window.COURSE_TOPICS.push({
  "id": "oop_summary",
  "title": "Итог: классы вместе",
  "minutes": 60,
  "items": [
    {
      "id": "oop_sum_t1",
      "type": "theory",
      "title": "С чего начать программу из классов",
      "blocks": [
        {
          "type": "p",
          "html": "Когда задача описана словами, а готового кода нет, помогают четыре вопроса. Ответь на них до того, как писать первую строку."
        },
        {
          "type": "table",
          "head": [
            "Вопрос",
            "Пример: библиотека"
          ],
          "rows": [
            [
              "Какие сущности есть?",
              "книга и библиотека"
            ],
            [
              "Какие данные у каждой?",
              "у книги название, автор, свободна ли она; у библиотеки список книг"
            ],
            [
              "Что с ними делают?",
              "добавить книгу, найти по автору, выдать"
            ],
            [
              "Кто из них особый случай другого?",
              "электронная книга это тоже книга, только с размером файла"
            ]
          ]
        },
        {
          "type": "p",
          "html": "Дальше действуй по шагам: сначала класс с <code>__init__</code>, потом по одному методу, и после каждого проверь результат запуском."
        },
        {
          "type": "code",
          "code": "class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n        self.available = True\n\nclass Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, book):\n        self.books.append(book)\n\nlibrary = Library()\nlibrary.add(Book(\"Азбука\", \"Иванов\"))\nprint(len(library.books))\nprint(library.books[0].available)",
          "output": "1\nTrue"
        },
        {
          "type": "note",
          "html": "В задачах этой темы последней подсказкой не будет готового решения. Если застрял, вернись к четырём вопросам и к темам, где разбирался нужный приём."
        }
      ]
    },
    {
      "id": "oop_sum_c1",
      "type": "code",
      "tier": "main",
      "title": "Библиотека",
      "explanation": [
        "Задача для самостоятельной сборки. Здесь нужны <code>__init__</code>, методы и объект, хранящий другие объекты."
      ],
      "assignment": "Объяви класс <code>Book</code>: при создании получает <code>title</code> и <code>author</code>, а атрибут <code>available</code> равен <code>True</code>. Объяви класс <code>Library</code>: новая библиотека пуста; метод <code>add(self, book)</code> добавляет книгу; метод <code>find_by_author(self, author)</code> возвращает список названий книг этого автора в порядке добавления; метод <code>borrow(self, title)</code> находит книгу по названию и, если она есть и свободна, делает её недоступной и возвращает <code>True</code>, иначе возвращает <code>False</code>.",
      "starterCode": "# объяви классы Book и Library\n",
      "tests": [
        {
          "call": "Book(\"A\", \"x\").available",
          "returns": true
        },
        {
          "call": "(l := Library(), l.add(Book(\"A\", \"x\")), l.add(Book(\"B\", \"y\")), l.add(Book(\"C\", \"x\")), \",\".join(l.find_by_author(\"x\")))[-1]",
          "returns": "A,C"
        },
        {
          "call": "(l := Library(), l.add(Book(\"A\", \"x\")), l.find_by_author('z'))[-1]",
          "returns": []
        },
        {
          "call": "(l := Library(), l.add(Book(\"A\", \"x\")), l.borrow(\"A\"))[-1]",
          "returns": true
        },
        {
          "call": "(l := Library(), l.add(Book(\"A\", \"x\")), (l.borrow(\"A\"), l.borrow(\"A\"))[-1])[-1]",
          "returns": false
        },
        {
          "call": "(l := Library(), b := Book(\"A\", \"x\"), l.add(b), (l.borrow(\"A\"), b.available)[-1])[-1]",
          "returns": false
        },
        {
          "call": "(l := Library(), l.add(Book(\"A\", \"x\")), l.borrow(\"Q\"))[-1]",
          "returns": false
        },
        {
          "call": "(a := Library(), b := Library(), a.add(Book(\"A\", \"x\")), b.find_by_author(\"x\"))[-1]",
          "returns": [],
          "hidden": true
        }
      ],
      "hints": [
        "Сначала сделай <code>Book</code> и <code>__init__</code> у <code>Library</code>. Остальные методы добавляй по одному: в каждом обход списка книг и проверка условия.",
        {
          "code": "class Book:\n    def __init__(self, title, author):\n        ___\n\nclass Library:\n    def __init__(self):\n        self.books = ___\n\n    def add(self, book):\n        ___\n\n    def find_by_author(self, author):\n        ___\n\n    def borrow(self, title):\n        for book in self.books:\n            if ___ and ___:\n                ___\n                return True\n        return False"
        }
      ]
    },
    {
      "id": "oop_sum_f1",
      "type": "code",
      "tier": "main",
      "title": "Электронная книга",
      "explanation": [
        "Программа с наследованием и хранением объектов. В ней две ошибки в разных местах: одна останавливает программу, другая даёт неверный ответ."
      ],
      "assignment": "Исправь программу, чтобы <code>count_available()</code> считал обе свободные книги и программа вывела 2.",
      "starterCode": "class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n        self.available = True\n\nclass EBook(Book):\n    def __init__(self, title, author, size):\n        self.size = size\n\nclass Library:\n    def __init__(self):\n        self.items = []\n\n    def add(self, item):\n        self.items.append(item)\n\n    def count_available(self):\n        count = 0\n        for item in self.items:\n            if item.available:\n                count += 1\n            return count\n\nlibrary = Library()\nlibrary.add(Book(\"Азбука\", \"Иванов\"))\nlibrary.add(EBook(\"Задачник\", \"Петров\", 5))\nprint(library.count_available())\n",
      "tests": [
        {
          "call": "EBook(\"b\", \"y\", 3).size",
          "returns": 3
        },
        {
          "call": "EBook(\"b\", \"y\", 3).available",
          "returns": true
        },
        {
          "call": "(l := Library(), l.add(Book(\"a\", \"x\")), l.add(EBook(\"b\", \"y\", 3)), l.count_available())[-1]",
          "returns": 2
        },
        {
          "call": "Library().count_available()",
          "returns": 0,
          "hidden": true
        }
      ],
      "testCode": `library = Library()
book = Book("a", "x")
book.available = False
library.add(book)
library.add(EBook("c", "y", 1))
assert library.count_available() == 1, "Считай только свободные книги."`,
      "hints": [
        "Запусти программу и прочитай traceback. Затем проверь, сколько книг обходит цикл подсчёта: найди <code>return</code> и посмотри на его отступ.",
        {
          "code": "Первая ошибка в <code>EBook.__init__</code>: чего не хватает, чтобы атрибуты родителя появились у наследника? Вторая в <code>count_available</code>: на каком уровне стоит <code>return</code>?"
        }
      ],
      "kind": "fix",
      "expectedOutput": "2"
    },
    {
      "id": "oop_sum_c2",
      "type": "code",
      "tier": "main",
      "title": "Фирма",
      "explanation": [
        "Задача на всё сразу: класс-родитель, наследник с <code>super()</code> и объект, хранящий объекты."
      ],
      "assignment": "Объяви класс <code>Employee</code>: при создании получает <code>name</code> и <code>salary</code>; метод <code>pay(self)</code> возвращает зарплату. Объяви наследника <code>Manager</code>: при создании получает <code>name</code>, <code>salary</code> и <code>bonus</code>; его <code>pay(self)</code> возвращает зарплату плюс премию. В обоих методах наследника используй <code>super()</code>. Объяви класс <code>Company</code>: новая фирма без сотрудников; метод <code>hire(self, employee)</code> добавляет сотрудника; метод <code>payroll(self)</code> возвращает сумму выплат всем сотрудникам. Для суммы используй метод <code>pay()</code> каждого сотрудника.",
      "starterCode": "# объяви классы Employee, Manager и Company\n",
      "astRequirements": { "require_calls": ["super"] },
      "tests": [
        {
          "call": "Employee(\"a\", 100).pay()",
          "returns": 100
        },
        {
          "call": "Manager(\"a\", 100, 40).pay()",
          "returns": 140
        },
        {
          "call": "Manager(\"a\", 100, 40).name",
          "returns": "a"
        },
        {
          "call": "isinstance(Manager(\"a\", 1, 1), Employee)",
          "returns": true
        },
        {
          "call": "Company().payroll()",
          "returns": 0
        },
        {
          "call": "(c := Company(), c.hire(Employee(\"a\", 100)), c.hire(Manager(\"b\", 200, 50)), c.payroll())[-1]",
          "returns": 350
        },
        {
          "call": "(a := Company(), b := Company(), a.hire(Employee(\"a\", 100)), b.payroll())[-1]",
          "returns": 0,
          "hidden": true
        }
      ],
      "testCode": `class ParentProbe(Employee):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.parent_initialized = True

    def pay(self):
        return 101

class CheckedChild(Manager, ParentProbe):
    pass

child = CheckedChild("Мира", 80, 5)
assert getattr(child, "parent_initialized", False), "В Manager.__init__ вызови super().__init__."
assert child.pay() == 106, "Используй результат super().pay()."`,
      "hints": [
        "Сначала родитель, потом наследник, и только потом фирма. Фирма не должна знать, кто перед ней сотрудник или менеджер: у обоих есть <code>pay()</code>.",
        {
          "code": "class Employee:\n    def __init__(self, name, salary):\n        ___\n\n    def pay(self):\n        ___\n\nclass Manager(Employee):\n    def __init__(self, name, salary, bonus):\n        super().___\n        self.bonus = bonus\n\n    def pay(self):\n        return ___\n\nclass Company:\n    def __init__(self):\n        ___\n\n    def hire(self, employee):\n        ___\n\n    def payroll(self):\n        ___"
        }
      ]
    }
  ]
});
