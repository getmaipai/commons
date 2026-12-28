"""Round-trips every fixture in spec/fixtures/records/ through its generated
Pydantic model. This is the Python half of the proof required by platform
plan 3: "home's check.sh round-trips every fixture in spec/fixtures/ through
both generated model sets." The TS half is spec/tests/ts/fixtures.test.ts.
"""

import json
from pathlib import Path

import pytest
from _standards import load_standards_module
from pydantic import ValidationError

from gen.py.alarm_schema import Alarm
from gen.py.artifact_schema import Artifact
from gen.py.chat_folder_schema import ChatFolder
from gen.py.content_ceiling_schema import ContentCeiling
from gen.py.conversation_schema import Conversation
from gen.py.conversation_turn_schema import ConversationTurn
from gen.py.device_command_schema import DeviceCommand
from gen.py.device_schema import Device
from gen.py.entity_schema import Entity
from gen.py.feed_schema import Feed
from gen.py.file_schema import File
from gen.py.grant_schema import Grant
from gen.py.hosted_robot_schema import HostedRobot
from gen.py.issue_schema import Issue
from gen.py.list_schema import List
from gen.py.made_album_schema import MadeAlbum
from gen.py.made_artist_schema import MadeArtist
from gen.py.manifest_schema import PackageManifest
from gen.py.media_collection_schema import MediaCollection
from gen.py.media_item_schema import MediaItem
from gen.py.media_progress_schema import MediaProgress
from gen.py.media_source_schema import MediaSource
from gen.py.memory_record_schema import MemoryRecord
from gen.py.model_capabilities_schema import ModelCapabilities
from gen.py.news_item_schema import NewsItem
from gen.py.news_story_schema import NewsStory
from gen.py.offline_manifest_schema import OfflineManifest
from gen.py.open_question_schema import OpenQuestion
from gen.py.page_context_schema import PageContext
from gen.py.person_schema import Person
from gen.py.project_schema import ProjectPlan
from gen.py.quick_action_schema import QuickAction
from gen.py.quick_timer_schema import QuickTimer
from gen.py.relationship_schema import Relationship
from gen.py.reply_constraint_schema import ReplyConstraint
from gen.py.reply_feedback_schema import ReplyFeedback
from gen.py.reply_plan_schema import ReplyPlan
from gen.py.result_schema import PluginResult
from gen.py.robot_asset_manifest_schema import RobotAssetManifest
from gen.py.robot_channel_frame_schema import RobotChannelFrame
from gen.py.robot_offer_schema import RobotOffer
from gen.py.robot_pulse_schema import RobotPulse
from gen.py.robot_state_schema import RobotState
from gen.py.safety_result_schema import SafetyResult
from gen.py.setting_value_schema import SettingValue
from gen.py.settings_key_schema import SettingsKey
from gen.py.share_schema import Share
from gen.py.show_format_schema import ShowFormat
from gen.py.song_style_schema import SongStyle
from gen.py.source_schema import Source
from gen.py.stack_fit_plan_schema import StackFitPlan
from gen.py.subject_ref_schema import Household, Unresolved, World
from gen.py.synth_schema import Synth
from gen.py.turn_artifact_schema import TurnArtifact
from gen.py.turn_composer_schema import TurnComposer
from gen.py.turn_signal_schema import TurnSignal
from gen.py.world_place_schema import WorldPlace

# ErrorEntry is standards-owned (std-v0.2.0), not generated here; loaded
# from the sibling .github checkout the same way spec/schemas/manifest
# .schema.json imports PrivacyRow by $ref. See tests/py/_standards.py for
# why this isn't a plain "from gen.py..." import.
ErrorEntry = load_standards_module("error_entry_schema").ErrorEntry

SPEC_DIR = Path(__file__).resolve().parents[2]
FIXTURES_DIR = SPEC_DIR / "fixtures" / "records"
ASSETS_FILE = SPEC_DIR / "assets" / "robot-assets.json"


def load_fixture(name: str) -> dict:
    return json.loads((FIXTURES_DIR / name).read_text())


def test_talent_record_fixtures_round_trip():
    for name, model in [
        ("synth.example.json", Synth),
        ("show-format.example.json", ShowFormat),
    ]:
        data = load_fixture(name)
        assert (
            model.model_validate(data).model_dump(mode="json", exclude_unset=True)
            == data
        )


def test_person_fixture():
    Person.model_validate(load_fixture("person.example.json"))


def test_setting_value_fixture():
    SettingValue.model_validate(load_fixture("setting-value.example.json"))


@pytest.mark.parametrize(
    ("name", "model"),
    [
        ("alarm.example.json", Alarm),
        ("world-place.example.json", WorldPlace),
        ("quick-timer.example.json", QuickTimer),
    ],
)
def test_clock_record_fixtures_round_trip(name, model):
    data = load_fixture(name)
    assert (
        model.model_validate(data).model_dump(mode="json", exclude_unset=True) == data
    )


@pytest.mark.parametrize(
    ("name", "model"),
    [
        ("alarm.invalid.example.json", Alarm),
        ("world-place.invalid.example.json", WorldPlace),
        ("quick-timer.invalid.example.json", QuickTimer),
    ],
)
def test_clock_record_invalid_examples_are_rejected(name, model):
    with pytest.raises(ValidationError):
        model.model_validate(load_fixture(name))


@pytest.mark.parametrize(
    ("name", "model"),
    [
        ("song-style.example.json", SongStyle),
        ("made-artist.example.json", MadeArtist),
        ("made-album.example.json", MadeAlbum),
    ],
)
def test_music_record_fixtures_round_trip(name, model):
    data = load_fixture(name)
    assert (
        model.model_validate(data).model_dump(mode="json", exclude_unset=True) == data
    )


