"""The owner's speaker volume, set by a spoken command: validated here and stored in the kit settings (agent.env, AGENT_VOLUME)
so the wake-time volume hold, the day and night logic and the next start all keep it."""

import os

MIN_LEVEL, MAX_LEVEL, STEP = 20, 100, 5


def clamp_level(value):
    """A level from 20 to 100 in steps of 5, or None when value is not a number."""
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return None
    return int(max(MIN_LEVEL, min(MAX_LEVEL, round(value / STEP) * STEP)))


def store(path, level, key="AGENT_VOLUME"):
    """Write KEY=<level> into the settings file, keeping every other line. False when it cannot be written."""
    try:
        lines = []
        if os.path.exists(path):
            with open(path) as handle:
                lines = handle.read().splitlines()
        out, done = [], False
        for line in lines:
            if line.startswith(key + "="):
                out.append(f"{key}={int(level)}")
                done = True
            else:
                out.append(line)
        if not done:
            out.append(f"{key}={int(level)}")
        tmp = path + ".tmp"
        with open(tmp, "w") as f:
            f.write("\n".join(out) + "\n")
        os.replace(tmp, path)
        return True
    except OSError:
        return False
