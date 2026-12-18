window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};
Object.assign(window.COURSE_SELFTEST, {
  "choose_c1": {
    "reference": "import random\nimport statistics\n\ndef average_roll(n):\n    rolls = []\n    for _ in range(n):\n        rolls.append(random.randint(1, 6))\n    return statistics.mean(rolls)",
    "wrong": [
      {
        "name": "Case 1",
        "code": "def average_roll(n):\n    return 3.5"
      },
      {
        "name": "Case 2",
        "code": "import random\n\ndef average_roll(n):\n    return sum(random.randint(1, 6) for _ in range(n))"
      },
      {
        "name": "Case 3",
        "code": "import random\nimport statistics\n\ndef average_roll(n):\n    return statistics.mean([random.randint(1, 5) for _ in range(n)])"
      }
    ]
  },
  "choose_c2": {
    "reference": "import string\nfrom collections import Counter\n\ndef top_letter(text):\n    letters = []\n    for ch in text.lower():\n        if ch in string.ascii_lowercase:\n            letters.append(ch)\n    return Counter(letters).most_common(1)[0][0]",
    "wrong": [
      {
        "name": "Case 1",
        "code": "from collections import Counter\n\ndef top_letter(text):\n    return Counter(text.lower()).most_common(1)[0][0]"
      },
      {
        "name": "Case 2",
        "code": "def top_letter(text):\n    return text.lower()[0]"
      }
    ]
  },
  "choose_c3": {
    "reference": "import math\n\ndef common_period(a, b):\n    return math.lcm(a, b)",
    "wrong": [
      {
        "name": "Case 1",
        "code": "def common_period(a, b):\n    return a * b"
      }
    ]
  },
  "choose_f1": {
    "reference": "from random import randint\n\ndef roll():\n    return randint(1, 6)\n\nprint(roll())",
    "wrong": [
      {
        "name": "Case 1",
        "code": "def roll():\n    return 4"
      }
    ]
  },
  "choose_s1": {
    "reference": "import random\nimport statistics\nfrom collections import Counter\n\ndef simulate(n):\n    rolls = [random.randint(1, 6) for _ in range(n)]\n    return {\n        \"mean\": statistics.mean(rolls),\n        \"median\": statistics.median(rolls),\n        \"top\": Counter(rolls).most_common(1)[0][0],\n    }",
    "wrong": [
      {
        "name": "Case 1",
        "code": "def simulate(n):\n    return {\"mean\": 3.5, \"median\": 3.5, \"top\": 3}"
      },
      {
        "name": "Case 2",
        "code": "import random\nimport statistics\nfrom collections import Counter\n\ndef simulate(n):\n    return {\n        \"mean\": statistics.mean([random.randint(1, 6) for _ in range(n)]),\n        \"median\": statistics.median([random.randint(1, 6) for _ in range(n)]),\n        \"top\": Counter([random.randint(1, 6) for _ in range(n)]).most_common(1)[0][0],\n    }"
      }
    ]
  }
});