def test_music_records_refuse_a_seed_with_two_ids():
    data = load_fixture("song-style.example.json")
    data["seed"] = {"file_id": "file-m4de0001", "media_id": "media-tr4ck001"}
    with pytest.raises(ValidationError):
        SongStyle.model_validate(data)


def test_clock_record_person_is_required():
    for name, model in [
        ("alarm.example.json", Alarm),
        ("world-place.example.json", WorldPlace),
        ("quick-timer.example.json", QuickTimer),
    ]:
        data = load_fixture(name)
        del data["person"]
        with pytest.raises(ValidationError):
            model.model_validate(data)


def test_settings_key_fixture():
    SettingsKey.model_validate(load_fixture("settings-key.example.json"))


@pytest.mark.parametrize(
    ("name", "model"),
    [
        ("feed.example.json", Feed),
        ("news-item.example.json", NewsItem),
        ("news-story.example.json", NewsStory),
        ("feed.news-app.example.json", Feed),
        ("news-item.news-app.example.json", NewsItem),
        ("news-story.news-app.example.json", NewsStory),
    ],
)
def test_knowledge_search_record_fixtures_round_trip(name, model):
    data = load_fixture(name)
    assert (
        model.model_validate(data).model_dump(mode="json", exclude_unset=True) == data
    )


@pytest.mark.parametrize(
    ("name", "model"),
    [
        ("media-item.video.example.json", MediaItem),
        ("media-item.episode.example.json", MediaItem),
        ("media-item.track-explicit.example.json", MediaItem),
        ("media-item.track-musicbrainz.example.json", MediaItem),
        ("media-item.lyrics-locked.example.json", MediaItem),
        ("media-item.lyrics-words.example.json", MediaItem),
        ("media-item.podcast-stream.example.json", MediaItem),
        ("media-item.book.example.json", MediaItem),
        ("media-item.audiobook.example.json", MediaItem),
        ("media-item.audiobook-chapter.example.json", MediaItem),
        ("media-source.root.example.json", MediaSource),
        ("media-source.feed.example.json", MediaSource),
        ("media-source.channel.example.json", MediaSource),
        ("media-source.station.example.json", MediaSource),
        ("media-progress.seconds.example.json", MediaProgress),
        ("media-progress.book.example.json", MediaProgress),
        ("media-collection.queue.example.json", MediaCollection),
        ("media-collection.watchlist.example.json", MediaCollection),
        ("media-collection.filter.example.json", MediaCollection),
        ("media-collection.playlist-video-shared.example.json", MediaCollection),
        ("media-collection.playlist-legacy.example.json", MediaCollection),
        ("offline-manifest.album.example.json", OfflineManifest),
        ("feed.podcast.example.json", Feed),
    ],
)
def test_media_record_fixtures_round_trip(name, model):
    """MEDIA-SPEC-01: the media records round-trip through Pydantic."""
    data = load_fixture(name)
    assert (
        model.model_validate(data).model_dump(mode="json", exclude_unset=True) == data
    )


@pytest.mark.parametrize(
    "name",
    [
        "media-item.invalid-lyrics-source.example.json",
        "media-item.invalid-lyrics-empty-text.example.json",
        "media-item.invalid-lyrics-timestamp.example.json",
        "media-item.invalid-lyrics-extra-field.example.json",
        "media-item.invalid-locked-field.example.json",
        "media-item.invalid-locked-duplicate.example.json",
    ],
)
def test_media_item_invalid_lyrics_and_locks(name):
    from pydantic import ValidationError

    with pytest.raises(ValidationError):
        MediaItem.model_validate(load_fixture(name))


def test_source_reference_snapshot_attribution():
    parsed = Source.model_validate(load_fixture("source.reference.example.json"))
    assert parsed.kind == "reference"
    assert parsed.snapshot_date.isoformat() == "2026-09-14"
    assert parsed.licence == "cc-by-sa-4.0"
    assert parsed.local_path == "/api/reference/wikipedia/A/Sourdough"


@pytest.mark.parametrize("kind", ["person", "pet", "place"])
def test_entity_fixtures(kind: str):
    Entity.model_validate(load_fixture(f"entity.{kind}.example.json"))


@pytest.mark.parametrize(
    "name",
    [
        "chat-folder.example.json",
        "chat-folder.parent-made.example.json",
        "chat-folder.project.example.json",
    ],
)
def test_chat_folder_fixtures(name: str):
    ChatFolder.model_validate(load_fixture(name))


def test_chat_folder_refuses_empty_name_and_unknown_field():
    folder = load_fixture("chat-folder.example.json")
    with pytest.raises(ValidationError):
        ChatFolder.model_validate({**folder, "name": ""})
    with pytest.raises(ValidationError):
        ChatFolder.model_validate({**folder, "not_a_field": "be brief"})


def test_chat_folder_new_fields_refuse_bad_values():
    folder = load_fixture("chat-folder.project.example.json")
    for bad in (
        {"color": "#ff0000"},
        {"icon": "Folder Icon"},
        {"description": "x" * 501},
        {"instructions": "x" * 1501},
        {"memory_mode": "everything"},
        {"shares": [{"person": "person-d4e5f6", "role": "owner"}]},
    ):
        with pytest.raises(ValidationError):
            ChatFolder.model_validate({**folder, **bad})


def test_old_chat_folder_reads_with_defaults():
    folder = ChatFolder.model_validate(load_fixture("chat-folder.example.json"))
    assert folder.color == "neutral"
    assert folder.memory_mode == "shared"
    assert folder.shares == []


def test_conversation_in_folder_fixture():
    conv = Conversation.model_validate(
        load_fixture("conversation.in-folder.example.json")
    )
    assert conv.folder_id == "folder-a1b2c3"


@pytest.mark.parametrize("kind", ["shopping", "todo", "custom"])
def test_list_fixtures(kind: str):
    List.model_validate(load_fixture(f"list.{kind}.example.json"))


