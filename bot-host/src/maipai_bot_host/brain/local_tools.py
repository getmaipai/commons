"""Small deterministic tools for the own-LLM brain. No network or model calls."""

from __future__ import annotations

import ast
import math
import re
import time
from collections.abc import Callable
from datetime import date, datetime

from maipai_bot_host import reply_variants

_WORDS = (("plus", "+"), ("minus", "-"), ("times", "*"), ("multiplied by", "*"), ("divided by", "/"))
_UNITS = {
    "mile": (1609.344, "meters"),
    "miles": (1609.344, "meters"),
    "kilometer": (1000.0, "meters"),
    "kilometers": (1000.0, "meters"),
    "km": (1000.0, "meters"),
    "meter": (1.0, "meters"),
    "meters": (1.0, "meters"),
    "m": (1.0, "meters"),
    "foot": (0.3048, "meters"),
    "feet": (0.3048, "meters"),
    "inch": (0.0254, "meters"),
    "inches": (0.0254, "meters"),
    "pound": (0.45359237, "kilograms"),
    "pounds": (0.45359237, "kilograms"),
    "lb": (0.45359237, "kilograms"),
    "lbs": (0.45359237, "kilograms"),
    "kilogram": (1.0, "kilograms"),
    "kilograms": (1.0, "kilograms"),
    "kg": (1.0, "kilograms"),
    "gram": (0.001, "kilograms"),
    "grams": (0.001, "kilograms"),
    "g": (0.001, "kilograms"),
}

_CLOCK = re.compile(r"\b(time is it|current time|what time|what's the time|tell me the time)\b")
_DATE = re.compile(
    r"\b(date is it|today'?s date|what date|what's the date|what day is it|what day today|what day of the week|what weekday|day is it)\b"
)
_COUNTDOWN = re.compile(r"\b(?:days? until|countdown to)\s+(\d{4}-\d{2}-\d{2})\b")
_PERCENT = re.compile(r"(-?\d+(?:\.\d+)?)\s+percent of\s+(-?\d+(?:\.\d+)?)")
_CONVERSION = re.compile(r"(-?\d+(?:\.\d+)?)\s+([a-z]+)\s+in\s+([a-z]+)")
_MATH_WORD = re.compile(r"\b(calculate|what is|what's|equals)\b")
_MATH_OPS = re.compile(r"\d\s*(?:[+*/%^()-]|minus|plus|times|divided)\s*\d")


def _query(text: str) -> str:
    return text.strip().lower().rstrip("?.! ")


def fast_path_intent(text: str) -> str | None:
    """The intent a PRECISE regex names, or None: the exact fast paths the intent router lets win before it embeds anything.
    The loose "what is ..." math trigger is not one of them (the router decides those)."""
    query = _query(text)
    if _CLOCK.search(query):
        return "clock"
    if _DATE.search(query):
        return "date"
    if _COUNTDOWN.search(query):
        return "countdown"
    if _PERCENT.search(query):
        return "math"
    conversion = _CONVERSION.search(query)
    if conversion and conversion[2] in _UNITS and conversion[3] in _UNITS and _UNITS[conversion[2]][1] == _UNITS[conversion[3]][1]:
        return "convert"
    if _MATH_OPS.search(query):
        return "math"
    return None


def built_in_model_active(config) -> bool:
    """True only for the host-managed llama-server, never a chosen model or another brain."""
    from maipai_bot_host.brain_setup import catalog

    return (
        config.brain == "llm"
        and config.brain_route == "custom"
        and config.local_stack.enabled
        and config.llm.url.rstrip("/") == f"http://127.0.0.1:{catalog.LLAMA_PORT}"
        and config.llm.model in {"qwen2.5-1.5b", *catalog.MODEL_NAMES.values()}  # the four tiers and the older installs
    )


def _number(value: float) -> str:
    if not math.isfinite(value):
        raise ValueError("non-finite result")
    return f"{value:.6g}"


def _calculate(source: str) -> float:
    source = source.lower().replace("^", "**")
    for word, symbol in sorted(_WORDS, key=lambda item: -len(item[0])):
        source = re.sub(rf"\b{re.escape(word)}\b", symbol, source)
    source = source.replace("x", "*")
    tree = ast.parse(source, mode="eval")

    def visit(node):
        if isinstance(node, ast.Expression):
            return visit(node.body)
        if isinstance(node, ast.Constant) and type(node.value) in (int, float):
            return float(node.value)
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
            value = visit(node.operand)
            return value if isinstance(node.op, ast.UAdd) else -value
        if isinstance(node, ast.BinOp):
            left, right = visit(node.left), visit(node.right)
            if isinstance(node.op, ast.Add):
                result = left + right
            elif isinstance(node.op, ast.Sub):
                result = left - right
            elif isinstance(node.op, ast.Mult):
                result = left * right
            elif isinstance(node.op, ast.Div):
                result = left / right
            elif isinstance(node.op, ast.Mod):
                result = left % right
            elif isinstance(node.op, ast.Pow) and abs(right) <= 12:
                result = left**right
            else:
                raise ValueError("unsupported operation")
            if abs(result) > 1e15:
                raise ValueError("result too large")
            return result
        raise ValueError("unsupported expression")

    return visit(tree)


