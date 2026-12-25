import json

from maipai_bot_host.speech import duplex_wire, reply_window
from maipai_bot_host.speech.follow_up import DEFAULT_SECONDS as FOLLOW_UP_SECONDS
from maipai_bot_host.speech.reply_window import ReplyWindow


def test_a_line_that_ends_as_a_question_expects_a_reply():
    assert reply_window.expects_reply("It is raining. Do you want the umbrella?")
    assert reply_window.expects_reply('She said "are you sure?"')
    assert reply_window.expects_reply("¿Cómo estás？ ")
    assert not reply_window.expects_reply("What a day. I am glad you are home.")
    assert not reply_window.expects_reply("") and not reply_window.expects_reply(None)


def test_a_line_nobody_listens_after_may_not_ask():
    assert reply_window.may_say_unheard("Up we go.")
    assert not reply_window.may_say_unheard("Where are we going? Up we go.")
    assert not reply_window.may_say_unheard("  ")


def test_the_window_is_the_follow_up_window_plus_seven():
    assert reply_window.DEFAULT_SECONDS == FOLLOW_UP_SECONDS + 7.0


def test_the_wire_message_round_trips_and_other_messages_are_not_windows():
    message = json.loads(json.dumps(duplex_wire.reply_window(15)))
    assert duplex_wire.parse_reply_window(message["type"], message) == 15.0
    assert duplex_wire.parse_reply_window("listen", {"reason": "reply_expected", "seconds": 999}) == reply_window.MAX_SECONDS
    assert duplex_wire.parse_reply_window("listen", {"reason": "reply_expected", "seconds": True}) is None
    assert duplex_wire.parse_reply_window("listen", {"reason": "other", "seconds": 5}) is None
    assert duplex_wire.parse_reply_window("trace", {"reason": "reply_expected", "seconds": 5}) is None


def test_the_window_holds_until_it_closes_and_only_grows():
    window = ReplyWindow()
    assert not window.waiting(100.0)
    assert window.open(100.0) == 115.0
    assert window.waiting(114.9) and not window.waiting(115.0)
    window.open(105.0, 5.0)  # a shorter one never cuts a longer one
    assert window.remaining(105.0) == 10.0
    window.close()
    assert not window.waiting(105.0)
