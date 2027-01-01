"""The look-around with a television on: talk in the room does not end it, and a head that will not move is named.

Seen on a robot (2027-01-01): with a television on, every look-around ended "spoken after 0 pictures", so the room map
never came back, and two head moves that timed out were hidden behind that same word.
"""

from maipai_bot_host.presence import room_survey as survey


def sweep(move=lambda yaw, pitch: (yaw, pitch), heard=lambda: False, called=lambda: False, yaws=(-45.0, 0.0, 45.0)):
    slept, finished = [], []

    def done():
        finished.append(True)
        return {"verdict": "new", "place_name": "A new room"}

    result = survey.run_survey(
        move, lambda: b"jpeg", lambda j, y, p: 200, done, lambda: False, list(yaws), sleep=slept.append, heard=heard, called=called
    )
    return result, slept, finished


def test_talk_that_never_stops_does_not_end_the_look_around():
    result, _, finished = sweep(heard=lambda: True)
    assert result["stopped"] is None and result["sent"] == 3 and finished == [True]


def test_talk_holds_each_look_still_a_little_longer_and_no_more():
    _, quiet, _ = sweep(heard=lambda: False)
    _, loud, _ = sweep(heard=lambda: True)
    extra = sum(loud) - sum(quiet)
    assert 0 < extra <= 3 * survey.LISTEN_S + 0.01


def test_being_called_by_name_ends_it_and_keeps_what_was_seen():
    looks = []

    def move(yaw, pitch):
        looks.append(yaw)

    result, _, finished = sweep(move=move, called=lambda: len(looks) >= 2)
    assert result == {"stopped": "called", "sent": 1} and finished == [True]


def test_a_head_that_will_not_move_is_reported_with_the_reason_even_when_someone_talks():
    def move(yaw, pitch):
        raise TimeoutError("Task did not complete in time")

    result, _, _ = sweep(move=move, heard=lambda: True, yaws=(0.0, -46.0, 30.0, 60.0))
    assert result["stopped"] == "move" and result["sent"] == 0
    assert result["missed"] == 3 and "Task did not complete in time" in result["fault"]
    line = survey.describe(result)
    assert "3 head moves failed" in line and "Task did not complete in time" in line and "motor service" in line


def test_one_missed_move_is_counted_in_a_look_around_that_finished():
    def move(yaw, pitch):
        if yaw == 0.0:
            raise TimeoutError("Task did not complete in time")

    result, _, _ = sweep(move=move)
    assert result["stopped"] is None and result["sent"] == 2 and result["missed"] == 1
    assert "1 head move failed" in survey.describe(result)


def test_a_look_around_cut_short_by_a_call_before_any_picture_is_due_again():
    trigger = survey.Trigger(idle_every_s=3600.0)
    trigger.done(10.0, {"stopped": "called", "sent": 0})
    assert trigger.idle_due(20.0)
    trigger.done(30.0, {"stopped": "called", "sent": 2})
    assert not trigger.idle_due(40.0)
