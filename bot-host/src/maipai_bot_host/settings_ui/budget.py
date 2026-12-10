"""The word budget of the settings page: a page that grows too many rows, too many words, a long label or a row that shows no value is reported.

``check_budget(table, js, english=None)`` returns one plain sentence per problem (an empty list is a pass). A bot's ``scripts/dashboard-words-check.py``
is a one-line caller: print the problems and exit 1 when there are any.

``table`` is the ``SettingsTable``; ``js`` is the assembled page script (``settings_ui.assemble(table)[1]``), where the ``SET`` registry rows and the ``DETAIL`` pages are
written; ``english`` is the English catalog (``i18n.CATALOG["en"]``) that turns ``T('key')`` into the words a person reads (a key that is not in it is its own text).

Limits (the owner's rules for the front pages and the detail pages):

* a front page: at most 7 rows (a page made of titled groups, ``"grouped": True``: at most 3 groups of at most 7 rows, every row in a group); one help sentence of at most 12 words;
  a row label of 1 to 3 words; at most 60 words on the page; each row shows its current value (or opens a page, or holds a control) and a row that reads live state has a plain fallback.
* a detail page: a label of 1 to 4 words, a help line of at most 14 words.
* no jargon (``BANNED``) anywhere.
"""

from __future__ import annotations

import re
from collections.abc import Iterable, Mapping
from typing import Any

from maipai_bot_host.settings_ui.table import SettingsTable

MAX_ROWS = 7
MAX_GROUPS = 3
MAX_HELP_WORDS = 12
MAX_FRONT_WORDS = 60
FRONT_LABEL_WORDS = (1, 3)
DETAIL_LABEL_WORDS = (1, 4)
MAX_DETAIL_HELP_WORDS = 14
BANNED = ("psk", "token", "namespace", "firmware", "codec", "jitter", "passphrase", "endpoint", "json")

_VALUE_CALLS = ("vrow(", "swRow(", "slRow(", "sgRow(", "lockedRow(", "gate(")


def _words(text: str) -> int:
    return len(str(text).split())


def _code(text: str, start: int = 0):
    """Yield (index, character) of the code in ``text`` from ``start``: JavaScript strings, comments and simple regex literals are skipped."""
    i, n, prev = start, len(text), ""
    while i < n:
        ch = text[i]
        nxt = text[i + 1 : i + 2]
        if ch == "/" and nxt == "/":
            while i < n and text[i] != "\n":
                i += 1
            continue
        if ch == "/" and nxt == "*":
            end = text.find("*/", i + 2)
            i = n if end < 0 else end + 2
            continue
        if ch in "'\"`":
            quote = ch
            i += 1
            while i < n and text[i] != quote:
                i += 2 if text[i] == "\\" else 1
            i += 1
            prev = "a"
            continue
        if ch == "/" and (prev == "" or prev in "(=,:!&|?{};[") and nxt not in ("", " "):
            i += 1  # a regex literal: skip to its closing slash, keeping to character classes
            in_class = False
            while i < n and (in_class or text[i] != "/"):
                if text[i] == "\\":
                    i += 1
                elif text[i] == "[":
                    in_class = True
                elif text[i] == "]":
                    in_class = False
                i += 1
            i += 1
            prev = "a"
            continue
        yield i, ch
        if not ch.isspace():
            prev = ch
        i += 1


def _balanced(text: str, start: int, open_ch: str, close_ch: str) -> int:
    """The index just after the bracket that closes the one at ``start``. -1 when it never closes."""
    depth = 0
    for i, ch in _code(text, start):
        if ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return i + 1
    return -1


def _args(call: str) -> list[str]:
    """The top-level arguments of ``(a, b, c)`` (``call`` starts at the open parenthesis)."""
    end = _balanced(call, 0, "(", ")")
    inner = call[1 : end - 1] if end > 0 else call[1:]
    out: list[str] = []
    depth, last = 0, 0
    for i, ch in _code(inner):
        if ch in "([{":
            depth += 1
        elif ch in ")]}":
            depth -= 1
        elif ch == "," and depth == 0:
            out.append(inner[last:i].strip())
            last = i + 1
    if inner[last:].strip():
        out.append(inner[last:].strip())
    return out


def set_entry(js: str, row_id: str) -> str | None:
    """The source text of the ``SET`` registry entry ``{id:'row_id', ...}``, or None when the page script has none."""
    m = re.search(r"\{\s*id\s*:\s*['\"]" + re.escape(row_id) + r"['\"]", js)
    if not m:
        return None
    end = _balanced(js, m.start(), "{", "}")
    return js[m.start() : end] if end > 0 else js[m.start() :]


