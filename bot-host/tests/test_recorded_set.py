"""The lines Home recorded for a robot: the set is fetched, checked, swapped in whole, and a line is picked and played."""

from __future__ import annotations

import hashlib
import io
import json
import wave
from types import SimpleNamespace

import numpy as np
import pytest

from maipai_bot_host.speech import recorded_set
from maipai_bot_host.speech.recorded_set import BUNDLE_PATH, CLIP_PATH, NotRecorded, RecordedSet, fetcher, installed_sha, line_class, sync


def wav(seed: int) -> bytes:
    out = io.BytesIO()
    with wave.open(out, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(16000)
        w.writeframes((np.full(1600, 1000 * seed, dtype=np.int16)).tobytes())
    return out.getvalue()


class Home:
    """Stands in for Home's two asset routes."""

    def __init__(self, sounds: dict[str, bytes]):
        self.sounds, self.asked, self.gone = dict(sounds), [], False

    def bundle(self) -> bytes:
        clips = [
            {
                "id": i,
                "text": f"line {i}",
                "voice_id": "v",
                "sha256": hashlib.sha256(d).hexdigest(),
                "bytes": len(d),
                "licence": "x",
                "file": f"{i}.wav",
            }
            for i, d in self.sounds.items()
        ]
        total = hashlib.sha256("".join(c["sha256"] for c in sorted(clips, key=lambda c: c["id"])).encode()).hexdigest()
        return json.dumps({"device_id": "d", "bundle_sha256": total, "clips": clips}).encode()

    def get(self, path: str) -> bytes:
        self.asked.append(path)
        if self.gone:
            raise NotRecorded(path)
        if path == BUNDLE_PATH:
            return self.bundle()
        return self.sounds[path.removeprefix(CLIP_PATH)]


SOUNDS = {"unreachable-1": wav(1), "unreachable-2": wav(2), "reconnect-1": wav(3), "freefall": wav(4)}


def test_a_set_is_installed_whole_and_a_second_sync_fetches_nothing(tmp_path):
    home, folder = Home(SOUNDS), tmp_path / "recorded"
    assert sync(home.get, folder) == "updated"
    assert sorted(p.name for p in folder.iterdir()) == [
        "bundle.sha",
        "freefall.wav",
        "manifest.json",
        "reconnect-1.wav",
        "unreachable-1.wav",
        "unreachable-2.wav",
    ]
    assert installed_sha(folder) == json.loads(home.bundle())["bundle_sha256"]
    home.asked.clear()
    assert sync(home.get, folder) == "same" and home.asked == [BUNDLE_PATH]


def test_only_a_changed_line_is_fetched_again_and_a_bot_takes_only_what_it_plays(tmp_path):
    home, folder = Home(SOUNDS), tmp_path / "recorded"
    sync(home.get, folder)
    home.sounds["reconnect-1"] = wav(9)
    home.asked.clear()
    assert sync(home.get, folder) == "updated" and home.asked == [BUNDLE_PATH, CLIP_PATH + "reconnect-1"]
    assert (folder / "reconnect-1.wav").read_bytes() == wav(9)
    other = tmp_path / "some"
    assert sync(home.get, other, wanted=lambda i: line_class(i) == "unreachable") == "updated"
    assert sorted(p.name for p in other.glob("*.wav")) == ["unreachable-1.wav", "unreachable-2.wav"]
    assert sync(home.get, tmp_path / "nothing", wanted=lambda i: False) == "none"


def test_a_bad_set_leaves_the_installed_one_untouched(tmp_path):
    home, folder = Home(SOUNDS), tmp_path / "recorded"
    sync(home.get, folder)
    before = installed_sha(folder)
    real = home.get

    def wrong_sound(path):
        return b"not the sound" if path.startswith(CLIP_PATH) else real(path)

    home.sounds["freefall"] = wav(7)
    assert sync(wrong_sound, folder) == "failed: freefall did not match its checksum"
    assert installed_sha(folder) == before and not (tmp_path / "recorded.new").exists()

    def wrong_list(path):
        return json.dumps({**json.loads(home.bundle()), "bundle_sha256": "0" * 64}).encode()

    assert sync(wrong_list, folder).startswith("failed: Home's list of recorded lines does not match")

    def path_trick(path):
        bundle = json.loads(home.bundle())
        bundle["clips"][0]["file"] = "../x.wav"
        return json.dumps(bundle).encode()

    assert sync(path_trick, folder).startswith("failed: Home's list of recorded lines has an entry")
    home.gone = True
    assert sync(home.get, folder) == "none" and installed_sha(folder) == before
    assert sync(lambda path: (_ for _ in ()).throw(OSError("down")), folder) == "failed: OSError: down"


def test_a_line_of_a_class_is_picked_never_the_same_twice_running_and_played(tmp_path):
    home, folder = Home(SOUNDS), tmp_path / "recorded"
    lines = RecordedSet(folder, pick=lambda ids: ids[0])
    assert lines.choose("unreachable") is None and lines.lines() == []
    sync(home.get, folder)
    assert [lines.choose("unreachable")["id"] for _ in range(4)] == ["unreachable-1", "unreachable-2", "unreachable-1", "unreachable-2"]
    assert lines.choose("freefall")["id"] == "freefall" and lines.choose("freefall")["id"] == "freefall"
    assert lines.choose("alarm") is None
    pushed = []
    playback = SimpleNamespace(push=pushed.append, output_samplerate=lambda: 16000)
    assert lines.say(playback, "reconnect") == "line reconnect-1" and len(pushed) == 1 and len(pushed[0]) == 1600
    (folder / "reconnect-1.wav").write_bytes(b"changed on disk")
    assert lines.say(playback, "reconnect") is None and len(pushed) == 1  # a sound that no longer matches is never played


def test_the_fetcher_signs_in_as_the_robot_and_a_404_means_not_recorded():
    seen = []

    def get(url, headers, timeout):
        seen.append((url, headers))
        return SimpleNamespace(status_code=404 if url.endswith("missing") else 200, content=b"ok", raise_for_status=lambda: None)

    fetch = fetcher("http://hub.example.com/", "abc", session=SimpleNamespace(get=get))
    assert fetch(BUNDLE_PATH) == b"ok"
    assert seen == [("http://hub.example.com" + BUNDLE_PATH, {"Cookie": "session=abc"})]
    with pytest.raises(NotRecorded):
        fetch(CLIP_PATH + "missing")
    assert recorded_set.line_class("rung1-stopped-2") == "rung1-stopped" and recorded_set.line_class("tipped") == "tipped"


# --- a bot that keeps its own clip ids: the entries and voice hooks -------------------------------------------------------------


def _mapped(home: Home, tmp_path):
    """A bot whose own ids use dots (``brain.lost``) and which also takes Home's ``move-`` clips."""

    def entries(clips):
        by_id = {c["id"]: c for c in clips}
        out = [
            {"id": "brain.lost", "file": "brain_lost.wav", "clip": by_id["brain-lost"]},
        ]
        out += [{"id": c["id"], "file": c["file"], "clip": c} for c in clips if c["id"].startswith("move-")]
        return out

    return entries, tmp_path / "home-clips"


def test_entries_hook_maps_ids_files_and_extra_clips(tmp_path):
    home = Home({"brain-lost": wav(1), "move-wave": wav(2), "other": wav(3)})
    entries, dest = _mapped(home, tmp_path)
    voice = lambda clips: {"engine": "home", "name": clips[0]["voice_id"]}  # noqa: E731
    assert sync(home.get, dest, entries=entries, voice=voice) == "updated"
    assert sorted(p.name for p in dest.glob("*.wav")) == ["brain_lost.wav", "move-wave.wav"]
    manifest = json.loads((dest / "manifest.json").read_text())
    assert [c["id"] for c in manifest["clips"]] == ["brain.lost", "move-wave"]
    assert manifest["voice"] == {"engine": "home", "name": "v"}
    assert "other" not in (dest / "manifest.json").read_text()


def test_entries_hook_can_refuse_the_set_with_a_message(tmp_path):
    home = Home({"brain-lost": wav(1)})
    assert (
        sync(home.get, tmp_path / "d", entries=lambda clips: "incomplete: Home has not recorded x yet")
        == "incomplete: Home has not recorded x yet"
    )
    assert not (tmp_path / "d").exists() and not (tmp_path / "d.new").exists()


def test_mapped_set_is_same_the_second_time_and_reuses_unchanged_files(tmp_path):
    home = Home({"brain-lost": wav(1), "move-wave": wav(2)})
    entries, dest = _mapped(home, tmp_path)
    assert sync(home.get, dest, entries=entries) == "updated"
    home.asked.clear()
    assert sync(home.get, dest, entries=entries) == "same"
    assert [a for a in home.asked if a.startswith(CLIP_PATH)] == []
