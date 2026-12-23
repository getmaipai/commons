"""What each watched part does for the household, in plain words, and what to do when it fails.

A person never sees an internal worker or thread name. Every thread started through `service_threads.start` and every supervised worker has a row here
(a test enumerates them, so a new thread cannot ship without one). `banner` says whether a failure is worth the robot's own screen: a part that heals by
itself or that nobody can act on stays off it. Unknown names get the generic row, which carries no name."""

from __future__ import annotations

from dataclasses import dataclass

RESTART = "Restarting it. If this stays, restart the host."


@dataclass(frozen=True)
class Part:
    plain: str  # in a sentence: "the remote control link"
    short: str  # on the robot's banner row, at most 12 characters
    advice: str = RESTART
    banner: bool = False


GENERIC = Part("a background part of the host", "a part", RESTART, True)

PARTS: dict[str, Part] = {
    "voice server": Part(
        "the voice and avatar servers",
        "voice",
        "Restart the host with `{command} service stop` and `{command} service start`. If it happens again, run `{command} service logs`.",
        True,
    ),
    "local model": Part("the local model", "local model", "Open the AI page and press Install again, or pick the small model.", True),
    "settings page": Part(
        "the settings page", "settings", "Open the settings page again in a minute. If it does not come back, restart the host.", True
    ),
    "remote-heartbeat": Part("the remote control link", "remote link"),
    "alarm-backstop": Part("the alarm safety timer", "alarm timer", RESTART, True),
    "degraded-banner": Part("the robot screen notice", "notice"),
    "face-key": Part(
        "the face key", "face key", "Set the development kit signing key in the host environment or use a release image.", True
    ),
    "brain-state": Part("the robot's AI status", "AI status"),
    "speech-health": Part("the speech engine check", "speech"),
    "installed-set-retry": Part("the check of installed packages", "packages"),
    "motor-safe-exit": Part("the motor safety stop", "motors", RESTART, True),
    "eyes-close": Part("the eyes closing on shutdown", "eyes"),
    "roster-poller": Part("the household list refresh", "household"),
    "pantry-sync": Part("the shared pantry sync", "pantry"),
    "robot-checkin": Part("the robot contact with Home", "contact"),
    "robot-state-reporter": Part("the robot status report to Home", "status"),
    "robot-pulse": Part("the robot pulse to Home", "pulse"),
}


def register(extra: dict[str, tuple[str, str]] | None) -> None:
    """Add a bot's own rows (name -> (plain sentence, short label)) to the shared table."""
    for name, (plain, short) in (extra or {}).items():
        PARTS[name] = Part(plain, short)


def part_for(name: str) -> Part:
    """The row for a part, with the bot's command filled into its advice."""
    part = PARTS.get(name, GENERIC)
    if "{command}" not in part.advice:
        return part
    from maipai_bot_host import identity

    return Part(part.plain, part.short, part.advice.replace("{command}", identity.current().command), part.banner)
