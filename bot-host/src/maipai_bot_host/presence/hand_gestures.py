"""Detect simple hand gestures from normalized landmarks.

These events are social cues only: wave and open palm can mean greet back and
stop talking or looking. They never approve purchases, locks, messages, or any
other consequential action. This module decides; a body only renders a cue.
"""

from __future__ import annotations

from collections import deque
from dataclasses import dataclass, field
from enum import Enum

type Point = tuple[float, float]
type Hand = list[Point] | tuple[Point, ...]

# Landmark indices follow MediaPipe Hands: wrist and the five finger chains.
FINGER_TIPS = (4, 8, 12, 16, 20)
FINGER_PIPS = (3, 6, 10, 14, 18)
OPEN_PALM_STILL_S = 0.6
WAVE_WINDOW_S = 2.0
WAVE_REVERSALS = 3
WAVE_AMPLITUDE_HAND_FRACTION = 0.45
COOLDOWN_S = 4.0
STILL_FRACTION = 0.08


class Gesture(Enum):
    WAVE = "wave"
    OPEN_PALM = "open_palm"


@dataclass
class HandGestureDetector:
    """Pure per-frame hand gesture detector, disabled by default."""

    enabled: bool = False
    _history: deque[tuple[float, float, float, bool]] = field(default_factory=deque, init=False)
    _palm_since: float | None = field(default=None, init=False)
    _anchor: Point = field(default=(0.0, 0.0), init=False)
    _cooldown_until: float = field(default=0.0, init=False)
    _last_event: Gesture | None = field(default=None, init=False)

    def step(self, timestamp: float, hands: list[Hand] | tuple[Hand, ...]) -> list[Gesture]:
        if not self.enabled:
            self._clear()
            self._cooldown_until = 0.0
            return []
        if not hands:
            self._clear()
            return []
        hand = hands[0]
        if len(hand) != 21:
            self._clear()
            return []
        open_palm = self._is_open(hand)
        wrist_x = hand[0][0]
        size = self._hand_size(hand)
        if size <= 0:
            self._clear()
            return []

        while self._history and timestamp - self._history[0][0] > WAVE_WINDOW_S:
            self._history.popleft()
        self._history.append((timestamp, wrist_x, size, open_palm))
        if open_palm:
            moved = max(abs(wrist_x - self._anchor[0]), abs(hand[0][1] - self._anchor[1]))
            if self._palm_since is None or moved > size * STILL_FRACTION:
                self._palm_since = timestamp
                self._anchor = (wrist_x, hand[0][1])
        else:
            self._palm_since = None

        if timestamp < self._cooldown_until:
            return []

        if open_palm and self._is_wave():
            return self._emit(Gesture.WAVE, timestamp)
        if open_palm and self._palm_since is not None and timestamp - self._palm_since >= OPEN_PALM_STILL_S:
            if self._last_event != Gesture.OPEN_PALM:
                return self._emit(Gesture.OPEN_PALM, timestamp)
        return []

    @staticmethod
    def _is_open(hand: Hand) -> bool:
        # Compare each tip to its PIP along image y; thumb extends sideways from IP.
        fingers = all(hand[tip][1] < hand[pip][1] for tip, pip in zip(FINGER_TIPS[1:], FINGER_PIPS[1:], strict=True))
        thumb = abs(hand[4][0] - hand[2][0]) > abs(hand[3][0] - hand[2][0])
        return fingers and thumb

    @staticmethod
    def _hand_size(hand: Hand) -> float:
        xs = [point[0] for point in hand]
        ys = [point[1] for point in hand]
        return max(max(xs) - min(xs), max(ys) - min(ys))

    def _is_wave(self) -> bool:
        samples = [sample for sample in self._history if sample[3]]
        if len(samples) < WAVE_REVERSALS + 1:
            return False
        xs = [sample[1] for sample in samples]
        sizes = [sample[2] for sample in samples]
        reversals = 0
        previous = 0
        for left, right in zip(xs, xs[1:]):
            delta = right - left
            direction = 1 if delta > 0 else -1 if delta < 0 else 0
            if direction and previous and direction != previous:
                reversals += 1
            if direction:
                previous = direction
        return reversals >= WAVE_REVERSALS and max(xs) - min(xs) >= sum(sizes) / len(sizes) * WAVE_AMPLITUDE_HAND_FRACTION

    def _emit(self, gesture: Gesture, timestamp: float) -> list[Gesture]:
        self._cooldown_until = timestamp + COOLDOWN_S
        self._last_event = gesture
        self._palm_since = None
        return [gesture]

    def _clear(self) -> None:
        self._history.clear()
        self._palm_since = None
        self._last_event = None