# Three relationship fixtures, one per case the two-axis design exists
# for: a former job (valid_to set), an estranged daughter (valid_to null,
# status estranged), and an unconfirmed inference.
@pytest.mark.parametrize("kind", ["stated", "estranged", "inferred", "called"])
def test_relationship_fixtures(kind: str):
    Relationship.model_validate(load_fixture(f"relationship.{kind}.example.json"))


def test_grant_fixture():
    Grant.model_validate(load_fixture("grant.example.json"))


def test_issue_fixture():
    Issue.model_validate(load_fixture("issue.example.json"))


def test_device_fixture():
    Device.model_validate(load_fixture("device.example.json"))


@pytest.mark.parametrize(
    "kind", ["reachy-mini", "reachy-mini-eyes", "maipai-build", "stackchan"]
)
def test_robot_device_fixture(kind):
    Device.model_validate(load_fixture(f"device.robot-{kind}.example.json"))


def test_stackchan_capabilities_match_vocabulary_in_order():
    fixture = load_fixture("device.robot-stackchan.example.json")
    vocabulary = json.loads((SPEC_DIR / "vocab" / "capabilities.json").read_text())
    assert fixture["capabilities"] == [
        "lease",
        "estop",
        "head_pan_tilt",
        "light_ring",
        "speaker",
        "camera",
        "battery_readout",
        "speech_pod",
    ]
    assert set(fixture["capabilities"]).issubset(vocabulary["capabilities"])


def test_reachy_eye_capability_is_only_on_the_fitted_fixture():
    plain = load_fixture("device.robot-reachy-mini.example.json")
    fitted = load_fixture("device.robot-reachy-mini-eyes.example.json")
    assert "eyes" not in plain["capabilities"]
    assert "eyes" in fitted["capabilities"]
    assert set(plain["capabilities"]) | {"eyes"} == set(fitted["capabilities"])


def test_device_command_fixtures_cover_every_kind_and_reject_mismatch():
    commands = load_fixture("device-command.kinds.example.json")
    # 31 kinds; notify appears twice (the text form and the waiting form).
    assert len(commands) == 32
    assert len({command["kind"] for command in commands}) == 31
    for command in commands:
        DeviceCommand.model_validate(command)
    invalid = {**commands[0], "kind": "capture_request"}
    with pytest.raises(ValidationError):
        DeviceCommand.model_validate(invalid)
    with pytest.raises(ValidationError):
        DeviceCommand.model_validate(
            load_fixture("device-command.notify-waiting-with-text.invalid.example.json")
        )
    listen_song = next(
        command for command in commands if command["kind"] == "listen_song"
    )
    assert listen_song["payload"] == {"request_id": "name-that-tune-01", "seconds": 10}
    for payload in (
        {},
        {"request_id": ""},
        {"request_id": "x" * 65},
        {"request_id": "valid", "seconds": 4},
        {"request_id": "valid", "seconds": 16},
        {"request_id": "valid", "seconds": 5.5},
        {"request_id": "valid", "extra": True},
    ):
        with pytest.raises(ValidationError):
            DeviceCommand.model_validate({**listen_song, "payload": payload})
    DeviceCommand.model_validate({**listen_song, "payload": {"request_id": "valid"}})
    wifi_add = next(command for command in commands if command["kind"] == "wifi_add")
    assert wifi_add["payload"] == {
        "ssid": "Example Home",
        "password": "example-password",
    }
    for payload in (
        {},
        {"ssid": "", "password": "password"},
        {"ssid": "x" * 33, "password": "password"},
        {"ssid": "valid", "password": "x" * 64},
        {"ssid": "valid", "password": "password", "extra": True},
        {"ssid": 5, "password": "password"},
        {"ssid": "valid", "password": 5},
    ):
        with pytest.raises(ValidationError):
            DeviceCommand.model_validate({**wifi_add, "payload": payload})
    DeviceCommand.model_validate(
        {**wifi_add, "payload": {"ssid": "valid", "password": ""}}
    )
    wifi_forget = next(
        command for command in commands if command["kind"] == "wifi_forget"
    )
    assert wifi_forget["payload"] == {"ssid": "Example Home"}
    for payload in (
        {},
        {"ssid": ""},
        {"ssid": "x" * 33},
        {"ssid": 5},
        {"ssid": "valid", "extra": True},
    ):
        with pytest.raises(ValidationError):
            DeviceCommand.model_validate({**wifi_forget, "payload": payload})
    wifi_use = next(command for command in commands if command["kind"] == "wifi_use")
    assert wifi_use["payload"] == {"ssid": "Example Hotspot"}
    for payload in (
        {},
        {"ssid": ""},
        {"ssid": "x" * 33},
        {"ssid": 5},
        {"ssid": "valid", "extra": True},
    ):
        with pytest.raises(ValidationError):
            DeviceCommand.model_validate({**wifi_use, "payload": payload})
    prefer_tailnet = next(
        command for command in commands if command["kind"] == "prefer_tailnet"
    )
    assert prefer_tailnet["payload"] == {"minutes": 10}
    for payload in (
        {},
        {"minutes": -1},
        {"minutes": 121},
        {"minutes": 1.5},
        {"minutes": 5, "extra": True},
    ):
        with pytest.raises(ValidationError):
            DeviceCommand.model_validate({**prefer_tailnet, "payload": payload})
    DeviceCommand.model_validate({**prefer_tailnet, "payload": {"minutes": 0}})
    song_title = next(
        command for command in commands if command["kind"] == "song_title"
    )
    assert song_title["payload"] == {"text": "Take Five - Dave Brubeck"}
    for payload in ({}, {"text": "x" * 81}, {"text": 5}, {"text": "ok", "extra": True}):
        with pytest.raises(ValidationError):
            DeviceCommand.model_validate({**song_title, "payload": payload})
    DeviceCommand.model_validate({**song_title, "payload": {"text": ""}})
    offer = next(command for command in commands if command["kind"] == "offer")
    assert "text" not in offer["payload"]
    with pytest.raises(ValidationError):
        DeviceCommand.model_validate(
            {**offer, "payload": {**offer["payload"], "text": "prepared content"}}
        )


