"""Processor temperature and load, memory and disk of a Linux computer: the measurements a small bot reports as its health.

A reading the computer does not offer is left out, never filled in. Feed ``System.read()`` to ``health_record.measurements_raw``.
"""

from __future__ import annotations

import shutil
from collections.abc import Callable, Mapping, Sequence
from typing import Any

TEMP_FILE = "/sys/class/thermal/thermal_zone0/temp"
MEMINFO, STAT = "/proc/meminfo", "/proc/stat"


class System:
    """Processor temperature and load, memory and disk of a Linux computer. A reading it does not offer is left out."""

    def __init__(
        self,
        temp: str = TEMP_FILE,
        meminfo: str = MEMINFO,
        stat: str = STAT,
        disk: str = "/",
        motor_temperature_reader: Callable[[], Sequence[Mapping[str, Any]] | None] | None = None,
    ) -> None:
        self.temp, self.meminfo, self.stat, self.disk = temp, meminfo, stat, disk
        self.motor_temperature_reader = motor_temperature_reader
        self.seen: tuple[int, int] | None = None  # (busy, total) processor ticks at the last read

    def read(self) -> dict[str, Any]:
        found: dict[str, Any] = {}
        for key, fn in (("cpu_temp", self._temp), ("cpu", self._cpu), ("memory", self._memory), ("disk", self._disk)):
            try:
                value = fn()
            except (OSError, ValueError, KeyError, IndexError, ZeroDivisionError):
                continue
            if value is not None:
                found[key] = round(value, 1)
        if self.motor_temperature_reader is not None:
            try:
                readings = self.motor_temperature_reader() or ()
            except (OSError, ValueError, TypeError):
                readings = ()
            valid: list[dict[str, Any]] = []
            for item in readings:
                if not isinstance(item, Mapping) or not isinstance(item.get("name"), str):
                    continue
                celsius, threshold = item.get("celsius"), item.get("hot_threshold_c")
                if isinstance(celsius, bool) or not isinstance(celsius, int | float):
                    continue
                if isinstance(threshold, bool) or not isinstance(threshold, int | float):
                    continue
                valid.append({"name": item["name"], "celsius": float(celsius), "hot_threshold_c": float(threshold)})
            if valid:
                found["motor_temperatures"] = valid
        return found

    def _temp(self) -> float:
        with open(self.temp) as f:
            return int(f.read()) / 1000.0

    def _cpu(self) -> float | None:
        with open(self.stat) as f:
            ticks = [int(n) for n in f.readline().split()[1:]]
        busy, total = sum(ticks) - sum(ticks[3:5]), sum(ticks)  # idle and waiting for the disk are not busy
        before, self.seen = self.seen, (busy, total)
        if before is None:
            return None
        return 100.0 * (busy - before[0]) / (total - before[1])

    def _memory(self) -> float:
        with open(self.meminfo) as f:
            values = {line.split(":")[0]: int(line.split()[1]) for line in f}
        return 100.0 * (1 - values["MemAvailable"] / values["MemTotal"])

    def _disk(self) -> float:
        usage = shutil.disk_usage(self.disk)
        return 100.0 * usage.used / (usage.used + usage.free)
