"""With no robot connected yet, the host log says so in one line; it does not print a traceback per failed call. Both bots' texts are accepted."""

import logging
import sys

from maipai_bot_host import identity, logging_setup
from maipai_bot_host.logging_setup import NoRobotYet

# Each bot's own message when no robot is connected, exactly as it words it today.
TEXTS = {
    "stackchan": "No StackChan is connected. Connect and pair the robot, then retry.",
    "reachy": "No robot is connected. Connect the robot, then retry.",
}
LOG_LINES = {
    "stackchan": "StackChan tool self.music.set failed: ConnectionError: No StackChan is connected. Connect and pair the robot.",
    "reachy": "robot tool music.set failed: ConnectionError: No robot is connected. Connect the robot.",
}


def _record(exc):
    try:
        raise exc
    except Exception:
        return logging.LogRecord("x", logging.WARNING, __file__, 1, "battery read failed", None, sys.exc_info())


def test_the_two_wordings_are_accepted_as_a_tuple(bot):
    assert logging_setup.no_robot_texts()[0] == "No robot is connected"
    assert f"No {identity.current().display_name} is connected" in logging_setup.no_robot_texts()
    assert logging_setup.no_robot_texts() == ("No robot is connected", f"No {identity.current().display_name} is connected")


def test_with_no_identity_only_the_plain_wording_is_known(monkeypatch):
    monkeypatch.setattr(identity, "_current", None)
    assert logging_setup.no_robot_texts() == ("No robot is connected",)


def test_a_no_robot_traceback_becomes_one_plain_line(bot):
    inner = ConnectionError(TEXTS[bot])
    try:
        try:
            raise inner
        except ConnectionError as e:
            raise RuntimeError("did not complete") from e
    except RuntimeError as outer:
        record = _record(outer)
    assert NoRobotYet().filter(record) is True
    assert record.exc_info is None and "no robot is connected yet" in record.getMessage()


def test_the_plain_wording_is_accepted_for_either_bot(bot):
    record = _record(ConnectionError("No robot is connected. Connect the robot, then retry."))
    assert NoRobotYet().filter(record) is True and record.exc_info is None


def test_other_tracebacks_are_kept(bot):
    record = _record(ValueError("a real bug"))
    NoRobotYet().filter(record)
    assert record.exc_info is not None


def test_the_terminal_stays_quiet_before_the_first_robot_but_the_log_file_keeps_it_as_info(bot):
    record = logging.LogRecord("x", logging.WARNING, __file__, 1, LOG_LINES[bot], None, None)
    assert NoRobotYet(drop=True).filter(record) is False
    again = logging.LogRecord("x", logging.WARNING, __file__, 1, "battery read failed (no robot is connected yet)", None, None)
    assert NoRobotYet().filter(again) is True and again.levelno == logging.INFO
    other = logging.LogRecord("x", logging.WARNING, __file__, 1, "a real problem", None, None)
    assert NoRobotYet(drop=True).filter(other) is True and other.levelno == logging.WARNING
