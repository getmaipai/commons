"""NF2 source evidence schema fixtures and v2 range checks."""

import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from gen.py.source_evidence_schema import SourceEvidence

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures" / "source-evidence"


def load(name: str) -> dict:
    return json.loads((FIXTURES / name).read_text())


def test_source_evidence_v2_ranges():
    valid = load("valid-v2.json")
    parsed = SourceEvidence.model_validate(valid).root
    assert parsed.model_dump(exclude_unset=True) == valid

    for path in sorted(FIXTURES.glob("invalid-v2-*.json")):
        with pytest.raises(ValidationError):
            SourceEvidence.model_validate(json.loads(path.read_text()))


def test_source_evidence_v1_remains_readable():
    old = load("valid-v1.json")
    assert SourceEvidence.model_validate(old).root.model_dump(exclude_unset=True) == old


def test_source_evidence_v2_room_block():
    for name, expected in (
        ("valid-v2-room.json", [0.42, 1, [-62.5, 38.0], -41.5]),
        ("valid-v2-room-nulls.json", [None, None, None, None]),
    ):
        valid = load(name)
        parsed = SourceEvidence.model_validate(valid).root
        room = parsed.room
        assert [
            room.talk_share,
            room.talk_through_wake,
            room.directions_deg,
            room.background_dbfs,
        ] == expected
        assert parsed.model_dump(exclude_unset=True) == valid


def test_source_evidence_v1_rejects_room_block():
    old = load("valid-v1.json") | {"room": load("valid-v2-room.json")["room"]}
    with pytest.raises(ValidationError):
        SourceEvidence.model_validate(old)