class LocalTools:
    """Deterministically answers local utility questions before model generation."""

    built_in_only = True

    def __init__(
        self,
        now: Callable[[], datetime] | None = None,
        wall_clock: Callable[[], float] = time.time,
        route: Callable[[str], object] | None = None,
    ):
        self._now = now
        self._wall_clock = wall_clock
        self._route = route  # intent router: text -> Route or None; None (or no router) keeps the regexes below

    def handle(self, text: str, speaker: str | None = None, unit: str | None = None) -> str | None:
        del speaker
        query = text.strip().lower().rstrip("?.! ")
        if self._now is not None:
            now = self._now()
        else:
            from maipai_bot_host.brain.own_llm import _local_datetime

            now = _local_datetime(self._wall_clock(), unit or "")
        routed = self._route(text) if self._route is not None else None
        if routed is not None:
            return self._routed(routed.intent, query, now)
        if re.search(r"\b(time is it|current time|what time|what's the time|tell me the time)\b", query):
            return reply_variants.pick("clock_time", time=now.strftime("%I:%M %p").lstrip("0"))
        if re.search(
            r"\b(date is it|today'?s date|what date|what's the date|what day is it|what day today|what day of the week|what weekday|day is it)\b",
            query,
        ):
            return reply_variants.pick("clock_date", weekday=now.strftime("%A"), month=now.strftime("%B"), day=str(now.day))
        countdown = re.search(r"\b(?:days? until|countdown to)\s+(\d{4}-\d{2}-\d{2})\b", query)
        if countdown:
            try:
                days = (date.fromisoformat(countdown.group(1)) - now.date()).days
                return reply_variants.pick("tool_answer", answer=f"{days} days")
            except ValueError:
                return reply_variants.pick("tool_error")
        percent = re.search(r"(-?\d+(?:\.\d+)?)\s+percent of\s+(-?\d+(?:\.\d+)?)", query)
        if percent:
            return reply_variants.pick("tool_answer", answer=_number(float(percent[1]) * float(percent[2]) / 100))
        conversion = re.search(r"(-?\d+(?:\.\d+)?)\s+([a-z]+)\s+in\s+([a-z]+)", query)
        if conversion and conversion[2] in _UNITS and conversion[3] in _UNITS:
            factor, base = _UNITS[conversion[2]]
            target_factor, target_base = _UNITS[conversion[3]]
            if base == target_base:
                return reply_variants.pick(
                    "tool_answer", answer=f"{_number(float(conversion[1]) * factor / target_factor)} {conversion[3]}"
                )
        if re.search(r"\b(calculate|what is|what's|equals)\b", query) or re.search(
            r"\d\s*(?:[+*/%^()-]|minus|plus|times|divided)\s*\d", query
        ):
            expression = re.sub(r"^(?:calculate|what is|what's)\s+", "", query)
            expression = re.sub(r"\s+equals$", "", expression)
            expression = re.sub(r"\s+(?:now|current|today)$", "", expression)
            try:
                return reply_variants.pick("tool_answer", answer=_number(_calculate(expression)))
            except (ArithmeticError, SyntaxError, ValueError):
                return reply_variants.pick("tool_error")
        return None

    @staticmethod
    def _routed(intent: str, query: str, now: datetime) -> str | None:
        """The router chose the tool; the numbers, units and dates are read here with plain regexes. A sentence that cannot be read
        returns None so the chat model answers (it has today's date and time in its prompt) instead of a canned failure."""
        from maipai_bot_host.brain import tool_slots

        if intent == "clock":
            return reply_variants.pick("clock_time", time=now.strftime("%I:%M %p").lstrip("0"))
        if intent == "date":
            return reply_variants.pick("clock_date", weekday=now.strftime("%A"), month=now.strftime("%B"), day=str(now.day))
        if intent == "countdown":
            target = tool_slots.target_date(query, now.date())
            if target is None:
                return None
            days = (target - now.date()).days
            return reply_variants.pick("tool_answer", answer=f"{days} day" if days == 1 else f"{days} days")
        if intent == "convert":
            converted = tool_slots.convert_units(query)
            if converted is None:
                return None
            return reply_variants.pick("tool_answer", answer=f"{_number(converted[0])} {converted[1]}")
        if intent == "math":
            try:
                percent = tool_slots.percent_of(query)
                if percent is not None:
                    return reply_variants.pick("tool_answer", answer=_number(percent))
                expression = tool_slots.math_expression(query)
                return reply_variants.pick("tool_answer", answer=_number(_calculate(expression))) if expression else None
            except (ArithmeticError, SyntaxError, ValueError):
                return None
        return None  # search, chat and command are not tools of this class
