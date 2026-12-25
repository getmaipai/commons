"""What the robot says by itself when MaiPai Home is away: a low battery.

With Home answering, Home says it (in the companion's own words), so nothing here speaks then. The voltage must hold before
anything is said, each level is said once, and plugging in clears it. A fall is handling_watch.py's help lines and a lost
connection is the brain.lost lines.
"""

LOW_HOLD_S, URGENT_HOLD_S = 120.0, 30.0
GAP_S = 60.0  # readings this far apart are not one hold
LOW, URGENT = "battery.low", "battery.urgent"


class Battery:
    def __init__(self, warn_volts, urgent_volts):
        self.warn_volts = warn_volts
        self.urgent_volts = urgent_volts
        self._clear()

    def _clear(self):
        self.low_since = self.urgent_since = self.seen_at = None
        self.told = set()

    def update(self, now, data, offline, free):
        """data: the voltage reading ({volts, state}) or None. free: nobody is talking and nothing else has the floor.
        Returns the line to say now, or None."""
        try:
            state, volts = data["state"], round(float(data["volts"]), 2)
        except (KeyError, TypeError, ValueError):
            self.low_since = self.urgent_since = None
            return None
        if state == "plugged":
            self._clear()
            return None
        if self.seen_at is not None and now - self.seen_at > GAP_S:
            self.low_since = self.urgent_since = None
        self.seen_at = now
        low = volts <= self.warn_volts
        urgent = volts <= self.urgent_volts
        self.low_since = (now if self.low_since is None else self.low_since) if low else None
        self.urgent_since = (now if self.urgent_since is None else self.urgent_since) if urgent else None
        if not (offline and free):
            return None
        if urgent and URGENT not in self.told and now - self.urgent_since >= URGENT_HOLD_S:
            self.told |= {URGENT, LOW}
            return URGENT
        if low and LOW not in self.told and now - self.low_since >= LOW_HOLD_S:
            self.told.add(LOW)
            return LOW
        return None


def percent_line(percent, charging, *, dance_floor=None, cable="USB power cable"):
    """What a bot that reads its charge in percent (not volts) says when the battery runs low, in plain words: how low, whether it
    is charging and what to do. ``dance_floor`` is the percent a bot needs before it dances on battery (None: the bot says nothing
    about dancing). Without a reading: the generic line. Used by a bot that has a fuel gauge; the volts rule above is for one
    that has only the motor voltage."""
    stop = "" if dance_floor is None else " Until then I will not dance, and I will move gently."
    if percent is None:
        return f"My battery is low. Please plug in my {cable}.{stop}"
    if charging:
        tail = "" if dance_floor is None else f" I will not dance until it is above {dance_floor} percent."
        return f"My battery is at {percent} percent and it is charging.{tail}"
    return f"My battery is at {percent} percent and I am not charging. Please plug in my {cable}.{stop}"