def test_motor_reboot_command_and_offer_shapes():
    # Pydantic does not enforce uniqueItems; the TS test and the JSON Schema do.
    commands = load_fixture("device-command.kinds.example.json")
    reboot = next(c for c in commands if c["kind"] == "motor_reboot")
    assert reboot["payload"] == {"motors": ["stewart_3"]}
    for payload in (
        {},
        {"motors": []},
        {"motors": [""]},
        {"motors": "a"},
        {"motors": ["a"], "force": True},
    ):
        with pytest.raises(ValidationError):
            DeviceCommand.model_validate({**reboot, "payload": payload})
    offer = RobotState.model_validate(
        load_fixture("robot-state.motor-reboot-offer.example.json")
    )
    assert offer.motors_reboot_offer == ["stewart_3"]
    base = load_fixture("robot-state.motor-reboot-offer.example.json")
    assert RobotState.model_validate({**base, "motors_reboot_offer": []})
    for bad in ("stewart_3", [""]):
        with pytest.raises(ValidationError):
            RobotState.model_validate({**base, "motors_reboot_offer": bad})
    degraded = load_fixture("robot-state.degraded.example.json")
    assert RobotState.model_validate(degraded).motors_reboot_offer is None


def test_robot_channel_frames_and_voice_only_answers():
    frames = load_fixture("robot-channel-frame.kinds.example.json")
    assert len(frames) == 4
    for frame in frames:
        RobotChannelFrame.model_validate(frame)
    with pytest.raises(ValidationError):
        RobotChannelFrame.model_validate(
            load_fixture("robot-channel-frame.gesture-answer.invalid.example.json")
        )


def test_robot_pulse_fixtures():
    for name in ("full", "keepalive", "on-side", "last-gasp"):
        RobotPulse.model_validate(load_fixture(f"robot-pulse.{name}.example.json"))
    with pytest.raises(ValidationError):
        RobotPulse.model_validate(
            load_fixture("robot-pulse.coordinates-invalid.example.json")
        )


def test_robot_offer_fixture():
    RobotOffer.model_validate(load_fixture("robot-offer.example.json"))
    RobotOffer.model_validate(load_fixture("robot-offer.cue.example.json"))


def test_sound_events_vocabulary_is_closed_and_ordered():
    vocab = json.loads(
        (
            Path(__file__).resolve().parents[2] / "vocab" / "sound-events.json"
        ).read_text()
    )
    assert [row["id"] for row in vocab["classes"]] == [
        "smoke_alarm",
        "siren",
        "glass_breaking",
        "doorbell",
        "door_knock",
        "dog_barking",
        "cat",
        "baby_crying",
        "shouting",
        "water_running",
        "appliance_beep",
        "music_tv",
    ]
    assert vocab["debounce_seconds"] == {"E": 10, "N": 60, "A": 60}


def test_robot_asset_pins_have_checksums_licences_and_no_moves_or_firmware():
    pins = json.loads(ASSETS_FILE.read_text())
    assert len(pins) == 7
    for row in pins:
        pin = RobotAssetManifest.model_validate(row)
        assert len(pin.sha256) == 64
        assert pin.licence.strip()
        assert pin.kind != "moves"
        assert "firmware" not in f"{pin.id} {pin.file} {pin.source_url}".lower()


def test_safety_alarm_notification_declaration():
    manifest = PackageManifest.model_validate(load_fixture("manifest.example.json"))
    alarm = next(item for item in manifest.notifications if item.id == "safety.alarm")
    assert alarm.level == "immediate"
    assert alarm.configurable is False
    assert alarm.audience == "household"
    assert alarm.actions == ["acknowledge", "quiet_here", "false_alarm"]


@pytest.mark.parametrize(
    "kind",
    [
        "starting",
        "idle",
        "listening",
        "thinking",
        "speaking",
        "reconnecting",
        "sleeping",
        "unknown-battery",
        "minimal",
        "held",
        "resting",
        "degraded",
        "motor-reboot-offer",
        "clock-synced",
        "clock-unsynced",
    ],
)
def test_robot_state_fixtures(kind: str):
    RobotState.model_validate(load_fixture(f"robot-state.{kind}.example.json"))


def test_robot_state_motor_and_thermal_keys():
    degraded = RobotState.model_validate(
        load_fixture("robot-state.degraded.example.json")
    )
    assert degraded.motors_latched == ["body_yaw"]
    assert degraded.motors_stuck is True
    assert degraded.thermal.level == "gestures_suspended"
    minimal = RobotState.model_validate(
        load_fixture("robot-state.minimal.example.json")
    )
    assert minimal.thermal is None
    base = load_fixture("robot-state.degraded.example.json")
    for bad in (
        {**base, "motors_latched": "body_yaw"},
        {**base, "thermal": {**base["thermal"], "level": "melting"}},
        {**base, "thermal": {"level": "nominal"}},
    ):
        with pytest.raises(ValidationError):
            RobotState.model_validate(bad)


def test_robot_state_activity_rejects_unlisted_value():
    body = {**load_fixture("robot-state.idle.example.json"), "activity": "napping"}
    with pytest.raises(ValidationError):
        RobotState.model_validate(body)


def test_robot_state_app_version_present_null_and_omitted():
    present = RobotState.model_validate(load_fixture("robot-state.idle.example.json"))
    null = RobotState.model_validate(
        load_fixture("robot-state.unknown-battery.example.json")
    )
    omitted = RobotState.model_validate(
        load_fixture("robot-state.minimal.example.json")
    )
    assert present.app_version == "0.4.2"
    assert present.watch_level == "presence"
    assert null.app_version is None
    assert omitted.app_version is None


