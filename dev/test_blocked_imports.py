"""Проверка политики импортов через Python-бутстрап тренажёра."""

import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
BLOCKED = (
    "inspect", "pyodide_js", "micropip", "linecache", "pyodide", "_pyodide",
    "importlib", "importlib.util", "importlib.machinery",
)


class StudentImportsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        block = re.search(r'<script type="text/x-python" id="vkat-checker-python">(.*?)</script>', html, re.S)
        if block is None:
            raise RuntimeError("Python-бутстрап чекера не найден")
        cls.checker = {"__name__": "_vkat_student_imports_test"}
        exec(compile(block.group(1), "<checker-bootstrap>", "exec"), cls.checker)

    def execute(self, code):
        self.checker["_exec_user_code"](code)
        module = self.checker["_checker_mod"]
        return module._captured_output, module._runtime_err

    def test_denied_imports_report_the_policy(self):
        for module in BLOCKED:
            with self.subTest(module=module):
                output, error = self.execute(f"import {module}\nprint('выполнено')")
                self.assertEqual(output, "")
                self.assertIn(f"ImportError: Импорт '{module}' недоступен в учебном окружении.", error or "")

    def test_from_import_uses_the_same_policy(self):
        output, error = self.execute("from linecache import getline")
        self.assertEqual(output, "")
        self.assertIn("ImportError: Импорт 'linecache' недоступен в учебном окружении.", error or "")

    def test_math_and_random_remain_available(self):
        output, error = self.execute(
            "from math import sqrt\nimport random as rnd\n"
            "print(sqrt(81))\nprint(rnd.randint(4, 4))"
        )
        self.assertIsNone(error)
        self.assertEqual(output, "9.0\n4\n")


if __name__ == "__main__":
    unittest.main()
