"""Контракт v2 на Python-бутстрапе из тренажёра."""
import json
from pathlib import Path
import re
import unittest


class Steps(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        html = (Path(__file__).resolve().parents[1] / "index.html").read_text("utf8")
        source = re.search(r'id="vkat-checker-python">(.*?)</script>', html, re.S)
        cls.api = {"__name__": "test_makeup"}
        exec(compile(source.group(1), "<checker>", "exec"), cls.api)

    def evaluate(self, code, steps, repeat=1):
        self.api["_exec_user_code"](code, save_user_ns=True)
        self.assertIsNone(self.api["_checker_mod"]._runtime_err)
        return json.loads(self.api["_run_task_tests"](json.dumps([{"steps": steps}] * repeat), user_code=code))

    def test_isolation(self):
        code = "class Count:\n    seen=0\n    def inc(self):\n        Count.seen += 1"
        steps = [{"create": "Count", "args": [], "as": "a"},
                 {"on": "a", "method": "inc", "args": [], "returns": None},
                 {"on": "a", "field": "seen", "returns": 1}]
        self.assertTrue(self.evaluate(code, steps, 2)["passed"])

    def test_subclass(self):
        step = [{"subclass": "Child", "base": "Parent"}]
        for base in ["class Child: pass", "Child = Parent"]:
            self.assertFalse(self.evaluate("class Parent: pass\n" + base, step)["passed"])

    def test_exception(self):
        step = [{"invoke": "build", "args": [], "raises": "ValueError"}]
        for body in ["return None", "raise TypeError()"]:
            self.assertFalse(self.evaluate("def build(): " + body, step)["passed"])
        self.assertTrue(self.evaluate("def build(): raise ValueError()", step)["passed"])

    def test_type(self):
        step = [{"invoke": "build", "args": [], "instanceOf": "Item", "as": "x"}]
        self.assertFalse(self.evaluate("class Item: pass\ndef build(): return {}", step)["passed"])

    def test_nested_tuple(self):
        step = [{"invoke": "f", "args": [], "returns": [{"$tuple": [1]}]}]
        for val in ("[[1]]", "[(True,)]"):
            self.assertFalse(self.evaluate("def f(): return " + val, step)["passed"])
        self.assertTrue(self.evaluate("def f(): return [(1,)]", step)["passed"])

    def test_ast(self):
        for code, ok in [("import math as m", True), ("from math import sqrt", True),
                         ("# import math", False), ("import random", False)]:
            result = json.loads(self.api["_analyze_ast"](code, '{"require_imports":["math"]}'))
            self.assertEqual(not result["errors"], ok)


if __name__ == "__main__":
    unittest.main()