def test_robot_state_app_version_rejects_wrong_type():
    body = {**load_fixture("robot-state.idle.example.json"), "app_version": 4}
    with pytest.raises(ValidationError):
        RobotState.model_validate(body)


def test_robot_state_clock_synced_is_optional_and_boolean():
    assert (
        RobotState.model_validate(
            load_fixture("robot-state.clock-synced.example.json")
        ).clock_synced
        is True
    )
    assert (
        RobotState.model_validate(
            load_fixture("robot-state.clock-unsynced.example.json")
        ).clock_synced
        is False
    )
    assert (
        RobotState.model_validate(
            load_fixture("robot-state.minimal.example.json")
        ).clock_synced
        is None
    )
    with pytest.raises(ValidationError):
        RobotState.model_validate(
            load_fixture("robot-state.clock-synced-invalid.example.json")
        )


def test_robot_state_motion_and_put_down_count():
    held = RobotState.model_validate(load_fixture("robot-state.held.example.json"))
    resting = RobotState.model_validate(
        load_fixture("robot-state.resting.example.json")
    )
    bare = RobotState.model_validate(load_fixture("robot-state.minimal.example.json"))
    idle = load_fixture("robot-state.idle.example.json")
    assert held.motion == "held" and held.put_down_count == 0
    assert resting.motion == "resting" and resting.put_down_count == 3
    assert bare.motion is None and bare.put_down_count is None
    assert RobotState.model_validate({**idle, "motion": None}).motion is None
    for bad in (
        {"motion": "flying"},
        {"put_down_count": None},
        {"put_down_count": -1},
        {"put_down_count": 1.5},
        {"unexpected": True},
    ):
        with pytest.raises(ValidationError):
            RobotState.model_validate({**idle, **bad})


@pytest.mark.parametrize("value", ["held", "resting", "carried"])
def test_robot_state_activity_gains_no_motion_value(value: str):
    body = {**load_fixture("robot-state.idle.example.json"), "activity": value}
    with pytest.raises(ValidationError):
        RobotState.model_validate(body)


@pytest.mark.parametrize("kind", ["yes", "slow", "no", "unknown", "multi-role"])
def test_stack_fit_plan_fixtures(kind: str):
    StackFitPlan.model_validate(load_fixture(f"stack-fit-plan.{kind}.example.json"))


def test_stack_fit_plan_rejects_inconsistent_figure_shapes():
    body = load_fixture("stack-fit-plan.yes.example.json")
    body["total"] = {"low": 1, "high": None, "source": "unknown", "as_of": "2026-09-30"}
    with pytest.raises(ValidationError):
        StackFitPlan.model_validate(body)
    body = load_fixture("stack-fit-plan.yes.example.json")
    body["total"] = {
        "low": None,
        "high": 2,
        "source": "estimated",
        "as_of": "2026-09-30",
    }
    with pytest.raises(ValidationError):
        StackFitPlan.model_validate(body)


def test_conversation_fixture():
    Conversation.model_validate(load_fixture("conversation.example.json"))
    Conversation.model_validate(
        load_fixture("conversation.device-id-device.example.json")
    )
    Conversation.model_validate(
        load_fixture("conversation.device-id-null.example.json")
    )
    with pytest.raises(ValidationError):
        Conversation.model_validate(
            load_fixture("conversation.device-id-invalid.invalid.example.json")
        )


def test_temporary_conversation_fixture():
    Conversation.model_validate(load_fixture("conversation.temporary.example.json"))
    side = Conversation.model_validate(load_fixture("conversation.side.example.json"))
    assert side.placement == "side"


def test_source_fixture():
    Source.model_validate(load_fixture("source.example.json"))


def test_source_archive_fixture():
    Source.model_validate(load_fixture("source.archive.example.json"))


@pytest.mark.parametrize(
    "kind",
    [
        "memory",
        "memory-legacy",
        "entity",
        "episode",
        "in-project",
        "device-id-device",
        "device-id-null",
        "instruction",
        "commitment",
        "created-by-person",
        "created-by-null",
        "evidence-present",
    ],
)
def test_memory_record_fixtures(kind):
    MemoryRecord.model_validate(load_fixture(f"memory-record.{kind}.example.json"))


def test_memory_record_rejects_invalid_device_id():
    with pytest.raises(ValidationError):
        MemoryRecord.model_validate(
            load_fixture("memory-record.device-id-invalid.invalid.example.json")
        )


def test_memory_record_rejects_invalid_evidence():
    with pytest.raises(ValidationError):
        MemoryRecord.model_validate(
            load_fixture("memory-record.evidence-invalid.invalid.example.json")
        )


def test_memory_record_rejects_invalid_created_by():
    with pytest.raises(ValidationError):
        MemoryRecord.model_validate(
            load_fixture("memory-record.created-by-invalid.invalid.example.json")
        )


def test_manifest_fixture():
    PackageManifest.model_validate(load_fixture("manifest.example.json"))


@pytest.mark.parametrize(
    "path", sorted((SPEC_DIR / "fixtures" / "manifest-needs").glob("*.json"))
)
def test_manifest_needs_fixtures(path: Path):
    value = json.loads(path.read_text())
    if path.name.startswith("valid-"):
        PackageManifest.model_validate(value)
    else:
        with pytest.raises(ValidationError):
            PackageManifest.model_validate(value)


@pytest.mark.parametrize(
    "path", sorted((SPEC_DIR / "fixtures" / "status-event").glob("*.json"))
)
def test_status_event_fixtures(path: Path):
    from gen.py.status_event_schema import StatusEvent

    value = json.loads(path.read_text())
    if path.name.startswith("valid-"):
        StatusEvent.model_validate(value)
    else:
        with pytest.raises(ValidationError):
            StatusEvent.model_validate(value)


