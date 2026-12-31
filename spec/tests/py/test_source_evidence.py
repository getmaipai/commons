"""NF2 source evidence schema fixtures and v2 range checks."""

import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from gen.py.source_evidence_schema import SourceEvidenceSchema

FIXTURES = Path(__file__).resolve().parents[2] / "fixtures" / "source-evidence"


def load(name: str) -> dict:
    return json.loads((FIXTURES / name).read_text())


def test_source_evidence_v2_ranges():
    valid = load("valid-v2.json")
    parsed = SourceEvidenceSchema.model_validate(valid)
    assert parsed.model_dump(exclude_unset=True) == valid

    for path in sorted(FIXTURES.glob("invalid-v2-*.json")):
        with pytest.raises(ValidationError, match=""):
            SourceEvidenceSchema.model_validate(json.loads(path.read_text()))


def test_source_evidence_v1_remains_readable():
    old = load("valid-v1.json")
    assert SourceEvidenceSchema.model_validate(old).model_dump(exclude_unset=True) == old
