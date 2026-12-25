"""Shared, capability-gated wake methods and settings."""

from __future__ import annotations

import logging
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any

from maipai_bot_host import capabilities, seams

log = logging.getLogger(__name__)


@dataclass(frozen=True)
class Method:
    id: str
    label: str
    description: str
    capability: str
    default: bool


@dataclass(frozen=True)
class WakeSetting:
    enabled: bool
    sensitivity: str


METHODS = (
    Method("voice_word", "Wake word", "Say its wake word.", "wake_word", True),
    Method("physical", "Physical", "Touch it or move it by hand.", "wake_physical", True),
    Method(
        "soft_word",
        "Soft wake word",
        "Say its name in a sentence. If Home judges you were talking to it, it wakes quietly and answers what you said.",
        "wake_soft_word",
        False,
    ),
    Method(
        "stare",
        "Look to wake",
        "Look at it for a moment and it wakes quietly. It uses the camera and keeps no picture.",
        "wake_stare",
        True,
    ),
)
OPTIONS = ("low", "medium", "high")


def _declared() -> tuple[Method, ...]:
    try:
        return tuple(item for item in METHODS if capabilities.supports(item.capability))
    except Exception:
        return ()


def describe(method: Method) -> str:
    """What this method means on this bot: the bot's own wording, else the shared one."""
    return (seams.wake_descriptions or {}).get(method.id) or method.description


def read(values: Any) -> dict[str, WakeSetting]:
    try:
        source = values if isinstance(values, Mapping) else {}
        return {
            item.id: WakeSetting(
                source.get(f"robot.wake.{item.id}") if isinstance(source.get(f"robot.wake.{item.id}"), bool) else item.default,
                source.get(f"robot.wake.{item.id}_sensitivity") if source.get(f"robot.wake.{item.id}_sensitivity") in OPTIONS else "medium",
            )
            for item in _declared()
        }
    except Exception:
        return {item.id: WakeSetting(item.default, "medium") for item in _declared()}


def current() -> dict[str, WakeSetting]:
    try:
        values = seams.wake_store_reader() if seams.wake_store_reader else None
    except Exception:
        log.warning("Could not read wake settings; using defaults, with look to wake off.", exc_info=True)
        values = {"robot.wake.stare": False}  # an unreadable store may hold an off switch: never turn the camera wake on
    return read(values)


def change(method: str, enabled: bool | None = None, sensitivity: str | None = None) -> WakeSetting:
    item = next((m for m in METHODS if m.id == method), None)
    if item is None or not capabilities.supports(item.capability):
        raise ValueError("Choose a wake method this robot supports.")
    if enabled is None and sensitivity is None:
        raise ValueError("Choose whether to turn the wake method on or off, or choose low, medium or high sensitivity.")
    if enabled is not None and not isinstance(enabled, bool):
        raise ValueError("Set enabled to true or false.")
    if sensitivity is not None and sensitivity not in OPTIONS:
        raise ValueError("Choose low, medium or high sensitivity.")
    if seams.wake_store_writer is None:
        raise ValueError("Wake settings cannot be saved. Connect the robot settings store first.")
    try:
        if enabled is not None:
            seams.wake_store_writer(f"robot.wake.{method}", enabled)
        if sensitivity is not None:
            seams.wake_store_writer(f"robot.wake.{method}_sensitivity", sensitivity)
    except OSError as error:
        raise ValueError("The wake setting was not saved. Check the robot's disk space and try again.") from error
    return current().get(method, WakeSetting(item.default, "medium"))
