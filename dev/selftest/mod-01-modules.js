window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};
Object.assign(window.COURSE_SELFTEST, {
  "modules_c1": {
    "reference": "import math\n\ndef circle_area(r):\n    return math.pi * r ** 2",
    "wrong": [
      {
        "name": "Case 1",
        "code": "def circle_area(r):\n    return 3.14 * r ** 2"
      }
    ]
  },
  "modules_c2": {
    "reference": "from math import gcd\n\ndef simplify(a, b):\n    d = gcd(a, b)\n    return f\"{a // d}/{b // d}\"",
    "wrong": [
      {
        "name": "Case 1",
        "code": "def simplify(a, b):\n    return f\"{a}/{b}\""
      },
      {
        "name": "Case 2",
        "code": "from math import gcd\n\ndef simplify(a, b):\n    d = gcd(a, b)\n    return f\"{a / d}/{b / d}\""
      }
    ]
  },
  "modules_f1": {
    "reference": "import math\n\ndef hyp(a, b):\n    return math.sqrt(a * a + b * b)\n\nprint(hyp(3, 4))",
    "wrong": [
      {
        "name": "Case 1",
        "code": "def hyp(a, b):\n    return 5.0"
      }
    ]
  },
  "modules_s1": {
    "reference": "import random\n\ndef pick(items):\n    return random.choice(items)",
    "wrong": [
      {
        "name": "Case 1",
        "code": "def pick(items):\n    return items[0]"
      },
      {
        "name": "Case 2",
        "code": "import random\n\ndef pick(items):\n    return items.pop()"
      }
    ]
  }
});