def _entry_end(text: str, start: int) -> int:
    """The end of the entry that begins at ``start``: its next top-level comma or semicolon, or the end of the object."""
    depth = 0
    for i, ch in _code(text, start):
        if ch in "([{":
            depth += 1
        elif ch in ")]}":
            if depth == 0:
                return i
            depth -= 1
        elif ch in ",;" and depth == 0:
            return i
    return len(text)


def page_body(js: str, page: str) -> str:
    """The source of the ``PAGE2`` entry that draws ``page`` itself (a page the bot draws, not from rows), or an empty string."""
    m = re.search(r"\bPAGE2\s*=\s*\{", js)
    if m:
        end = _balanced(js, m.end() - 1, "{", "}")
        block = js[m.end() : end - 1 if end > 0 else len(js)]
        for entry in re.finditer(r"(?:^|[\s,])(?:async\s+)?" + re.escape(page) + r"\s*(?::|\()", block):
            start = (
                entry.end() - 1 if block[entry.end() - 1] == "(" else entry.end()
            )  # a method keeps its parameter list, so the entry ends after its body
            return block[start : _entry_end(block, start)]
    assign = re.search(r"\bPAGE2\." + re.escape(page) + r"\s*=", js)
    if assign:
        return js[assign.end() : _entry_end(js, assign.end())]
    return ""


def _value_problem(row_id: str, entry: str | None) -> str | None:
    if entry is None:
        return f"'{row_id}' has no row in the page script. Add SET.push({{id:'{row_id}', ...}}) in a page module."
    at = entry.find("vrow(")
    if at >= 0:
        args = _args(entry[at + len("vrow") :])
        value = args[2] if len(args) > 2 else ""
        if value.strip() in ("''", '""', ""):
            return None  # a row that only opens a page has no value to show
        reads_state = bool(re.search(r"\bc\.", value))
        has_inline = "||" in value or "??" in value or bool(re.search(r"\?[^:]*:\s*(''|\"\"|T\()", value))
        if len(args) < 5 and reads_state and not has_inline:
            return f"'{row_id}' has no plain fallback: give vrow() a fifth argument for when the value is not known."
        return None
    if any(call in entry for call in _VALUE_CALLS[1:]):
        return None
    for rowel in re.finditer(r"rowEl\(", entry):
        end = _balanced(entry, rowel.end() - 1, "(", ")")
        body = entry[rowel.start() : end if end > 0 else len(entry)]
        if re.search(r"\b(?:value|control|go)\s*:", body):
            return None
    return f"'{row_id}' shows no value: use vrow() with a value and a fallback, a switch or a slider, or give the row a control."


def front_problems(front: Mapping[str, Mapping[str, Any]], js: str) -> list[str]:
    """Problems of the front pages: rows, groups, words, labels, help length, jargon, rows without a value."""
    problems: list[str] = []
    for page, spec in front.items():
        rows = list(spec.get("rows") or [])
        controls = list(spec.get("controls") or [])
        groups = list(spec.get("groups") or [])
        help_line = str(spec.get("help") or "")
        if spec.get("grouped"):
            if len(groups) > MAX_GROUPS:
                problems.append(f"{page}: {len(groups)} groups (at most {MAX_GROUPS}). Merge groups or move rare rows behind Advanced.")
            for title, ids in groups:
                if len(ids) > MAX_ROWS:
                    problems.append(
                        f"{page}: group '{title}' has {len(ids)} rows (at most {MAX_ROWS}). Move the rare ones behind Advanced."
                    )
            grouped_ids = {i for _t, ids in groups for i in ids}
            if [i for i in rows if i not in grouped_ids]:
                problems.append(f"{page}: every row of a grouped page must sit in exactly one group. Add the loose rows to a group.")
        else:
            total = len(rows) + page_body(js, page).count("rowEl(")
            if total > MAX_ROWS:
                problems.append(f"{page}: {total} rows (at most {MAX_ROWS}). Move the rare ones behind Advanced.")
        if _words(help_line) > MAX_HELP_WORDS:
            problems.append(f"{page}: the help line is {_words(help_line)} words (at most {MAX_HELP_WORDS}). Cut it to one short sentence.")
        if controls and len(controls) != len(rows):
            problems.append(f"{page}: {len(rows)} rows but {len(controls)} control labels. Give each row one label.")
        low, high = FRONT_LABEL_WORDS
        for label in controls:
            if not low <= _words(label) <= high:
                problems.append(f"{page}: label '{label}' is {_words(label)} words (use {low} to {high}).")
        texts = [str(spec.get("title") or ""), help_line, *map(str, controls), *map(str, spec.get("text") or [])]
        words = sum(_words(t) for t in texts)
        if words > MAX_FRONT_WORDS:
            problems.append(f"{page}: {words} words (at most {MAX_FRONT_WORDS}). Cut the text.")
        for text in texts:
            for bad in _banned_in(text):
                problems.append(f"{page}: '{bad}' is jargon in '{text}'. Say it in plain words.")
        for row_id in rows:
            problem = _value_problem(row_id, set_entry(js, row_id))
            if problem:
                problems.append(f"{page}: {problem}")
    return problems


