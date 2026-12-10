# ruff: noqa: E501
"""Settings keys shared by body settings consumers."""

NIGHT_MODE_KEY = "robot.night.mode"
QUIET_FROM_KEY = "household.quiet_hours.from"
QUIET_TO_KEY = "household.quiet_hours.to"
QUIET_DAYS_KEY = "household.quiet_hours.days"  # list of 0 Sunday to 6 Saturday, or a 0 to 127 mask
QUIET_ENABLED_KEY = "household.quiet_hours.enabled"  # off until a person sets a window
QUIET_NOW_KEY = "household.quiet_hours.now"  # the one-tap "Quiet now"
POWER_WARN_AT_KEY = "robot.power.warn_at"
DEFAULT_POWER_WARN_AT = 20


def night_mode(values: object) -> bool:
    """Read night mode; malformed or absent values use its on default."""
    if not isinstance(values, dict):
        return True
    value = values.get(NIGHT_MODE_KEY, True)
    return value if isinstance(value, bool) else True


# Timers and alarms on the robot: off stops new ones being set;
# what the robot already holds still rings. Home's registry default is on.
TIMERS_ENABLED_KEY = "robot.timers.enabled"
# Hub announcements ("say this"): off refuses them; muted and quiet are read only if Home
# sends them.
ANNOUNCE_ENABLED_KEY = "robot.announce.enabled"
MUTED_KEY = "robot.muted"
QUIET_KEY = "robot.quiet"
# "Say that again", "what did you say", "what did I miss": answered on the robot from the last few
# replies and a small log of what it could not tell the person; off sends them to the hub like any
# other question (and keeps nothing). Home's registry default is on.
REPEAT_ENABLED_KEY = "robot.repeat.enabled"
# Hard mute: vision off, and whether the robot's own controls may
# turn listening back on. Home's registry defaults: false and true.
VISION_OFF_KEY = "robot.vision_off"
LOCAL_UNMUTE_KEY = "robot.mute.local_unmute"
# The robot's own sounds. Both are
# device-scope registry keys honored by the bot: event sounds on (default true) and event sounds
# also at night (default false). The safety and privacy cues (a picture, a low battery, an error)
# ignore "off" and the night rule; the hard mute (MUTED_KEY, QUIET_KEY) silences all of them.
SOUNDS_ENABLED_KEY = "robot.sounds.enabled"
SOUNDS_NIGHT_KEY = "robot.sounds.night"


# SELF-SCENE-02: the battery percent at which the robot gives its one short low-battery line
# (admin-moved; default 20). Degrade, dock and sleep stay at 15, 10 and 5, so the value is
# kept between 16 and 50.
def power_warn_at(values: object) -> int:
    """Read ``robot.power.warn_at``; malformed or absent values use the default 20."""
    if not isinstance(values, dict):
        return DEFAULT_POWER_WARN_AT
    value = values.get(POWER_WARN_AT_KEY, DEFAULT_POWER_WARN_AT)
    if isinstance(value, bool) or not isinstance(value, int):
        return DEFAULT_POWER_WARN_AT
    return max(16, min(50, value))


# The live face options (tool self.face.set). The Big eyes are the default face (owner, 2026-11-26); "robot.face.variant" is "bigeyes", "tall_eyes",
# "round_eyes" (the sprite face: the Board's Flat big eyes as pre-rendered pictures) or "eyes_only" (the sprite face: the Board's Eyes only blocks). The mouth and the brows
# are off unless set; night is the dim warm palette. The body pushes all four to the robot when it connects and when one changes.
FACE_VARIANT_KEY = "robot.face.variant"
FACE_MOUTH_KEY = "robot.face.mouth"
FACE_BROWS_KEY = "robot.face.brows"
FACE_NIGHT_KEY = "robot.face.night"
FACE_VARIANTS = {"tall_eyes": 0, "bigeyes": 1, "round_eyes": 2, "eyes_only": 3}


def face_options(values: object) -> dict[str, int]:
    """The arguments of ``self.face.set`` from the settings values; malformed or absent values keep the defaults (the Big eyes, no mouth switch, no brows, day palette)."""
    out = {"variant": 1, "mouth": 0, "brows": 0, "night": 0}
    if not isinstance(values, dict):
        return out
    name = values.get(FACE_VARIANT_KEY, "bigeyes")
    out["variant"] = FACE_VARIANTS.get(name, 1) if isinstance(name, str) else 1
    for field, key in (("mouth", FACE_MOUTH_KEY), ("brows", FACE_BROWS_KEY), ("night", FACE_NIGHT_KEY)):
        out[field] = 1 if values.get(key, False) is True else 0
    return out


