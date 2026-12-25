"""Spoken volume commands: the words, the steps and the control, with the bot supplying the speaker."""

from __future__ import annotations

import pytest

from maipai_bot_host.speech.volume_command import (
    STEP,
    VolumeCommand,
    VolumeControl,
    confirmation,
    next_level,
    parse_volume_command,
)


@pytest.mark.parametrize(
    ("text", "kind"),
    [
        ("Turn it up", "up"),
        ("can you be a bit louder please", "up"),
        ("volume up", "up"),
        ("I can't hear you", "up"),
        ("quieter", "down"),
        ("Turn the volume down.", "down"),
        ("that is too loud", "down"),
        ("set the volume to 40 percent", "set"),
        ("volume to 80", "set"),
        ("maximum volume", "max"),
        ("mute", "mute"),
    ],
)
def test_volume_phrases_are_recognized(text, kind):
    command = parse_volume_command(text)
    assert command is not None and command.kind == kind


@pytest.mark.parametrize(
    "text",
    ["what is the weather", "turn on the living room light", "why is the sky blue", ""],
)
def test_other_speech_goes_to_the_hub(text):
    assert parse_volume_command(text) is None


def test_set_extracts_the_level_and_clamps_it():
    assert parse_volume_command("volume to 55").level == 55
    assert parse_volume_command("volume to 250").level == 100


def test_levels_step_and_clamp_and_mute_is_zero():
    assert next_level(60, VolumeCommand("up")) == 60 + STEP
    assert next_level(95, VolumeCommand("up")) == 100
    assert next_level(25, VolumeCommand("down")) == 20  # never inaudible by accident
    assert next_level(60, VolumeCommand("set", 30)) == 30
    assert next_level(60, VolumeCommand("set", 5)) == 20
    assert next_level(60, VolumeCommand("mute")) == 0
    assert next_level(60, VolumeCommand("max")) == 100


def test_the_confirmation_is_one_short_plain_line():
    assert confirmation(VolumeCommand("up"), 60, 75) == "Volume 75."
    assert confirmation(VolumeCommand("up"), 100, 100) == "That is as loud as I go."
    assert confirmation(VolumeCommand("down"), 20, 20) == "That is as quiet as I go."
    assert confirmation(VolumeCommand("mute"), 60, 0) == ""


def test_the_control_reads_the_speaker_level_then_sets_the_new_one():
    set_to: list[int] = []
    control = VolumeControl(lambda: 40, set_to.append)
    assert control.apply(VolumeCommand("up")) == (40, 40 + STEP)
    assert set_to == [40 + STEP]


def test_the_step_is_the_bots_own():
    set_to: list[int] = []
    control = VolumeControl(lambda: 40, set_to.append, step=15)
    assert control.apply(VolumeCommand("up")) == (40, 55)
    assert next_level(40, VolumeCommand("down"), 5) == 35


def test_the_bots_own_name_is_ignored_like_please():
    assert parse_volume_command("robo pal volume up", names=("robo ?pal",)).kind == "up"


def test_when_the_device_cannot_say_its_level_the_last_known_one_is_used():
    set_to: list[int] = []

    def read():
        raise RuntimeError("no answer")

    control = VolumeControl(read, set_to.append)
    before, after = control.apply(VolumeCommand("down"))
    assert after < before
    assert control.apply(VolumeCommand("down"))[0] == after  # remembers what it set


@pytest.mark.parametrize(
    ("text", "kind", "level"),
    [
        # The real transcripts of 2026-10-20 and the phrases the owner wants to work.
        ("A snatch-hem set your volume to one hundred.", "set", 100),
        ("set your volume to 100%", "set", 100),
        ("set your volume to 100 percent", "set", 100),
        ("set your volume to sixty five", "set", 65),
        ("set the volume to sixty-five", "set", 65),
        ("volume to fifty please", "set", 50),
        ("turn the volume up to 80", "set", 80),
        ("half volume", "set", 50),
        ("volume to a quarter", "set", 25),
        ("full volume", "max", None),
        ("set your volume to maximum", "max", None),
        ("I can't hear you", "up", None),
        ("I cannot hear you", "up", None),
        ("it is hard to hear you", "up", None),
        ("raise your volume", "up", None),
        ("increase your volume please", "up", None),
        ("turn your volume up", "up", None),
        ("a little louder", "up", None),
        ("much louder", "up", None),
        ("you're too soft", "up", None),
        ("too quiet", "up", None),
        ("can you speak up", "up", None),
        ("you're too loud", "down", None),
        ("that's too loud", "down", None),
        ("way too loud", "down", None),
        ("lower your volume", "down", None),
        ("decrease the volume", "down", None),
        ("turn your volume down", "down", None),
        ("a little quieter please", "down", None),
        ("speak softer", "down", None),
        ("mute", "mute", None),
        ("Volume.", "ask", None),
        ("the volume", "ask", None),
        ("what is the volume of a cube", "hint", None),
        ("tell me about volume knobs", "hint", None),
        ("raise the volume by one", "up", None),
    ],
)
def test_the_widened_phrases(text, kind, level):
    command = parse_volume_command(text)
    assert command is not None, text
    assert (command.kind, command.level) == (kind, level), text


def test_a_bare_volume_asks_which_way_and_a_stray_remark_says_how_to_ask():
    assert confirmation(VolumeCommand("ask"), 60, 60) == "Louder or quieter?"
    assert confirmation(VolumeCommand("hint"), 60, 60) == "Say louder, quieter, or a number."


def test_ask_and_hint_change_nothing():
    changed = []
    control = VolumeControl(lambda name, args: None, changed.append)
    assert control.apply(VolumeCommand("ask"))[0] == control.apply(VolumeCommand("hint"))[1]
    assert changed == []


@pytest.mark.parametrize(
    "command",
    [VolumeCommand("up"), VolumeCommand("down"), VolumeCommand("set", 45), VolumeCommand("max")],
)
def test_on_set_receives_successful_volume_commands(command):
    updates = []
    control = VolumeControl(
        lambda name, args: {"audio_speaker": {"volume": 50}},
        lambda level: None,
        on_set=lambda level, received: updates.append((level, received)),
    )
    _, after = control.apply(command)
    assert updates == [(after, command)]


@pytest.mark.parametrize("command", [VolumeCommand("mute"), VolumeCommand("ask"), VolumeCommand("hint")])
def test_on_set_ignores_mute_and_non_commands(command):
    updates = []
    control = VolumeControl(
        lambda name, args: {"audio_speaker": {"volume": 50}},
        lambda level: None,
        on_set=lambda level, received: updates.append((level, received)),
    )
    control.apply(command)
    assert updates == []


def test_the_floor_of_twenty_holds_for_every_way_of_asking_quieter_but_mute_is_zero():
    assert next_level(20, parse_volume_command("you're too loud")) == 20
    assert next_level(60, parse_volume_command("set your volume to five")) == 20
    assert next_level(60, parse_volume_command("mute")) == 0


def test_the_filler_words_and_level_reader_have_public_names():
    from maipai_bot_host.speech import volume_command as vc

    assert vc.FILLER_WORDS and "please" in vc.FILLER_WORDS
    assert vc.level_in("sixty") == vc.level_in("60") == 60
    assert vc._FILLER_WORDS is vc.FILLER_WORDS and vc._level_in is vc.level_in  # old names stay for one release
