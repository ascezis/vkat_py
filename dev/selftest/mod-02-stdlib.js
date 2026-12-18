window.COURSE_SELFTEST = window.COURSE_SELFTEST || {};
Object.assign(window.COURSE_SELFTEST, {
  "stdlib_c1": {
    "reference": "import random\n\ndef roll_dice(n):\n    result = []\n    for _ in range(n):\n        result.append(random.randint(1, 6))\n    return result",
    "wrong": [
      {
        "name": "Case 1",
        "code": "import random\n\ndef roll_dice(n):\n    return [random.randint(1, 5) for _ in range(n)]"
      },
      {
        "name": "Case 2",
        "code": "import random\n\ndef roll_dice(n):\n    return [random.randrange(1, 6) for _ in range(n)]"
      },
      {
        "name": "Case 3",
        "code": "import random\n\ndef roll_dice(n):\n    return [random.randint(0, 6) for _ in range(n)]"
      }
    ]
  },
  "stdlib_c2": {
    "reference": "import random\n\ndef shuffled(items):\n    copy = list(items)\n    random.shuffle(copy)\n    return copy",
    "wrong": [
      {
        "name": "Case 1",
        "code": "import random\n\ndef shuffled(items):\n    random.shuffle(items)\n    return items"
      },
      {
        "name": "Case 2",
        "code": "def shuffled(items):\n    return sorted(items)"
      },
      {
        "name": "Case 3",
        "code": "import random\n\ndef shuffled(items):\n    return random.sample(items, 1)"
      }
    ]
  },
  "stdlib_f1": {
    "reference": "import random\n\ndef mix(items):\n    random.shuffle(items)\n    return items\n\nprint(sorted(mix([1, 2, 3])))",
    "wrong": [
      {
        "name": "Case 1",
        "code": "def mix(items):\n    return [1, 2, 3]"
      },
      {
        "name": "Возвращает список без перемешивания",
        "code": "def mix(items):\n    return items"
      }
    ]
  },
  "stdlib_s1": {
    "reference": "import random\nimport string\n\ndef password(n):\n    alphabet = string.ascii_letters + string.digits\n    result = \"\"\n    for _ in range(n):\n        result += random.choice(alphabet)\n    return result",
    "wrong": [
      {
        "name": "Case 1",
        "code": "def password(n):\n    return \"a\" * n"
      },
      {
        "name": "Case 2",
        "code": "import random\nimport string\n\ndef password(n):\n    return \"\".join(random.choice(string.ascii_lowercase) for _ in range(n))"
      }
    ]
  },
  "stdlib_c3": {
    "reference": "from collections import Counter\n\ndef top_word(text):\n    words = text.lower().split()\n    counts = Counter(words)\n    return counts.most_common(1)[0][0]",
    "wrong": [
      {
        "name": "Case 1",
        "code": "def top_word(text):\n    return text.split()[0]"
      },
      {
        "name": "Case 2",
        "code": "from collections import Counter\n\ndef top_word(text):\n    counts = Counter(text.split())\n    return counts.most_common(1)[0][0]"
      },
      {
        "name": "Case 3",
        "code": "from collections import Counter\n\ndef top_word(text):\n    counts = Counter(text.lower().split())\n    return counts.most_common(1)[0][1]"
      }
    ]
  }
});