# How long the robot stays awake with nobody around (owner, 2026-11-25: its eyes were closed 78 percent of the last 12 hours with thresholds of 2 and 5 minutes). Seconds of quiet
# before the drowsy stage and before the asleep stage: by day 10 and 30 minutes, at night (quiet hours or a dark room) 1 and 2.5 minutes. A person in view, a touch, the wake word,
# a turn, a ringing timer or a loud sound wakes it at once and starts the count over. Home's registry defaults are the numbers below.
REST_DROWSY_KEY = "robot.rest.drowsy_after_s"
REST_ASLEEP_KEY = "robot.rest.asleep_after_s"
REST_NIGHT_DROWSY_KEY = "robot.rest.night_drowsy_after_s"
REST_NIGHT_ASLEEP_KEY = "robot.rest.night_asleep_after_s"
DEFAULT_REST_DROWSY_S = 600
DEFAULT_REST_ASLEEP_S = 1800
DEFAULT_REST_NIGHT_DROWSY_S = 60
DEFAULT_REST_NIGHT_ASLEEP_S = 150


def _seconds(values: object, key: str, default: int, low: int, high: int) -> int:
    if not isinstance(values, dict):
        return default
    value = values.get(key, default)
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        return default
    return int(max(low, min(high, value)))


def rest_thresholds(values: object, night: bool) -> tuple[float, float]:
    """The (drowsy, asleep) seconds of quiet for now; malformed or absent values use the defaults, and asleep is always at least 30 s after drowsy."""
    if night:
        drowsy = _seconds(values, REST_NIGHT_DROWSY_KEY, DEFAULT_REST_NIGHT_DROWSY_S, 10, 7200)
        asleep = _seconds(values, REST_NIGHT_ASLEEP_KEY, DEFAULT_REST_NIGHT_ASLEEP_S, 10, 14400)
    else:
        drowsy = _seconds(values, REST_DROWSY_KEY, DEFAULT_REST_DROWSY_S, 30, 7200)
        asleep = _seconds(values, REST_ASLEEP_KEY, DEFAULT_REST_ASLEEP_S, 30, 14400)
    return float(drowsy), float(max(asleep, drowsy + 30))


# Adaptive speech delivery (speech/delivery_mode.py): when this computer is busy the reply is synthesized whole before it is sent, so playback never starves.
# On by default (owner, 2026-11-26: speech stuttered under load); set the key to false to turn it off.
SPEECH_ADAPTIVE_KEY = "robot.speech.adaptive"
SPEECH_RTF_HIGH_KEY = "robot.speech.rtf_high"  # synthesis seconds per audio second at or above which delivery turns buffered
SPEECH_RTF_LOW_KEY = "robot.speech.rtf_low"
SPEECH_LOAD_HIGH_KEY = "robot.speech.load_high"  # load average per core
SPEECH_LOAD_LOW_KEY = "robot.speech.load_low"
SPEECH_CALM_COUNT_KEY = "robot.speech.calm_utterances"  # calm utterances in a row before streaming returns
SPEECH_PREROLL_MS_KEY = "robot.speech.preroll_ms"  # silence put ahead of a buffered reply
DEFAULT_SPEECH_THRESHOLDS = {
    SPEECH_RTF_HIGH_KEY: 0.7,
    SPEECH_RTF_LOW_KEY: 0.5,
    SPEECH_LOAD_HIGH_KEY: 0.8,
    SPEECH_LOAD_LOW_KEY: 0.6,
    SPEECH_CALM_COUNT_KEY: 3,
    SPEECH_PREROLL_MS_KEY: 150,
}


def speech_adaptive(values: object) -> bool:
    return not (isinstance(values, dict) and values.get(SPEECH_ADAPTIVE_KEY) is False)


def speech_delivery_settings(values: object) -> dict[str, float]:
    """The delivery thresholds; a malformed or absent value uses its default."""
    out: dict[str, float] = {}
    for key, default in DEFAULT_SPEECH_THRESHOLDS.items():
        value = values.get(key, default) if isinstance(values, dict) else default
        out[key] = float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) and value >= 0 else float(default)
    return out