def _banned_in(text: str) -> list[str]:
    return [bad for bad in BANNED if re.search(r"\b" + re.escape(bad) + r"\b", text, re.I)]


_LABEL_CALL = re.compile(r"\b(?:swRow|sgRow|slRow|vrow)\(\s*(T\('((?:[^'\\]|\\.)*)'\)|'((?:[^'\\]|\\.)*)')")
_LABEL_PROP = re.compile(r"\blabel\s*:\s*(T\('((?:[^'\\]|\\.)*)'\)|'((?:[^'\\]|\\.)*)')")
_HELP_PROP = re.compile(r"\bhelp\s*:\s*T\('((?:[^'\\]|\\.)*)'\)")
_HELP_TEXT = re.compile(r"(?:class\s*:\s*'(?:sub|ok2)'[^}]*\}|offBanner\()\s*,?\s*T\('((?:[^'\\]|\\.)*)'\)")


def _say(key: str, english: Mapping[str, str] | None) -> str:
    key = key.replace("\\'", "'")
    if english is None:
        return key
    return english.get("settings.ui." + key) or english.get(key) or key


def detail_texts(js: str, english: Mapping[str, str] | None = None) -> dict[str, list[tuple[str, str]]]:
    """page/name -> [("label" | "help", words)], read from the static text of each ``DETAIL['page/name']`` function in the script. Helpers outside a page are left out."""
    pages: dict[str, list[tuple[str, str]]] = {}
    for m in re.finditer(r"DETAIL\[\s*'([^']+)'\s*\]\s*=", js):
        start = m.end()
        arrow = re.compile(r"\s*(?:async\s+)?(?:\w+|\([^)]*\))\s*=>\s*").match(js, start)
        body_start = arrow.end() if arrow else start
        if js[body_start : body_start + 1] == "{":
            end = _balanced(js, body_start, "{", "}")
        else:
            nxt = re.search(r"\nDETAIL\[|\n(?:SET\.push|function |const |let )", js[body_start:])
            end = body_start + nxt.start() if nxt else len(js)
        body = js[body_start : end if end > 0 else len(js)]
        items: list[tuple[str, str]] = []
        for lm in _LABEL_CALL.finditer(body):
            items.append(("label", _say(lm.group(2), english) if lm.group(2) is not None else lm.group(3)))
        for lm in _LABEL_PROP.finditer(body):
            items.append(("label", _say(lm.group(2), english) if lm.group(2) is not None else lm.group(3)))
        for hm in _HELP_PROP.finditer(body):
            items.append(("help", _say(hm.group(1), english)))
        for hm in _HELP_TEXT.finditer(body):
            items.append(("help", _say(hm.group(1), english)))
        pages[m.group(1)] = items
    return pages


def detail_problems(pages: Mapping[str, Iterable[tuple[str, str]]]) -> list[str]:
    """Problems of the detail pages: a label outside 1 to 4 words, a help line over 14 words, jargon, an empty label."""
    problems: list[str] = []
    low, high = DETAIL_LABEL_WORDS
    for page, items in pages.items():
        for kind, text in items:
            count = _words(text)
            if kind == "label" and not low <= count <= high:
                problems.append(f"{page}: label '{text}' is {count} words (use {low} to {high}).")
            elif kind == "help" and count > MAX_DETAIL_HELP_WORDS:
                problems.append(f"{page}: help '{text}' is {count} words (at most {MAX_DETAIL_HELP_WORDS}).")
            for bad in _banned_in(text):
                problems.append(f"{page}: '{bad}' is jargon in '{text}'. Say it in plain words.")
    return problems


def check_budget(table: SettingsTable, js: str, english: Mapping[str, str] | None = None) -> list[str]:
    """Every budget problem of the table's front pages and the detail pages in ``js``, one plain sentence each. Empty: the page is inside its budget."""
    return front_problems({page: dict(spec) for page, spec in table.front.items()}, js) + detail_problems(detail_texts(js, english))