def test_manifest_companion_style_adapter_fixture():
    PackageManifest.model_validate(
        load_fixture("manifest.companion-style-adapter.example.json")
    )


def test_manifest_reference_fixture():
    PackageManifest.model_validate(load_fixture("manifest.reference.example.json"))


def test_manifest_project_fixture():
    PackageManifest.model_validate(load_fixture("manifest.project.example.json"))


# project-plan.example.json is a project-kind package's own plan.json body
# (PROJECT-PKGTYPE-01, home docs/BACKLOG.md), not yet part of a running
# Project record. Unlike the TS side, datamodel-codegen already hoists every
# $defs entry (ProjectPlan included) into its own class, so no workaround
# like Project.shape.plan is needed here.
def test_project_plan_fixture():
    ProjectPlan.model_validate(load_fixture("project-plan.example.json"))


def test_safety_result_fixture():
    SafetyResult.model_validate(load_fixture("safety-result.example.json"))


@pytest.mark.parametrize("band", ["child", "teen", "adult"])
def test_content_ceiling_fixtures(band: str):
    ContentCeiling.model_validate(load_fixture(f"content-ceiling.{band}.example.json"))


def test_content_ceiling_floor_is_identical_across_every_band():
    floors = [
        load_fixture(f"content-ceiling.{band}.example.json")["floor"]
        for band in ("child", "teen", "adult")
    ]
    assert floors[0] == floors[1] == floors[2]


def test_error_catalogue_entries():
    entries = json.loads((SPEC_DIR / "errors" / "errors.json").read_text())
    assert len(entries) > 0
    for entry in entries:
        ErrorEntry.model_validate(entry)


@pytest.mark.parametrize(
    "kind",
    [
        "chat",
        "image",
        "mlx-serve",
        "sherpa-onnx-node",
        "pocket-tts",
        "judge-role",
        "rerank-role",
        "music-role",
        "background-turns",
        "vision-role",
        "vision-chat",
    ],
)
def test_model_capabilities_fixtures(kind):
    ModelCapabilities.model_validate(
        load_fixture(f"model-capabilities.{kind}.example.json")
    )


def test_model_capabilities_background_turns_default_false():
    on = ModelCapabilities.model_validate(
        load_fixture("model-capabilities.background-turns.example.json")
    )
    absent = ModelCapabilities.model_validate(
        load_fixture("model-capabilities.chat.example.json")
    )
    assert on.turn_budget.background_turns is True
    assert absent.turn_budget.background_turns is False


def test_model_capabilities_background_turns_must_be_boolean():
    bad = load_fixture("model-capabilities.background-turns.example.json")
    bad["turn_budget"]["background_turns"] = "sometimes"
    with pytest.raises(ValidationError):
        ModelCapabilities.model_validate(bad)


def test_model_capabilities_background_turns_rejects_null():
    bad = load_fixture("model-capabilities.background-turns.example.json")
    bad["turn_budget"]["background_turns"] = None
    with pytest.raises(ValidationError):
        ModelCapabilities.model_validate(bad)


def test_model_capabilities_unknown_engine_is_rejected():
    bad = load_fixture("model-capabilities.chat.example.json")
    bad["engine"] = "unknown-engine"
    with pytest.raises(ValidationError):
        ModelCapabilities.model_validate(bad)


def test_model_capabilities_unknown_role_is_rejected():
    bad = load_fixture("model-capabilities.chat.example.json")
    bad["role"] = "nonsense"
    with pytest.raises(ValidationError):
        ModelCapabilities.model_validate(bad)


def test_model_capabilities_vision_declares_image_input_with_projector():
    record = ModelCapabilities.model_validate(
        load_fixture("model-capabilities.vision-role.example.json")
    )
    assert record.image_input.projector.file == "mmproj-Qwen3VL-4B-Instruct-Q8_0.gguf"


def test_model_capabilities_image_input_without_projector_is_rejected():
    bad = load_fixture("model-capabilities.vision-role.example.json")
    bad["image_input"] = {}
    with pytest.raises(ValidationError):
        ModelCapabilities.model_validate(bad)


def test_model_capabilities_projector_without_checksum_is_rejected():
    bad = load_fixture("model-capabilities.vision-role.example.json")
    del bad["image_input"]["projector"]["download"]["sha256"]
    with pytest.raises(ValidationError):
        ModelCapabilities.model_validate(bad)


def test_model_capabilities_text_only_model_has_no_image_input():
    record = ModelCapabilities.model_validate(
        load_fixture("model-capabilities.chat.example.json")
    )
    assert record.image_input is None


def test_model_capabilities_chat_footprints_fixture():
    ModelCapabilities.model_validate(
        load_fixture("model-capabilities.chat-footprints.example.json")
    )


def test_model_capabilities_footprint_without_hardware_is_rejected():
    with pytest.raises(ValidationError):
        ModelCapabilities.model_validate(
            load_fixture("model-capabilities.invalid-footprint-no-hardware.json")
        )


def test_model_capabilities_footprint_unknown_kv_cache_type_is_rejected():
    with pytest.raises(ValidationError):
        ModelCapabilities.model_validate(
            load_fixture("model-capabilities.invalid-footprint-kv-cache-type.json")
        )


def test_turn_signal_fixture():
    TurnSignal.model_validate(load_fixture("turn-signal.example.json"))


def test_turn_signal_computed_fixture():
    TurnSignal.model_validate(load_fixture("turn-signal.computed.example.json"))


def test_file_fixture():
    File.model_validate(load_fixture("file.example.json"))


