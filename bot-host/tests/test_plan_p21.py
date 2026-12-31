import numpy as np

from maipai_bot_host.companion_state.mood import MoodState
from maipai_bot_host.speech.pitch import shape_voice


def test_plan_p21_a_sad_mood_lowers_the_speech_speed(tmp_path):
    mood = MoodState(tmp_path / "mood.json", clock=lambda: 0.0)
    assert mood.speech_speed(1.0) == 1.0
    mood.nudge(pleasure=-0.8, arousal=-0.5)
    sad = mood.speech_speed(1.0)
    assert sad < 0.9
    tone = np.sin(np.arange(16000) * 0.1).astype(np.float32)
    assert len(shape_voice(tone, 16000, 0.0, sad)) > len(tone) * 1.05
