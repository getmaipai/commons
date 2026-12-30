"""When the brain is down the robot says so once, says it is back, never talks over speech, and never repeats inside the cooldown."""

from maipai_bot_host.speech import offline_rules as clip_rules

LOST, BACK, ERR = "brain.lost", "brain.back", "error.generic"


def rules():
    return clip_rules.ClipRules()


def ids(events):
    return [e[0] for e in events]


def test_nothing_is_said_while_the_app_is_not_running():
    r = rules()
    assert r.observe(0, False, False, None, None, None) == []
    assert r.observe(100, False, False, None, None, None) == []


def test_no_speech_while_the_brain_is_still_getting_ready_at_wake():
    r = rules()
    r.observe(0, True, False, None, None, None)
    assert r.observe(20, True, False, None, None, None) == []  # inside the 25 s wake grace: only the ready pulse, never speech
    assert ids(r.observe(26, True, False, None, None, None)) == [LOST]


def test_lost_mid_turn_is_said_once_after_five_seconds_then_back_is_said():
    r = rules()
    r.observe(0, True, True, None, None, None)
    assert r.observe(2, True, False, None, None, None) == []
    assert ids(r.observe(9, True, False, None, None, None)) == [LOST]
    assert r.observe(12, True, False, None, None, None) == []  # not again inside the cooldown
    assert ids(r.observe(30, True, True, None, None, None)) == [BACK]
    assert r.observe(31, True, True, None, None, None) == []


def test_back_is_not_said_when_lost_was_never_said():
    r = rules()
    r.observe(0, True, True, None, None, None)
    r.observe(2, True, False, None, None, None)  # a blip under the grace
    assert r.observe(3, True, True, None, None, None) == [] and r.observe(4, True, True, None, None, None) == []


def test_it_waits_while_speech_was_heard_within_three_seconds_then_speaks():
    r = rules()
    r.observe(0, True, True, None, None, None)
    r.observe(4, True, False, None, None, None)
    assert r.observe(10, True, False, 8.5, None, None) == []  # someone was talking 1.5 s ago
    assert ids(r.observe(40, True, False, 8.5, None, None)) == [LOST]


def test_a_repeat_line_is_said_again_only_after_the_cooldown():
    r = rules()
    r.observe(0, True, True, None, None, None)
    r.observe(4, True, False, None, None, None)
    assert ids(r.observe(10, True, False, None, None, None)) == [LOST]
    assert r.observe(250, True, False, None, None, None) == []
    assert ids(r.observe(320, True, False, None, None, None)) == ["brain.retry"]


def test_no_reply_in_fifteen_seconds_says_something_went_wrong_once_per_turn():
    r = rules()
    r.observe(0, True, True, None, None, None)
    assert r.observe(10, True, True, None, 0.0, None) == []
    assert ids(r.observe(16, True, True, None, 0.0, None)) == [ERR]
    assert r.observe(80, True, True, None, 0.0, None) == []  # the same turn is not reported twice
    assert r.observe(100, True, True, None, 90.0, 95.0) == []  # a reply arrived


def test_every_event_names_a_clip_the_pack_has(tmp_path):
    import json

    ids_ = [LOST, BACK, ERR, "brain.retry"]
    (tmp_path / "manifest.json").write_text(json.dumps({"clips": [{"id": i, "file": i + ".wav"} for i in ids_]}))
    pack = clip_rules.load_pack(str(tmp_path))
    for clip_id in ids_:
        assert pack[clip_id].endswith(clip_id + ".wav")


def test_an_outage_is_silent_until_someone_asks_and_back_is_only_for_those_told():
    outage = clip_rules.OutageSpeech()
    assert outage.returned() is None  # nobody was told, so nothing is announced
    assert outage.asked() == clip_rules.LOST
    assert outage.asked() == clip_rules.RETRY
    assert outage.returned() == clip_rules.BACK
    assert outage.returned() is None


def test_the_searching_wave_ends_where_it_started():
    assert clip_rules.SEARCH_WAVE[-1][:2] == (0.0, 0.0)
    assert all(abs(r) <= 0.4 and abs(left) <= 0.4 and seconds >= 0.5 for r, left, seconds in clip_rules.SEARCH_WAVE)
