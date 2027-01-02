"""The two-way voice wire as one definition: both ends import it, and the real client is held to it."""

import json

from maipai_bot_host.speech import duplex
from maipai_bot_host.speech import duplex_wire as wire


def test_client_and_wire_share_one_path_and_audio_format():
    assert duplex.DUPLEX_PATH == wire.DUPLEX_PATH == "/api/voice/duplex"
    assert (duplex.RATE, duplex.BLOCK_MS) == (wire.RATE, wire.BLOCK_MS) == (16000, 20)
    assert wire.WIRE_VERSION == 1


def test_robot_messages_match_homes_wire_table():
    assert set(wire.ROBOT_TO_HOME) == {"hello", "woke", "said", "overheard", "trace", "played", "direction", "evidence", "handled"}


def test_every_home_message_is_one_the_client_handles():
    assert set(wire.HOME_TO_ROBOT) >= {"audio", "flush", "state", "transcript", "command", "cue", "look"}


def test_parse_rejects_bad_frames_and_keeps_good_ones():
    assert wire.parse_robot_message("not json") is None
    assert wire.parse_robot_message("[1]") is None
    assert wire.parse_robot_message(json.dumps({"type": "nope"})) is None  # unknown type: ignored, never an error
    assert wire.parse_robot_message(json.dumps({"type": "played", "generation": "x", "ms": 1})) is None
    assert wire.parse_robot_message(json.dumps({"type": "played", "generation": 2, "ms": 40.5}))["ms"] == 40.5
    assert wire.parse_robot_message(json.dumps({"type": "handled", "say": "x" * 999}))["say"] == "x" * wire.HANDLED_LINE_MAX
    assert wire.parse_robot_message(json.dumps({"type": "direction", "rad": 9})) is None
    assert wire.parse_robot_message("x" * (wire.TEXT_FRAME_MAX + 1)) is None


def test_builders_produce_what_the_client_reads():
    assert wire.audio(3) == {"type": "audio", "generation": 3}
    assert wire.flush(3, 120) == {"type": "flush", "generation": 3, "fade_ms": 120}
    assert wire.state("thinking") == {"type": "state", "value": "thinking"}
    assert wire.transcript("user", "hi") == {"type": "transcript", "role": "user", "text": "hi", "final": True}
    assert wire.command("sleep") == {"type": "command", "name": "sleep"}


def test_every_wire_message_type_is_registered_in_wire_types():
    from maipai_bot_host import wire_types

    assert set(wire.ROBOT_TO_HOME) <= wire_types.BOT_TO_HOME
    assert set(wire.HOME_TO_ROBOT) <= wire_types.HOME_TO_BOT


def test_the_floor_message_round_trips_and_a_malformed_one_is_refused():
    assert wire.floor_open(12) == {"type": "floor", "open": True, "seconds": 12}
    assert wire.floor_closed("cap") == {"type": "floor", "open": False, "reason": "cap"}
    assert wire.parse_floor(wire.floor_open(12)) == (True, 12.0, None)
    assert wire.parse_floor(wire.floor_closed("dismissed")) == (False, None, "dismissed")
    assert wire.parse_floor({"type": "floor", "open": False, "reason": "new words"}) == (False, None, "closed")
    for bad in (
        {"type": "floor"},
        {"type": "floor", "open": "yes"},
        {"type": "floor", "open": True},
        {"type": "floor", "open": True, "seconds": 0},
        {"type": "floor", "open": True, "seconds": 900},
        {"type": "listen", "open": True, "seconds": 5},
    ):
        assert wire.parse_floor(bad) is None
    assert "floor" in wire.HOME_TO_ROBOT


def test_the_quiet_wake_wait_rides_on_a_floor_message():
    assert wire.parse_quiet_wake_wait(wire.floor_closed("closed", quiet_wake_wait_s=9)) == 9.0
    assert wire.parse_quiet_wake_wait(wire.floor_open(12)) is None
    for bad in (0, -1, 31, "9", True):
        assert wire.parse_quiet_wake_wait({"type": "floor", "open": False, "quiet_wake_wait_s": bad}) is None


def test_a_wake_in_the_middle_of_a_session_is_one_message():
    assert wire.woke("wake_word") == {"type": "woke", "woke": "wake_word"}
    assert wire.woke("antenna", 1.5) == {"type": "woke", "woke": "antenna", "wake_rad": 1.5}
    assert wire.woke("wake_word", 99) == {"type": "woke", "woke": "wake_word"}
    assert wire.parse_robot_message('{"type": "woke", "woke": "wake_word", "wake_rad": 1.5}') == {
        "type": "woke",
        "woke": "wake_word",
        "wake_rad": 1.5,
    }
