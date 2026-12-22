import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from gen.py.hosted_robot_schema import HostedRobot

FIXTURES = Path(__file__).parents[2] / "fixtures" / "records"


def test_mic_capability_requires_voice_port():
    record = json.loads(
        (FIXTURES / "hosted-robot.invalid-missing-voice.example.json").read_text()
    )
    with pytest.raises(ValidationError):
        HostedRobot.model_validate(record)


def test_capabilities_with_required_ports_are_accepted():
    record = json.loads((FIXTURES / "hosted-robot.example.json").read_text())
    assert HostedRobot.model_validate(record).ports["voice"] == 62923
