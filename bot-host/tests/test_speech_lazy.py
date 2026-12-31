"""A supervisor process that only needs the speaker lease must not pay for numpy."""

import subprocess
import sys


def test_importing_the_speaker_lease_does_not_load_numpy():
    code = "import sys; from maipai_bot_host.speech import speaker_lease; print('numpy' in sys.modules)"
    out = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, check=True)
    assert out.stdout.strip() == "False"


def test_the_package_names_still_resolve():
    from maipai_bot_host import speech

    assert speech.AudioCapture.__name__ == "AudioCapture" and speech.PushedChunk.__name__ == "PushedChunk"


def test_importing_the_safety_alarm_does_not_load_numpy():
    code = "import sys; from maipai_bot_host.initiative import alarm; print('numpy' in sys.modules)"
    out = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, check=True)
    assert out.stdout.strip() == "False"


def test_importing_the_offline_clips_does_not_load_numpy():
    code = "import sys; from maipai_bot_host.speech import offline_clips; print('numpy' in sys.modules)"
    out = subprocess.run([sys.executable, "-c", code], capture_output=True, text=True, check=True)
    assert out.stdout.strip() == "False"