def test_file_made_audio_fixture():
    from gen.py.generation_provenance_schema import GenerationProvenance

    GenerationProvenance.model_validate(
        load_fixture("generation-provenance.example.json")
    )
    f = File.model_validate(load_fixture("file.made-audio.example.json"))
    assert f.provenance.generation.task == "repaint"
    for bad in (
        "generation-provenance.invalid-task.example.json",
        "generation-provenance.invalid-no-commercial-use.example.json",
    ):
        with pytest.raises(ValidationError):
            GenerationProvenance.model_validate(load_fixture(bad))


def test_file_made_image_fixture():
    File.model_validate(load_fixture("file.made-image.example.json"))


def test_file_library_envelope_fixtures():
    f = File.model_validate(load_fixture("file.library-envelope.example.json"))
    assert f.name == "Otters in a kitchen"
    assert f.audience == "all-ages"
    assert f.deleted_at is not None and f.trash_until is not None
    a = File.model_validate(load_fixture("file.adult-only.example.json"))
    assert a.audience == "adult-only"
    assert a.deleted_at is None and a.trash_until is None
    plain = File.model_validate(load_fixture("file.example.json"))
    assert plain.name is None and plain.audience is None
    assert plain.deleted_at is None and plain.trash_until is None
    with pytest.raises(ValidationError):
        File.model_validate(load_fixture("file.invalid-audience.example.json"))


def test_share_fixture():
    Share.model_validate(load_fixture("share.example.json"))


def test_reply_plan_fixture():
    ReplyPlan.model_validate(load_fixture("reply-plan.example.json"))


def test_reply_plan_capture_move_is_optional_additive_and_closed():
    base = load_fixture("reply-plan.example.json")
    assert "capture" not in base["moves"]
    child = ReplyPlan.model_validate(load_fixture("reply-plan.capture.example.json"))
    assert child.moves.capture == "allowed"
    for state in ("required", "allowed", "forbidden"):
        plan = {**base, "moves": {**base["moves"], "capture": state}}
        assert ReplyPlan.model_validate(plan).moves.capture == state
    with pytest.raises(ValidationError):
        ReplyPlan.model_validate(
            {**base, "moves": {**base["moves"], "capture": "maybe"}}
        )
    with pytest.raises(ValidationError):
        ReplyPlan.model_validate(
            {**base, "moves": {**base["moves"], "record": "allowed"}}
        )


# SubjectRef's root is a bare oneOf (no wrapping object), which
# datamodel-codegen collapses away rather than emitting a combined union
# type on the Python side (json-schema-to-zod does emit one for TS - see
# spec/tests/ts/fixtures.test.ts's own SubjectRef.parse() calls). Each
# variant's own generated class round-trips its fixture just as well; this
# is a documented generator asymmetry, not a schema bug (README, "Why two
# generated model sets").
def test_subject_ref_household_fixture():
    Household.model_validate(load_fixture("subject-ref.household.example.json"))


def test_subject_ref_world_fixture():
    World.model_validate(load_fixture("subject-ref.world.example.json"))


def test_subject_ref_world_with_entity_id_is_rejected():
    bad = {**load_fixture("subject-ref.world.example.json"), "entity_id": "ent-p7q8r9"}
    with pytest.raises(ValidationError):
        World.model_validate(bad)


def test_subject_ref_unresolved_fixture():
    Unresolved.model_validate(load_fixture("subject-ref.unresolved.example.json"))


@pytest.mark.parametrize("kind", ["conversation-turn", "conversation-turn.branch"])
def test_conversation_turn_fixtures(kind):
    ConversationTurn.model_validate(load_fixture(f"{kind}.example.json"))


def test_open_question_fixture():
    OpenQuestion.model_validate(load_fixture("open-question.example.json"))


@pytest.mark.parametrize(
    "kind", ["lookup", "card", "procedure", "comparison", "document"]
)
def test_turn_artifact_fixtures(kind: str):
    TurnArtifact.model_validate(load_fixture(f"turn-artifact.{kind}.example.json"))


def test_reply_constraint_fixture():
    ReplyConstraint.model_validate(load_fixture("reply-constraint.example.json"))


def test_reply_feedback_fixture():
    ReplyFeedback.model_validate(load_fixture("reply-feedback.example.json"))


def test_reply_feedback_reasons_fixture():
    parsed = ReplyFeedback.model_validate(
        load_fixture("reply-feedback.reasons.example.json")
    )
    assert parsed.reasons == ["wrong", "too_long"]
    assert parsed.note == "The opening hours were for the wrong branch."


@pytest.mark.parametrize("kind", ["v1", "v2"])
def test_artifact_fixtures(kind: str):
    Artifact.model_validate(load_fixture(f"artifact.{kind}.example.json"))


def test_artifact_second_version_chains_to_the_first_by_id():
    v1 = load_fixture("artifact.v1.example.json")
    v2 = load_fixture("artifact.v2.example.json")
    assert v2["parent_version"] == v1["id"]


def test_person_missing_required_field_is_rejected():
    bad = load_fixture("person.example.json")
    del bad["role"]
    with pytest.raises(ValidationError):
        Person.model_validate(bad)


def test_person_with_unknown_field_is_rejected():
    bad = {**load_fixture("person.example.json"), "extra": "nope"}
    with pytest.raises(ValidationError):
        Person.model_validate(bad)


def test_robot_hello_setting_fixture():
    SettingsKey.model_validate(load_fixture("settings-key.robot-hello.example.json"))


def test_model_capabilities_vision_chat_declares_no_thinking_mode():
    parsed = ModelCapabilities.model_validate(
        load_fixture("model-capabilities.vision-chat.example.json")
    )
    assert parsed.role == "chat"
    assert parsed.image_input is not None
    assert parsed.thinking_mode == "none"


