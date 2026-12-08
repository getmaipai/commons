# Placement: host brain half (built-in mini model only)
"""Reads the numbers, units and dates out of a spoken sentence after the intent router has chosen the tool. Plain regex and tables,
no model and no network. Every function returns None when it cannot read the sentence, and the caller leaves it to the chat model."""

from __future__ import annotations

import re
from datetime import date, timedelta

_ONES = {
    w: i
    for i, w in enumerate(
        "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split()
    )
}
_TENS = {w: 10 * i for i, w in enumerate("_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()) if w != "_"}
_NUMBER_WORDS = set(_ONES) | set(_TENS) | {"hundred", "thousand"}


def words_to_digits(query: str) -> str:
    """ "fifteen percent of eighty" -> "15 percent of 80"; "twenty five" -> "25"; "two hundred" -> "200"."""
    out: list[str] = []
    run: list[str] = []

    def flush() -> None:
        if not run:
            return
        total = current = 0
        for word in run:
            if word in _ONES:
                current += _ONES[word]
            elif word in _TENS:
                current += _TENS[word]
            elif word == "hundred":
                current = max(current, 1) * 100
            elif word == "thousand":
                total += max(current, 1) * 1000
                current = 0
        out.append(str(total + current))
        run.clear()

    for token in query.split():
        if token in _NUMBER_WORDS:
            run.append(token)
        else:
            flush()
            out.append(token)
    flush()
    return " ".join(out)


_NUM = r"-?\d+(?:\.\d+)?"
_FILLER = re.compile(
    r"^(?:(?:please|hey|ok|okay|so)\s+)*(?:(?:can|could)\s+you\s+(?:tell\s+me\s+)?|tell\s+me\s+|how\s+much\s+is\s+|what\s+is\s+|what's\s+|whats\s+|calculate\s+|work\s+out\s+|do\s+the\s+math\s+)+"
)
_PERCENT = re.compile(rf"({_NUM})\s*(?:percent|%)\s*(?:tip\s+)?(?:of|on)\s+\$?({_NUM})")


def percent_of(query: str) -> float | None:
    found = _PERCENT.search(words_to_digits(query))
    return float(found[1]) * float(found[2]) / 100 if found else None


def math_expression(query: str) -> str | None:
    """A sentence like "what is twelve times eleven" or "subtract 15 from 40" as a plain expression for the safe evaluator."""
    q = words_to_digits(query)
    q = _FILLER.sub("", q).strip()
    q = re.sub(r"\s+(?:please|together|now|today|current|equals)$", "", q)
    n = _NUM
    rules = (
        (rf"^(?:the\s+)?square\s+root\s+of\s+({n})$", r"(\1) ** 0.5"),
        (rf"^({n})\s+squared$", r"(\1) ** 2"),
        (rf"^({n})\s+cubed$", r"(\1) ** 3"),
        (rf"^({n})\s+(?:to\s+the\s+power\s+of|to\s+the)\s+({n})$", r"(\1) ** (\2)"),
        (rf"^(?:half|a\s+half)\s+of\s+({n})$", r"(\1) / 2"),
        (rf"^(?:a\s+)?(?:quarter|fourth)\s+of\s+({n})$", r"(\1) / 4"),
        (rf"^(?:a\s+)?third\s+of\s+({n})$", r"(\1) / 3"),
        (rf"^double\s+({n})$", r"(\1) * 2"),
        (rf"^triple\s+({n})$", r"(\1) * 3"),
        (rf"^(?:add|sum\s+of)\s+({n})\s+(?:and|to)\s+({n})$", r"(\1) + (\2)"),
        (rf"^subtract\s+({n})\s+from\s+({n})$", r"(\2) - (\1)"),
        (rf"^multiply\s+({n})\s+(?:by|and)\s+({n})$", r"(\1) * (\2)"),
        (rf"^divide\s+({n})\s+by\s+({n})$", r"(\1) / (\2)"),
    )
    for pattern, template in rules:
        found = re.match(pattern, q)
        if found:
            return found.expand(template)
    if re.fullmatch(r"[\d\s.+\-*/%^()x]+|(?:[\d\s.()+\-*/%^x]|plus|minus|times|multiplied by|divided by)+", q) and re.search(r"\d", q):
        return q
    return None


# ---- unit conversion --------------------------------------------------------------------------------------------------
# name -> (dimension, size in the dimension's base unit). Temperatures are handled apart.
_UNIT_TABLE: dict[str, tuple[str, float]] = {}


def _add(dim: str, size: float, *names: str) -> None:
    for name in names:
        _UNIT_TABLE[name] = (dim, size)


_add("length", 1.0, "meter", "meters", "m")
_add("length", 1000.0, "kilometer", "kilometers", "km")
_add("length", 0.01, "centimeter", "centimeters", "cm")
_add("length", 0.001, "millimeter", "millimeters", "mm")
_add("length", 1609.344, "mile", "miles")
_add("length", 0.3048, "foot", "feet", "ft")
_add("length", 0.0254, "inch", "inches")
_add("length", 0.9144, "yard", "yards")
_add("mass", 1.0, "kilogram", "kilograms", "kg", "kilo", "kilos")
_add("mass", 0.001, "gram", "grams", "g")
_add("mass", 0.45359237, "pound", "pounds", "lb", "lbs")
_add("mass", 0.028349523125, "ounce", "ounces", "oz")
_add("mass", 907.18474, "ton", "tons")
_add("volume", 1.0, "liter", "liters", "l")
_add("volume", 0.001, "milliliter", "milliliters", "ml")
_add("volume", 3.785411784, "gallon", "gallons")
_add("volume", 0.946352946, "quart", "quarts")
_add("volume", 0.473176473, "pint", "pints")
_add("volume", 0.2365882365, "cup", "cups")
_add("volume", 0.01478676478125, "tablespoon", "tablespoons")
_add("volume", 0.00492892159375, "teaspoon", "teaspoons")
_add("time", 1.0, "second", "seconds")
_add("time", 60.0, "minute", "minutes")
_add("time", 3600.0, "hour", "hours")
_add("time", 86400.0, "day", "days")
_add("time", 604800.0, "week", "weeks")
_TEMPS = {"celsius": "c", "centigrade": "c", "fahrenheit": "f", "kelvin": "k"}
_VOLUME_OUNCE = ("ounce", "ounces", "oz")  # an ounce beside a cup or a gallon is a fluid ounce, beside a pound or a gram a weight
_FLUID_OUNCE = 0.0295735295625


def _amount(text: str | None) -> float | None:
    if text is None or text in ("a", "an", "one", "1"):
        return 1.0
    try:
        return float(text)
    except ValueError:
        return None


def _resolve(source: str, target: str) -> tuple[str, float, str, float] | None:
    if source not in _UNIT_TABLE or target not in _UNIT_TABLE:
        return None
    sdim, ssize = _UNIT_TABLE[source]
    tdim, tsize = _UNIT_TABLE[target]
    if source in _VOLUME_OUNCE and tdim == "volume":
        sdim, ssize = "volume", _FLUID_OUNCE
    if target in _VOLUME_OUNCE and sdim == "volume":
        tdim, tsize = "volume", _FLUID_OUNCE
    return (sdim, ssize, tdim, tsize) if sdim == tdim else None


def _temperature(value: float, source: str, target: str) -> float:
    celsius = {"c": value, "f": (value - 32) * 5 / 9, "k": value - 273.15}[source]
    return {"c": celsius, "f": celsius * 9 / 5 + 32, "k": celsius + 273.15}[target]


def convert_units(query: str) -> tuple[float, str] | None:
    """(value, the target unit as the person said it) for sentences like "how many kilometers in five miles", "convert 10 pounds
    to kilograms", "30 celsius in fahrenheit", "how many days in a week". None when the units are unknown or do not match."""
    q = words_to_digits(re.sub(r"\bdegrees?\b", " ", query))
    q = re.sub(r"\s+", " ", q)
    num = r"(-?\d+(?:\.\d+)?|a|an|one)"
    found = re.search(rf"how many (\w+) (?:are |is )?(?:there )?in (?:{num} )?(\w+)", q)
    if found:
        target, amount, source = found[1], found[2], found[3]
    else:
        found = re.search(rf"how many (\w+) (?:is|are) {num} (\w+)", q)
        if found:
            target, amount, source = found[1], found[2], found[3]
        else:
            found = re.search(rf"{num} (\w+) (?:in|to|into) (\w+)", q)
            if not found:
                return None
            amount, source, target = found[1], found[2], found[3]
    value = _amount(amount)
    if value is None:
        return None
    if source in _TEMPS and target in _TEMPS:
        return _temperature(value, _TEMPS[source], _TEMPS[target]), target
    resolved = _resolve(source, target)
    if resolved is None:
        return None
    _, ssize, _, tsize = resolved
    return value * ssize / tsize, target


# ---- countdown dates -------------------------------------------------------------------------------------------------
_MONTHS = {m: i for i, m in enumerate("january february march april may june july august september october november december".split(), 1)}
_ORDINALS = {
    w: i
    for i, w in enumerate(
        "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth twentieth".split(),
        1,
    )
}
_ORDINALS.update(
    {
        "thirtieth": 30,
        "thirty first": 31,
        "twenty first": 21,
        "twenty second": 22,
        "twenty third": 23,
        "twenty fourth": 24,
        "twenty fifth": 25,
        "twenty sixth": 26,
        "twenty seventh": 27,
        "twenty eighth": 28,
        "twenty ninth": 29,
    }
)
_FIXED = (  # phrase, month, day
    (r"christmas|the holidays|holiday season", 12, 25),
    (r"new years eve", 12, 31),
    (r"new years?", 1, 1),
    (r"halloween", 10, 31),
    (r"valentine", 2, 14),
    (r"fourth of july|independence day|july fourth", 7, 4),
    (r"summer", 6, 21),
    (r"spring", 3, 20),
    (r"winter", 12, 21),
    (r"fall|autumn", 9, 22),
)


def _next_on_or_after(today: date, month: int, day: int) -> date | None:
    for year in (today.year, today.year + 1):
        try:
            candidate = date(year, month, day)
        except ValueError:
            return None
        if candidate >= today:
            return candidate
    return None


def _easter(year: int) -> date:
    a, b, c = year % 19, year // 100, year % 100
    d, e = b // 4, b % 4
    f = (b + 8) // 25
    g = (b - f + 1) // 3
    h = (19 * a + b - d - g + 15) % 30
    i, k = c // 4, c % 4
    el = (32 + 2 * e + 2 * i - h - k) % 7
    m = (a + 11 * h + 22 * el) // 451
    month, day = divmod(h + el - 7 * m + 114, 31)
    return date(year, month, day + 1)


def _thanksgiving(year: int) -> date:
    first = date(year, 11, 1)
    return first + timedelta(days=(3 - first.weekday()) % 7 + 21)


def target_date(query: str, today: date) -> date | None:
    """The date a countdown sentence points at, or None (a birthday or a wedding is not something this can know)."""
    q = words_to_digits(re.sub(r"\s+", " ", query))
    iso = re.search(r"\b(\d{4})-(\d{2})-(\d{2})\b", q)
    if iso:
        try:
            return date(int(iso[1]), int(iso[2]), int(iso[3]))
        except ValueError:
            return None
    if re.search(r"\bend of (?:the )?year\b|\bleft in the year\b|\bin the year\b", q):
        return date(today.year, 12, 31)
    if re.search(r"\bend of (?:the )?month\b|\bleft in the month\b|\bin the month\b", q):
        nxt = date(today.year + (today.month == 12), today.month % 12 + 1, 1)
        return nxt - timedelta(days=1)
    if re.search(r"\b(?:the )?weekend\b", q):
        return today + timedelta(days=(5 - today.weekday()) % 7)
    if "easter" in q:
        this = _easter(today.year)
        return this if this >= today else _easter(today.year + 1)
    if "thanksgiving" in q:
        this = _thanksgiving(today.year)
        return this if this >= today else _thanksgiving(today.year + 1)
    named = re.search(r"\b(" + "|".join(_MONTHS) + r")\s+(\d{1,2})(?:st|nd|rd|th)?\b", q)
    if named:
        return _next_on_or_after(today, _MONTHS[named[1]], int(named[2]))
    ordinal = re.search(
        r"\b(" + "|".join(_MONTHS) + r")\s+(" + "|".join(sorted(_ORDINALS, key=len, reverse=True)) + r")\b", re.sub(r"\s+", " ", query)
    )
    if ordinal:
        return _next_on_or_after(today, _MONTHS[ordinal[1]], _ORDINALS[ordinal[2]])
    for phrase, month, day in _FIXED:
        if re.search(rf"\b(?:{phrase})\b", q):
            return _next_on_or_after(today, month, day)
    return None
