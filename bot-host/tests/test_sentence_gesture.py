"""One move per spoken sentence, and a motion model's clips count only under a stated license."""

from __future__ import annotations

from maipai_bot_host.presence.sentence_gesture import GAP_S, SentenceGesture, classify, pack_from_manifest
from maipai_bot_host.speech.reply_stream import ReplyTagger


def _spoken(reply: str) -> list[str]:
    """The sentences a streamed reply hands to the speaker, in order."""
    tagger = ReplyTagger()
    items = [*tagger.feed(reply, whole=True), *tagger.flush()]
    return [item.text for item in items if item.text]


REPLIES = (
    "[happy] Hello there. It is raining outside today, so take a coat with you when you head out this morning. Did you sleep well?",
    "Welcome back. [sad] I missed the last word you said. Want me to say it again?",
    "Sure! The kettle is on the counter beside the sink, and the switch is on the wall next to the door.",
)


def test_every_spoken_sentence_gets_one_move():
    picker = SentenceGesture()
    at = 0.0
    for reply in REPLIES:
        sentences = _spoken(reply)
        assert sentences, reply
        played = []
        for sentence in sentences:
            gesture, why = picker.next(sentence, now=at)
            assert why is None and gesture in picker.allowed(), (sentence, gesture, why)
            played.append(gesture)
            at += 2.0
        assert all(left != right for left, right in zip(played, played[1:], strict=False)), played  # no two alike in a row


def test_a_question_tilts_a_greeting_nods_and_a_long_line_glances():
    assert classify("Did you sleep well?") == "tilt"
    assert classify("Hello there.") == "nod"
    assert classify("That is wonderful news!") == "perk"
    assert classify("Sure!") == "perk"
    assert classify("No.") is None
    assert classify("") is None
    assert classify("The kettle is on the counter beside the sink, and the switch is on the wall next to the door.") == "glance"
    assert classify("Take a coat with you.") == "nod"


EXPECTED = {
    "Hello there.": "nod",
    "Did you sleep well?": "tilt",
    "Take a coat with you.": "nod",
    "I am sorry I am late.": "nod",
    "That is wonderful news!": "perk",
    "I found your keys on the table by the door.": "nod",
    "Want me to say it again?": "tilt",
    "The kettle is on the counter beside the sink, and the switch is on the wall next to the door.": "glance",
    "Oh wow, that is amazing!": "perk",
    "Thanks for waiting for me.": "nod",
    "Do you want tea or coffee?": "tilt",
    "The bus left five minutes ago and the next one comes in about twenty.": "glance",
    "Perfect, everything is ready now.": "perk",
    "Shall I set a timer for ten minutes?": "tilt",
    "Welcome back.": "nod",
    "Is the door locked behind you?": "tilt",
    "The kettle is switched off for now.": "nod",
    "What a lovely morning it is outside!": "perk",
    "Where shall we start today?": "tilt",
    "Sure, I can do that for you.": "nod",
}


def test_the_picker_matches_a_hand_labelled_list_on_eighteen_of_twenty_sentences():
    picker = SentenceGesture()
    rows = [(text, *picker.next(text, now=index * 2.0)) for index, text in enumerate(EXPECTED)]
    misses = [(text, gesture) for text, gesture, _why in rows if gesture != EXPECTED[text]]
    assert len(rows) - len(misses) >= 18, misses
    previous = None
    for text, gesture, why in rows:
        if gesture != EXPECTED[text]:
            assert gesture != previous, (text, gesture, why)  # only a repeat was replaced
        previous = gesture


def test_two_moves_inside_the_gap_are_held():
    picker = SentenceGesture(gap_s=GAP_S)
    assert picker.next("Hello there.", now=10.0) == ("nod", None)
    assert picker.next("Did you sleep well?", now=10.2) == ("tilt", "too soon")
    assert picker.next("That is wonderful news!", now=11.0) == ("perk", None)


def test_a_motion_models_list_narrows_the_moves_only_under_a_stated_license():
    bare = pack_from_manifest({"name": "small-head-moves", "gestures": ["perk", "settle"]})
    assert bare is not None and not bare.licensed
    assert SentenceGesture(bare).allowed() == ("nod", "tilt", "glance", "perk", "settle")
    licensed = pack_from_manifest({"name": "small-head-moves", "license": "Apache-2.0", "gestures": ["glance", "perk", "settle"]})
    assert licensed is not None and licensed.licensed
    assert SentenceGesture(licensed).allowed() == ("glance", "perk", "settle")
    assert pack_from_manifest({"gestures": ["nod"]}) is None
    assert pack_from_manifest("nope") is None
    picker = SentenceGesture(licensed)
    assert picker.next("Hello there.", now=0.0) == ("glance", None)  # nod is not in the pack, so the next move takes it
    assert picker.next("Did you sleep well?", now=2.0) == ("perk", None)
