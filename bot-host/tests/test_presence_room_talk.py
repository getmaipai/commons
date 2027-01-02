"""Room talk: four running numbers about the room a bot keeps while it listens, and the room block a sample carries."""

from maipai_bot_host import identity
from maipai_bot_host.capabilities import KNOWN
from maipai_bot_host.identity import BotIdentity
from maipai_bot_host.presence import source_feed
from maipai_bot_host.presence.room_talk import RoomTalk

BLOCK_S = 0.08


def feed(room, seconds, *, voiced, level=-60.0, bearing=None):
    for _ in range(round(seconds / BLOCK_S)):
        room.feed(voiced, level, bearing)


def test_the_capability_is_registered():
    assert "room_talk" in KNOWN


def test_nothing_is_known_until_enough_has_been_heard():
    room = RoomTalk()
    assert room.block() == {"talk_share": None, "talk_through_wake": None, "directions_deg": None, "background_dbfs": None}
    feed(room, 10, voiced=True)
    assert room.block()["talk_share"] is None


def test_talk_share_is_the_part_of_the_window_that_held_speech():
    room = RoomTalk()
    feed(room, 30, voiced=True, level=-30.0)
    feed(room, 30, voiced=False, level=-60.0)
    assert abs(room.block()["talk_share"] - 0.5) < 0.01


def test_talk_share_forgets_what_is_older_than_two_minutes():
    room = RoomTalk()
    feed(room, 120, voiced=True, level=-30.0)
    feed(room, 120, voiced=False, level=-60.0)
    assert room.block()["talk_share"] == 0.0


def test_background_level_is_the_loudness_between_words():
    room = RoomTalk()
    feed(room, 20, voiced=True, level=-20.0)
    feed(room, 20, voiced=False, level=-52.0)
    assert abs(room.block()["background_dbfs"] - (-52.0)) < 0.5


def test_background_level_stays_inside_the_record_range():
    room = RoomTalk()
    feed(room, 30, voiced=False, level=-300.0)
    assert room.block()["background_dbfs"] == -120.0
    room = RoomTalk()
    feed(room, 30, voiced=False, level=5.0)
    assert room.block()["background_dbfs"] == 0.0


def test_talk_through_the_wake_is_set_when_talk_ran_into_the_wake_word():
    room = RoomTalk()
    feed(room, 30, voiced=False)
    feed(room, 3, voiced=True, level=-30.0)
    room.wake()
    assert room.block()["talk_through_wake"] == 1


def test_a_wake_out_of_a_quiet_room_is_not_talk_through_the_wake():
    room = RoomTalk()
    feed(room, 30, voiced=False)
    feed(room, 1, voiced=True, level=-30.0)  # only the wake word itself
    room.wake()
    assert room.block()["talk_through_wake"] == 0


def test_directions_are_the_bearings_speech_came_from():
    room = RoomTalk()
    feed(room, 10, voiced=True, level=-30.0, bearing=40.0)
    feed(room, 10, voiced=True, level=-30.0, bearing=44.0)
    feed(room, 10, voiced=True, level=-30.0, bearing=-70.0)
    feed(room, 0.4, voiced=True, level=-30.0, bearing=150.0)  # too short to count
    feed(room, 10, voiced=False, level=-60.0, bearing=10.0)  # not speech
    got = room.block()["directions_deg"]
    assert len(got) == 2
    assert any(abs(d - 42.0) <= 15 for d in got) and any(abs(d + 70.0) <= 15 for d in got)


def test_directions_are_empty_when_bearings_came_but_no_speech_and_null_with_no_bearing():
    room = RoomTalk()
    feed(room, 30, voiced=False, bearing=10.0)
    assert room.block()["directions_deg"] == []
    room = RoomTalk()
    feed(room, 30, voiced=True, level=-30.0)
    assert room.block()["directions_deg"] is None


def test_speech_from_straight_behind_is_one_direction_not_two():
    room = RoomTalk()
    feed(room, 10, voiced=True, level=-30.0, bearing=178.0)
    feed(room, 10, voiced=True, level=-30.0, bearing=-178.0)
    got = room.block()["directions_deg"]
    assert len(got) == 1
    assert abs(abs(got[0]) - 180.0) <= 2.0 and -180.0 <= got[0] <= 180.0


def test_at_most_four_directions():
    room = RoomTalk()
    for bearing in (-150.0, -90.0, -30.0, 30.0, 90.0, 150.0):
        feed(room, 5, voiced=True, level=-30.0, bearing=bearing)
    assert len(room.block()["directions_deg"]) == 4


def test_reset_forgets_everything():
    room = RoomTalk()
    feed(room, 60, voiced=True, level=-30.0, bearing=20.0)
    room.wake()
    room.reset()
    assert room.block() == {"talk_share": None, "talk_through_wake": None, "directions_deg": None, "background_dbfs": None}


def test_it_keeps_counts_only_never_audio():
    room = RoomTalk()
    feed(room, 300, voiced=True, level=-30.0, bearing=20.0)
    held = [v for v in vars(room).values() if hasattr(v, "__len__")]
    assert all(len(v) <= round(120 / BLOCK_S) + 1 for v in held)
    assert not any(isinstance(v, (bytes, bytearray)) for v in vars(room).values())


def _as(capabilities):
    return BotIdentity(command="willow", api_prefix="/api/willow", settings_port_env="WILLOW_PORT", capabilities=capabilities)


def test_a_sample_carries_the_room_block_as_version_2_when_the_bot_has_the_capability():
    saved = identity._current
    try:
        identity.configure(_as(("room_talk",)))
        block = {"talk_share": 0.5, "talk_through_wake": 1, "directions_deg": [40.0], "background_dbfs": -50.0}
        sample = source_feed.source_sample(voice_deg=0.0, head_deg=0.0, faces=None, looked=False, t_ns=1, room=block)
        assert sample["v"] == 2 and sample["room"] == block
    finally:
        identity._current = saved


def test_a_sample_has_no_room_block_without_the_capability_or_without_a_block():
    saved = identity._current
    try:
        identity.configure(_as(()))
        block = {"talk_share": 0.5, "talk_through_wake": 1, "directions_deg": [40.0], "background_dbfs": -50.0}
        sample = source_feed.source_sample(voice_deg=0.0, head_deg=0.0, faces=None, looked=False, t_ns=1, room=block)
        assert sample["v"] == 1 and "room" not in sample
        identity.configure(_as(("room_talk",)))
        sample = source_feed.source_sample(voice_deg=0.0, head_deg=0.0, faces=None, looked=False, t_ns=1)
        assert sample["v"] == 1 and "room" not in sample
    finally:
        identity._current = saved
