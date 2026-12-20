from maipai_bot_host.link.announce import AnnounceHandler


def make_handler(state=None):
    spoken, acks = [], []
    current = state or {"muted": False, "asleep": False, "held": False, "in_call": False}
    handler = AnnounceHandler(
        speak=lambda text, urgent: spoken.append((text, urgent)),
        state=lambda: current.copy(),
        ack=lambda command_id, status: acks.append((command_id, status)),
    )
    return handler, spoken, acks, current


def test_spoken_once_and_replay_is_not_spoken_or_acked_twice():
    handler, spoken, acks, _ = make_handler()
    command = {"id": "c1", "text": "Welcome home", "urgent": True}
    assert handler(command) == {"status": "delivered"}
    assert handler(command) == {"status": "replayed"}
    assert spoken == [("Welcome home", True)]
    assert acks == [("c1", "delivered")]


def test_each_gate_refuses_and_acknowledges():
    for key in ("muted", "asleep", "held", "in_call"):
        state = {"muted": False, "asleep": False, "held": False, "in_call": False}
        state[key] = True
        handler, spoken, acks, _ = make_handler(state)
        assert handler({"id": key, "text": "Hello"}) == {"status": "refused", "reason": key}
        assert spoken == []
        assert acks == [(key, f"refused:{key}")]


def test_urgent_bypasses_sleep_but_not_mute():
    handler, spoken, acks, state = make_handler({"muted": False, "asleep": True, "held": False, "in_call": False})
    assert handler({"id": "urgent", "text": "Wake up", "urgent": True}) == {"status": "delivered"}
    state["muted"] = True
    assert handler({"id": "muted", "text": "Still muted", "urgent": True}) == {"status": "refused", "reason": "muted"}
    assert spoken == [("Wake up", True)]
    assert acks == [("urgent", "delivered"), ("muted", "refused:muted")]


def test_long_text_is_cut_on_word_boundary():
    handler, spoken, acks, _ = make_handler()
    text = "word " * 60
    assert handler({"id": "long", "text": text}) == {"status": "delivered"}
    assert len(spoken[0][0]) <= 200
    assert not spoken[0][0].endswith("wordw")
    assert acks == [("long", "delivered")]


def test_empty_text_is_refused_and_acknowledged():
    handler, spoken, acks, _ = make_handler()
    assert handler({"id": "empty", "text": " \n\t "}) == {"status": "refused", "reason": "empty"}
    assert spoken == []
    assert acks == [("empty", "refused:empty")]
