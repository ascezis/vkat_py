"""Проверяет raises на боевом Python-бутстрапе и заданиях «Фабрики»."""

import json
from pathlib import Path
import re
import subprocess
import unittest


ROOT = Path(__file__).resolve().parents[1]
FACTORY_IDS = ("oop_factory_code_01", "oop_factory_star_01")


def load_json(*args):
    return json.loads(subprocess.check_output(["node", *args], cwd=ROOT, encoding="utf-8"))


class RaisesTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        html = (ROOT / "index.html").read_text(encoding="utf-8")
        source = re.search(r'<script type="text/x-python" id="vkat-checker-python">(.*?)</script>', html, re.S)
        if source is None:
            raise RuntimeError("Python-бутстрап чекера не найден")
        cls.checker = {"__name__": "_vkat_raises_test"}
        exec(compile(source.group(1), "<checker-bootstrap>", "exec"), cls.checker)
        cls.tasks = {
            task["id"]: task for task in load_json("dev/dump_tasks.js") if task["id"] in FACTORY_IDS
        }
        cls.fixtures = load_json(
            "-e",
            "global.window = global; require('./dev/selftest/guided-factory.js'); "
            "process.stdout.write(JSON.stringify(window.COURSE_SELFTEST));",
        )

    def evaluate(self, code, tests):
        self.checker["_exec_user_code"](code, save_user_ns=True)
        self.assertIsNone(self.checker["_checker_mod"]._runtime_err)
        return json.loads(self.checker["_run_task_tests"](json.dumps(tests), user_code=code))

    def assert_mismatch(self, result, expected, actual, raised):
        self.assertFalse(result["passed"])
        self.assertEqual(result["type"], "raises_mismatch")
        self.assertEqual(result["expected"], expected)
        self.assertEqual(result["actual"], actual)
        self.assertIs(result["raised"], raised)

    def test_call_error_before_student_frame_keeps_reason(self):
        result = self.evaluate("class Hero: pass", [{"call": "Hero().name", "returns": "Ada"}])
        self.assertEqual(result["type"], "error")
        self.assertIn("AttributeError", result["error"])
        self.assertIn("name", result["error"])
        self.assertNotIn("Traceback", result["error"])

    def test_exact_exception_allows_following_test(self):
        code = "def f(x):\n    if x < 0:\n        raise ValueError('x')\n    return x + 1"
        result = self.evaluate(code, [
            {"call": "f(-1)", "raises": "ValueError"},
            {"call": "f(1)", "returns": 2},
        ])
        self.assertEqual(result, {"passed": True})

    def test_return_is_not_an_exception(self):
        result = self.evaluate("def f():\n    return 'ValueError'", [{"call": "f()", "raises": "ValueError"}])
        self.assert_mismatch(result, "ValueError", "'ValueError'", False)

    def test_wrong_exception(self):
        result = self.evaluate("def f():\n    raise TypeError('x')", [{"call": "f()", "raises": "ValueError"}])
        self.assert_mismatch(result, "ValueError", "TypeError", True)

    def test_subclass_does_not_match_exact_name(self):
        code = "class CustomValueError(ValueError):\n    pass\n\ndef f():\n    raise CustomValueError('x')"
        self.assert_mismatch(
            self.evaluate(code, [{"call": "f()", "raises": "ValueError"}]),
            "ValueError", "CustomValueError", True,
        )

    def test_missing_function_is_not_a_name_error_from_call(self):
        result = self.evaluate("pass", [{"call": "f()", "raises": "NameError"}])
        self.assertFalse(result["passed"])
        self.assertEqual(result["type"], "not_found")
        self.assertEqual(result["func"], "f")

    def test_name_error_inside_existing_function(self):
        result = self.evaluate("def f():\n    return unknown", [{"call": "f()", "raises": "NameError"}])
        self.assertEqual(result, {"passed": True})

    def test_system_exit_stays_in_test(self):
        result = self.evaluate("def f():\n    raise SystemExit(2)", [{"call": "f()", "raises": "SystemExit"}])
        self.assertEqual(result, {"passed": True})

    def test_hidden_flag_survives_failure(self):
        result = self.evaluate("def f():\n    return 17", [{"call": "f()", "raises": "ValueError", "hidden": True}])
        self.assert_mismatch(result, "ValueError", "17", False)
        self.assertIs(result["hidden"], True)

    def test_invalid_raise_specification_does_not_pass(self):
        for case in (
            {"raises": "ValueError"},
            {"call": "f()", "raises": None},
            {"call": "f()", "raises": "ValueError()"},
            {"call": "f()", "raises": "ValueError", "returns": None},
            {"call": "f()", "raises": "ValueError", "stdout": ""},
        ):
            with self.subTest(case=case):
                result = self.evaluate("def f():\n    raise ValueError()", [case])
                self.assertFalse(result["passed"])
                self.assertEqual(result["type"], "error")

    def test_factory_references_pass_real_tests(self):
        for task_id in FACTORY_IDS:
            with self.subTest(task=task_id):
                tests = self.tasks[task_id]["tests"]
                self.assertTrue(any(test.get("raises") == "ValueError" for test in tests))
                result = self.evaluate(self.fixtures[task_id]["reference"], tests)
                self.assertEqual(result, {"passed": True})

    def test_factory_errors_cannot_be_ignored_or_replaced(self):
        for task_id, label, call in (
            ("oop_factory_code_01", "доставка", "make_delivery('drone')"),
            ("oop_factory_star_01", "скидка", "make_discount('promo')"),
        ):
            reference = self.fixtures[task_id]["reference"]
            original = f'raise ValueError("неизвестная {label}: " + kind)'
            self.assertEqual(reference.count(original), 1)
            for replacement, actual, raised in (
                ("return None", "None", False),
                ('raise TypeError("неверный тип")', "TypeError", True),
            ):
                with self.subTest(task=task_id, replacement=replacement):
                    code = reference.replace(original, replacement)
                    result = self.evaluate(code, self.tasks[task_id]["tests"])
                    self.assert_mismatch(result, "ValueError", actual, raised)
                    self.assertEqual(result["call"], call)


if __name__ == "__main__":
    unittest.main()
