from maipai_bot_host.presence.stare_wake import Look, StareWake

AT_ME = Look(yaw_deg=3.0, pitch_deg=-5.0, size=0.2)


def fired(gate, looks, start=0.0, step=0.1):
    return [round(start + i * step, 1) for i, look in enumerate(looks) if gate.update(start + i * step, look)]


def test_a_second_of_looking_wakes_it_once():
    assert fired(StareWake(), [AT_ME] * 60) == [1.0]


def test_a_passing_glance_does_not():
    assert fired(StareWake(), [AT_ME] * 7 + [None] * 20) == []


def test_a_blink_or_a_lost_frame_is_forgiven_but_a_real_look_away_starts_over():
    assert fired(StareWake(), [AT_ME] * 6 + [None] * 4 + [AT_ME] * 5) == [1.0]
    assert fired(StareWake(), [AT_ME] * 6 + [None] * 7 + [AT_ME] * 6) == []


def test_facing_past_it_far_away_faces_and_shut_eyes_do_not_count():
    for look in (Look(30.0, 0.0, 0.2), Look(0.0, 35.0, 0.2), Look(0.0, 0.0, 0.03), Look(0.0, 0.0, 0.2, eyes_open=False)):
        assert fired(StareWake(), [look] * 40) == []


def test_it_takes_a_look_away_and_the_cooldown_to_wake_again():
    gate = StareWake()
    assert fired(gate, [AT_ME] * 20) == [1.0]
    assert fired(gate, [None] * 20 + [AT_ME] * 30, start=2.0) == []          # still cooling down
    assert fired(gate, [None] * 20 + [AT_ME] * 30, start=20.0) == [23.0]


def test_sensitivity_sets_how_long_the_look_must_be():
    assert fired(StareWake("high"), [AT_ME] * 30) == [0.7]
    assert fired(StareWake("low"), [AT_ME] * 30) == [1.5]
    assert fired(StareWake("nonsense"), [AT_ME] * 30) == [1.0]
