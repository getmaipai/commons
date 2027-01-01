"""Plan row C4: wake counters, gesture plans, state and pulse seams live here, so every bot has them (ported from the Reachy kit)."""

import json
import urllib.error

import pytest

from maipai_bot_host import pulse, pulse_seams
from maipai_bot_host.link import signed_state
from maipai_bot_host.presence import cue_runner, wake_stats


def test_plan_c4_an_hour_reports_uptime_wakes_near_misses_and_ready_times():
    st = wake_stats.WakeStats(now=0.0)
    for t in range(10, 3601, 10):
        st.tick(float(t), should_hear=True, listening=t > 360)  # the first 360 s the listener was not up
    st.wake()
    st.near(0.55)
    st.near(0.41)
    st.ready(409)
    line = st.report(3601.0)
    assert line is not None
    assert "up 90%" in line and "wakes 1" in line and "near misses 2 (best 0.55)" in line and "word to ready 409 ms" in line


def test_plan_c4_time_the_robot_is_in_a_conversation_does_not_count_against_uptime():
    st = wake_stats.WakeStats(now=0.0)
    for t in range(10, 3601, 10):
        st.tick(float(t), should_hear=t <= 1800, listening=t <= 1800)
    assert "up 100%" in st.report(3601.0)


def test_plan_c4_no_line_before_the_hour_is_over_and_the_next_hour_starts_clean():
    st = wake_stats.WakeStats(now=0.0)
    st.tick(10.0, True, True)
    assert st.report(100.0) is None
    st.wake()
    assert "wakes 1" in st.report(3600.0)
    st.tick(3610.0, True, True)
    assert "wakes 0" in st.report(7200.0)


def test_plan_c4_a_clock_jump_cannot_inflate_a_window():
    st = wake_stats.WakeStats(now=0.0)
    st.tick(5000.0, True, True)  # one tick that claims 5000 s passed: only a bounded slice counts
    assert st.waiting_s <= 60


def test_plan_c4_the_hourly_line_counts_name_wakes_apart_and_says_what_was_ignored():
    st = wake_stats.WakeStats(now=0.0)
    st.wake()
    st.name_wake()
    st.name_wake()
    st.ignored("name", "cooldown")
    line = st.report(3600.0)
    assert "wakes 1;" in line and "name wakes 2" in line and "name in cooldown 1" in line


def test_plan_c4_speech_bursts_are_counted_by_length_and_a_click_is_not():
    b = wake_stats.Bursts()
    done = [b.feed(v) for v in [True] * 10 + [False] + [True] * 2 + [False]]
    assert done[10] == 0.8 and done[13] is None


def test_plan_c4_the_hourly_line_counts_bursts():
    st = wake_stats.WakeStats(now=0.0)
    st.burst(1.5)
    st.burst(0.8)
    assert "speech bursts 2 (2 s)" in st.report(3600.0)


def test_plan_c4_a_hit_is_written_once_after_its_window_with_whether_the_wake_word_followed():
    sh = wake_stats.Shadow(window_s=5.0)
    sh.hit(100.0, 0.83)
    sh.hit(200.0, 0.71)
    sh.real_wake(102.0)  # the wake word followed the first one
    assert sh.due(103.0) == []  # window still open
    first = sh.due(106.0)
    assert len(first) == 1 and "(0.83)" in first[0] and first[0].endswith("within 5 s: yes")
    assert sh.due(106.0) == []  # reported once
    later = sh.due(210.0)
    assert len(later) == 1 and "(0.71)" in later[0] and later[0].endswith("within 5 s: no")


def test_plan_c4_a_wake_before_the_name_does_not_count_as_following():
    sh = wake_stats.Shadow(window_s=5.0)
    sh.real_wake(90.0)
    sh.hit(100.0, 0.9)
    assert sh.due(106.0)[0].endswith("no")


def test_plan_c4_the_gesture_plans_are_shared():
    run = cue_runner.CueRunner()
    assert run.nod((0.0, 0.0), 0.0) is None and run.kind == "nod" and run.due(0.0)[0][2] == cue_runner.NOD_DOWN_DEG
    run = cue_runner.CueRunner()
    assert run.startle((0.0, 0.0), 0.0) is None and run.due(0.0)[0][2] == -cue_runner.STARTLE_UP_DEG
    run = cue_runner.CueRunner()
    assert run.think((0.0, 0.0), 0.0, 20.0) is None and abs(run.due(0.0)[0][1]) == 20.0
    run, tilts = cue_runner.CueRunner(), []
    for now in (0.0, 10.0, 20.0):
        assert run.smile((0.0, 0.0), now) is None and run.why == "smile"
        tilts.append(run.due(now)[0][3])
        run.cancel()
    low, high = cue_runner.SMILE_TILT_DEG
    assert all(low <= t <= high for t in tilts) and abs(tilts[1] - tilts[0]) >= cue_runner.SMILE_DIFFER_DEG


def test_plan_c4_the_pulse_words_come_from_plain_readings():
    assert pulse_seams.power({"state": "low", "volts": 6.25}, 6.0) == {"source": "battery", "decivolts": 62, "flag": "low"}
    assert pulse_seams.posture(("still", "upright")) == "upright" and pulse_seams.posture(("falling", "")) == "falling"
    assert pulse_seams.link("h\nh\n wlan0: 0000 50. -55. -256 0\n") == {"signal": "strong", "path": "home"}
    assert pulse_seams.health({"state": "failed", "checks": [{"name": "disk", "state": "failed"}]}) == {
        "state": "fail",
        "failing": ["disk"],
    }


def test_plan_c4_the_signed_sender_says_an_old_home_has_no_pulse_route():
    class Session:
        cookie = "session=a"

    def refused(body):
        raise urllib.error.HTTPError("http://192.0.2.20", 403, "no", {}, None)

    with pytest.raises(pulse.NoPulseRoute):
        pulse_seams.SignedSender(Session(), put=refused)({"seq": 1})
    sent = []
    assert pulse_seams.SignedSender(Session(), put=sent.append)({"seq": 1}) and json.loads(sent[0]) == {"seq": 1}


def test_plan_c4_the_deploy_stamp_is_read_once_here(tmp_path):
    stamp = tmp_path / "DEPLOYED"
    stamp.write_text("commit=abc1234 dirty=1\n")
    assert signed_state.stamp_version(str(stamp)) == "abc1234-dirty"
    assert signed_state.stamp_version(str(tmp_path / "missing")) is None
