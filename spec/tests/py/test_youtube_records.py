import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from gen.py.approved_video_schema import ApprovedVideo
from gen.py.manifest_schema import PackageManifest
from gen.py.media_source_schema import MediaSource
from gen.py.service_wall_schema import ServiceWall

SPEC = Path(__file__).resolve().parents[2]


def read(path: str):
    return json.loads((SPEC / path).read_text())


def test_youtube_vocab_is_exact():
    assert read("vocab/service-wall.json")["services"] == {
        "youtube": {
            "block_hours": 24,
            "probe": False,
            "daily_cap_household": 1500,
            "daily_cap_background": 400,
            "daily_cap_images": 5000,
            "daily_cap_stream_ranges": 20000,
            "min_interval_ms": 2000,
            "stop_scope": "exit",
            "cap_scope": "household",
            "exit_share": 0.7,
            "health_window_hours": 24,
            "jobs": {
                "youtube": "person",
                "youtube.save": "background",
                "youtube.check": "background",
            },
            "block_signals": [
                "http_429",
                "captcha",
                "bot_check",
                "sign_in_wall",
                "http_403_fresh_address",
                "three_failures_in_a_row",
            ],
        }
    }


@pytest.mark.parametrize(
    ("path", "model"),
    [
        ("service-wall.alfred.example.json", ServiceWall),
        ("approved-video.astro.example.json", ApprovedVideo),
    ],
)
def test_youtube_records(path, model):
    data = read(f"fixtures/records/{path}")
    assert (
        model.model_validate(data).model_dump(mode="json", exclude_unset=True) == data
    )
    with pytest.raises(ValidationError):
        model.model_validate({**data, "extra": True})


def test_manifest_need_budget():
    base = {
        "id": "test-pkg",
        "version": "0.1.0",
        "kind": "plugin",
        "category": "Info",
        "display": "Test",
        "description": "Test manifest.",
        "author": "MaiPai",
        "license": "AGPL-3.0",
        "platforms": ["home"],
        "min_role": "child",
        "consequential": False,
        "offline": "full",
        "min_app": "0.1.0",
        "tier": 0,
        "incognito": "unaffected",
    }
    need = {
        "kind": "service",
        "id": "youtube",
        "name": "YouTube",
        "purpose": "video",
        "required": False,
    }
    assert PackageManifest.model_validate({**base, "needs": [need]})
    assert PackageManifest.model_validate(
        {
            **base,
            "needs": [
                {
                    **need,
                    "budget": {
                        "foreground_per_day": 1,
                        "background_per_day": 2,
                        "min_interval_ms": 3,
                    },
                }
            ],
        }
    )
    for budget in [
        {"foreground_per_day": 1},
        {
            "foreground_per_day": 1,
            "background_per_day": 2,
            "min_interval_ms": 3,
            "extra": 4,
        },
    ]:
        with pytest.raises(ValidationError):
            PackageManifest.model_validate(
                {**base, "needs": [{**need, "budget": budget}]}
            )


def test_media_source_kinds():
    source = {
        "id": "msrc-alfred1",
        "kind": "channel",
        "scope": "household",
        "label": "Channel",
        "created_at": "2027-01-01T00:00:00Z",
        "hlc": "1:0:node0001",
        "provenance": "person-alfred",
    }
    assert MediaSource.model_validate(source).kind == "channel"
    source["kind"] = "link"
    assert MediaSource.model_validate(source).kind == "link"


def test_youtube_settings_defaults():
    keys = {item["key"]: item for item in read("settings/keys.json")}
    assert keys["youtube.restriction"]["band_default"] == {
        "child": "approved",
        "teen": "strict",
        "adult": "unfiltered",
    }
    assert keys["youtube.allow_unrated"]["band_default"] == {
        "child": False,
        "teen": False,
        "adult": True,
    }
    for key in (
        "youtube.person_sponsorblock",
        "youtube.person_dearrow",
        "youtube.person_dislikes",
    ):
        assert keys[key]["band_default"] == {
            "child": False,
            "teen": True,
            "adult": True,
        }