def test_model_capabilities_model_cutoff_is_optional_date():
    body = load_fixture("model-capabilities.chat.example.json")
    assert ModelCapabilities.model_validate(body).model_cutoff is None
    parsed = ModelCapabilities.model_validate({**body, "model_cutoff": "2024-12-31"})
    assert parsed.model_cutoff.isoformat() == "2024-12-31"
    with pytest.raises(ValidationError):
        ModelCapabilities.model_validate({**body, "model_cutoff": "late 2024"})


def test_model_capabilities_rejects_unknown_thinking_mode():
    bad = {
        **load_fixture("model-capabilities.vision-chat.example.json"),
        "thinking_mode": "sometimes",
    }
    with pytest.raises(ValidationError):
        ModelCapabilities.model_validate(bad)


# GENUI-01: AnswerBlock fixtures and the additive fields that carry blocks.
ANSWER_BLOCK_DIR = FIXTURES_DIR.parent / "answer-block"
V1_KINDS = [
    "spec_sheet",
    "data_table",
    "chart",
    "timeline",
    "todo_list",
    "image_gallery",
    "schedule_card",
    "comparison",
    "weather_card",
    "story_feed",
    "article",
    "media_card",
    "confirmation",
    "countdown",
    "band",
    "album",
    "song_style",
    "email_message",
]


def _answer_block_fixtures(prefix: str) -> list[Path]:
    return sorted(ANSWER_BLOCK_DIR.glob(f"{prefix}-*.json"))


def test_answer_block_has_a_valid_fixture_per_v1_kind():
    names = {p.name for p in _answer_block_fixtures("valid")}
    # One per kind, plus the GENUI-13a fixture that carries `after_paragraph`.
    assert names == {f"valid-{k}.json" for k in V1_KINDS} | {
        "valid-after-paragraph.json",
        "valid-story_feed-section-style.json",
        "valid-weather_card-advice.json",
        "valid-weather_card-moon.json",
        "valid-weather_card-sun-wind.json",
        "valid-weather_card-sun.json",
    }


def test_answer_block_after_paragraph_is_optional_non_negative_integer():
    """GENUI-13a: absent is valid, 0 and a count are valid, -1 and a fraction are not."""
    for kind in V1_KINDS:
        block = json.loads((ANSWER_BLOCK_DIR / f"valid-{kind}.json").read_text())
        assert "after_paragraph" not in block
        PluginResult.model_validate({"blocks": [block]})
        for good in (0, 1, 7):
            PluginResult.model_validate(
                {"blocks": [{**block, "after_paragraph": good}]}
            )
        # (Pydantic's lax mode reads the string "2" as 2 and the generated model lets an optional field be None;
        # the JSON Schema and Zod refuse both, and that is what tests/ts/answer-block.test.ts checks.)
        for bad in (-1, 1.5):
            with pytest.raises(ValidationError):
                PluginResult.model_validate(
                    {"blocks": [{**block, "after_paragraph": bad}]}
                )


@pytest.mark.parametrize("path", _answer_block_fixtures("valid"), ids=lambda p: p.name)
def test_answer_block_valid_fixture(path):
    PluginResult.model_validate({"blocks": [json.loads(path.read_text())]})


@pytest.mark.parametrize(
    "path", _answer_block_fixtures("invalid"), ids=lambda p: p.name
)
def test_answer_block_invalid_fixture(path):
    with pytest.raises(ValidationError):
        PluginResult.model_validate({"blocks": [json.loads(path.read_text())]})


def test_blocks_are_optional_and_additive():
    assert PluginResult.model_validate({"reply": {"text": "hi"}}).blocks == []
    PluginResult.model_validate(load_fixture("plugin-result.blocks.example.json"))
    turn = load_fixture("conversation-turn.blocks.example.json")
    assert len(ConversationTurn.model_validate(turn).blocks) == 2
    older = {k: v for k, v in turn.items() if k != "blocks"}
    assert ConversationTurn.model_validate(older).blocks == []


def test_manifest_returns_blocks():
    manifest = load_fixture("manifest.returns-blocks.example.json")
    assert PackageManifest.model_validate(manifest).returns_blocks == [
        "chart",
        "data_table",
    ]
    with pytest.raises(ValidationError):
        PackageManifest.model_validate({**manifest, "returns_blocks": ["hologram"]})


def test_page_context_fixture_and_invalid_shapes():
    PageContext.model_validate(load_fixture("page-context.example.json"))
    with pytest.raises(ValidationError):
        PageContext.model_validate(
            load_fixture("page-context.unknown-key.invalid.example.json")
        )

    base = {"app_id": "media", "route": "/media"}
    for invalid in (
        {**base, "record_id": "123"},
        {**base, "route": "media"},
        {**base, "app_id": ""},
        {**base, "title": "x" * 201},
    ):
        with pytest.raises(ValidationError):
            PageContext.model_validate(invalid)


def test_turn_composer_fixture_and_invalid_shapes():
    TurnComposer.model_validate(load_fixture("turn-composer.example.json"))
    with pytest.raises(ValidationError):
        TurnComposer.model_validate(
            load_fixture("turn-composer.unknown-key.invalid.example.json")
        )
    for invalid in ({}, {"mode": "Picture"}, {"mode": "picture", "cast": ["a"] * 7}):
        with pytest.raises(ValidationError):
            TurnComposer.model_validate(invalid)


def test_quick_action_enum():
    for action in ("help_with_page", "find_something", "take_action"):
        QuickAction.model_validate(action)
    with pytest.raises(ValidationError):
        QuickAction.model_validate("unknown")


def test_hosted_robot_fixtures():
    valid = load_fixture("hosted-robot.example.json")
    assert (
        HostedRobot.model_validate(valid).model_dump(mode="json", exclude_unset=True)
        == valid
    )
    for name in [
        "hosted-robot.invalid-missing-voice.example.json",
        "hosted-robot.invalid-port.example.json",
    ]:
        with pytest.raises(ValidationError):
            HostedRobot.model_validate(load_fixture(name))
