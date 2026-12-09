window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};
Object.assign(window.COURSE_SELFTEST, {
  "oop_sum_c1": {
    "reference": "class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n        self.available = True\n\nclass Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, book):\n        self.books.append(book)\n\n    def find_by_author(self, author):\n        titles = []\n        for book in self.books:\n            if book.author == author:\n                titles.append(book.title)\n        return titles\n\n    def borrow(self, title):\n        for book in self.books:\n            if book.title == title and book.available:\n                book.available = False\n                return True\n        return False",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n        self.available = True\n\nclass Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, book):\n        self.books.append(book)\n\n    def find_by_author(self, author):\n        return [b.title for b in self.books if b.author == author]\n\n    def borrow(self, title):\n        for book in self.books:\n            if book.title == title:\n                return True\n        return False"
      },
      {
        "name": "Case 2",
        "code": "class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n        self.available = True\n\nclass Library:\n    books = []\n\n    def add(self, book):\n        self.books.append(book)\n\n    def find_by_author(self, author):\n        return [b.title for b in self.books if b.author == author]\n\n    def borrow(self, title):\n        for book in self.books:\n            if book.title == title and book.available:\n                book.available = False\n                return True\n        return False"
      },
      {
        "name": "Case 3",
        "code": "class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n        self.available = True\n\nclass Library:\n    def __init__(self):\n        self.books = []\n\n    def add(self, book):\n        self.books.append(book)\n\n    def find_by_author(self, author):\n        return [b for b in self.books if b.author == author]\n\n    def borrow(self, title):\n        for book in self.books:\n            if book.title == title and book.available:\n                book.available = False\n                return True\n        return False"
      }
    ]
  },
  "oop_sum_f1": {
    "reference": "class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n        self.available = True\n\nclass EBook(Book):\n    def __init__(self, title, author, size):\n        super().__init__(title, author)\n        self.size = size\n\nclass Library:\n    def __init__(self):\n        self.items = []\n\n    def add(self, item):\n        self.items.append(item)\n\n    def count_available(self):\n        count = 0\n        for item in self.items:\n            if item.available:\n                count += 1\n        return count\n\nlibrary = Library()\nlibrary.add(Book(\"Азбука\", \"Иванов\"))\nlibrary.add(EBook(\"Задачник\", \"Петров\", 5))\nprint(library.count_available())\n",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n        self.available = True\n\nclass EBook:\n    pass\n\nprint(2)"
      }
    ]
  },
  "oop_sum_c2": {
    "reference": "class Employee:\n    def __init__(self, name, salary):\n        self.name = name\n        self.salary = salary\n\n    def pay(self):\n        return self.salary\n\nclass Manager(Employee):\n    def __init__(self, name, salary, bonus):\n        super().__init__(name, salary)\n        self.bonus = bonus\n\n    def pay(self):\n        return super().pay() + self.bonus\n\nclass Company:\n    def __init__(self):\n        self.staff = []\n\n    def hire(self, employee):\n        self.staff.append(employee)\n\n    def payroll(self):\n        total = 0\n        for employee in self.staff:\n            total += employee.pay()\n        return total",
    "wrong": [
      {
        "name": "Case 1",
        "code": "class Employee:\n    def __init__(self, name, salary):\n        self.name = name\n        self.salary = salary\n\n    def pay(self):\n        return self.salary\n\nclass Manager(Employee):\n    def __init__(self, name, salary, bonus):\n        super().__init__(name, salary)\n        self.bonus = bonus\n\n    def pay(self):\n        return super().pay()\n\nclass Company:\n    def __init__(self):\n        self.staff = []\n\n    def hire(self, employee):\n        self.staff.append(employee)\n\n    def payroll(self):\n        return sum(e.pay() for e in self.staff)"
      },
      {
        "name": "Case 2",
        "code": "class Employee:\n    def __init__(self, name, salary):\n        self.name = name\n        self.salary = salary\n\n    def pay(self):\n        return self.salary\n\nclass Manager(Employee):\n    def __init__(self, name, salary, bonus):\n        super().__init__(name, salary)\n        self.bonus = bonus\n\n    def pay(self):\n        return super().pay() + self.bonus\n\nclass Company:\n    def __init__(self):\n        self.staff = []\n\n    def hire(self, employee):\n        self.staff.append(employee)\n\n    def payroll(self):\n        return sum(e.salary for e in self.staff)"
      },
      {
        "name": "Case 3",
        "code": "class Employee:\n    def __init__(self, name, salary):\n        self.name = name\n        self.salary = salary\n\n    def pay(self):\n        return self.salary\n\nclass Manager(Employee):\n    def __init__(self, name, salary, bonus):\n        self.name = name\n        self.salary = salary\n        self.bonus = bonus\n\n    def pay(self):\n        return self.salary + self.bonus\n\nclass Company:\n    def __init__(self):\n        self.staff = []\n\n    def hire(self, employee):\n        self.staff.append(employee)\n\n    def payroll(self):\n        return sum(e.pay() for e in self.staff)"
      }
    ]
  }
});
