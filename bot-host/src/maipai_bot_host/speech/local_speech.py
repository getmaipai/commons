"""Speech for a host with no Home: the unit's microphone and speaker through two local servers.

`LocalSttClient` and `LocalTtsClient` take the place of the hub's speech-to-text stream and
text-to-speech call in the bot's turn bridge (same `run` and `speak` shapes). They talk to
OpenAI-style audio endpoints (`/v1/audio/transcriptions`, `/v1/audio/speech`) at the `stt_url` and
`tts_url` set under `[llm]` in robot.toml. Only audio the unit just recorded leaves this process,
and only to those two addresses.
"""

from __future__ import annotations

import io
import json
import logging
import os
import threading
import time
import wave
from collections import deque
from pathlib import Path

import numpy as np
import requests

from maipai_bot_host import identity
from maipai_bot_host.speech.stt_stream import WAKE_PATIENCE_S, SttStreamError, SttStreamResult
from maipai_bot_host.speech.tts_playback import TtsLinkLost, TtsResult, resample_audio

LOG = logging.getLogger("maipai_bot_host.speech.local_speech")

# Blocks are 32 ms. Speech starts when a block is clearly above the room's noise floor and ends
# after this much quiet. A hard cap keeps one turn from recording forever.
_START_RMS = 0.012
_FLOOR_MULTIPLE = 2.0
_START_RMS_MAX = 0.045  # sustained rms 0.05 always counts as speech, however high the floor drifted
_FLOOR_START_MAX = 0.015  # at listen start the floor begins calm: our own reply or a beep must not set it
_FLOOR_MIN = 0.003


def _start_threshold(floor: float | None) -> float:
    """The rms a block must beat to count toward speech: 3x the noise floor, kept between the base level and a cap."""
    return min(_START_RMS_MAX, max(_START_RMS, _FLOOR_MULTIPLE * (floor or 0.0)))


_STEADY_BLOCKS = 16  # about half a second of block levels
_STEADY_MIN_BLOCKS = 8  # no verdict before a quarter second, so a fan that is on from the start is never taken for speech
_STEADY_SPREAD = 0.2  # a fan, a hum or a held tone moves less than this fraction around its mean; speech moves much more


def _is_steady(recent: list[float]) -> bool:
    """True when the last blocks are about equally loud: steady noise, not speech."""
    if len(recent) < _STEADY_MIN_BLOCKS:
        return False
    mean = sum(recent) / len(recent)
    if mean < _START_RMS:
        return False
    spread = (sum((v - mean) ** 2 for v in recent) / len(recent)) ** 0.5
    return spread / mean < _STEADY_SPREAD


def _next_floor(floor: float | None, rms: float) -> float:
    """The noise floor follows quiet blocks only; a loud block (speech, a clap, our own voice) never raises it and lets it decay slowly."""
    if floor is None:
        return min(rms, _FLOOR_START_MAX)
    if rms < 2.0 * floor:
        return 0.95 * floor + 0.05 * rms
    return max(_FLOOR_MIN, 0.995 * floor)


_VOICE_REF_DECAY = 0.995  # per 32 ms block: the reference halves in about 4.5 s
_END_VOICE_FRACTION = 0.25  # below this share of the speaker's own level counts as quiet
_END_QUIET_S = 0.9  # the "normal" wait; quick and patient are in WAIT_S
# Wait after you stop talking (setting): seconds of quiet that end the utterance, plus one more
# hold when the words so far stop mid-clause.
WAIT_S = {"quick": 0.5, "normal": 0.9, "patient": 1.3}
SPEC_QUIET_S = 0.3
EXTRA_HOLD_S = 0.4
# Early end (normal wait only): after this much quiet the words so far are read once (the engine answers in about 0.05 s); a finished sentence of at
# least EARLY_MIN_WORDS words ends the turn then, about 0.3 s sooner than the full wait. Anything else keeps waiting for the full wait.
EARLY_QUIET_S = 0.6
EARLY_MIN_WORDS = 3
_JOINERS = {
    "and",
    "but",
    "so",
    "because",
    "or",
    "then",
    "if",
    "to",
    "with",
    "that",
    "when",
    "while",
}
_OPEN_ENDINGS = {
    "and",
    "but",
    "so",
    "because",
    "to",
    "or",
    "then",
    "if",
    "with",
    "that",
    "the",
    "a",
    "an",
    "of",
    "for",
    "in",
    "on",
    "at",
    "my",
    "your",
    "is",
    "are",
    "um",
    "uh",
    "like",
    "when",
    "while",
}


def unfinished(text: str) -> bool:
    """True when the words so far stop mid-clause (a comma, a dash, or a joining word last)."""
    cleaned = text.strip().lower()
    if not cleaned:
        return False
    if cleaned.endswith((",", "-", "\u2026", "...", ";", ":")):
        return True
    ended = cleaned.endswith((".", "?", "!"))
    last = (cleaned.rstrip(".?! ").split()[-1:] or [""])[0].strip(",")
    if ended:  # a full stop closes a phrase unless a joining word is the last word
        return last in _JOINERS
    return last in _OPEN_ENDINGS


def finished_sentence(text: str) -> bool:
    """True when the words so far read as one complete sentence: ends with . ? or !, no joining word last, and at least EARLY_MIN_WORDS words."""
    cleaned = text.strip()
    return len(cleaned.split()) >= EARLY_MIN_WORDS and cleaned.endswith((".", "?", "!")) and not unfinished(cleaned)


_MAX_UTTERANCE_S = 12.0
_ROLLING_BLOCKS = 30  # about 1 s of blocks for the in-speech noise floor
_STALL_S = 2.0  # speech is open and the robot has sent nothing for this long: it stopped listening (its own silence guard), so the utterance ends with what arrived
_PRE_ROLL_BLOCKS = 10
_BLOCK_S = 0.032
_POLL_IDLE_S = 0.01


def _wav_bytes(samples: np.ndarray, rate: int = 16000) -> bytes:
    pcm = (np.clip(samples, -1.0, 1.0) * 32767).astype("<i2")
    out = io.BytesIO()
    with wave.open(out, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(rate)
        wav.writeframes(pcm.tobytes())
    return out.getvalue()


def _url(base: str, path: str) -> str:
    base = base.rstrip("/")
    return base + path[3:] if base.endswith("/v1") else base + path


def _dump_uplink(samples: np.ndarray) -> None:
    """Debug aid, off unless MAIPAI_DUMP_UPLINK names a folder: keeps the audio of a turn that heard sound but no words,
    so the owner can listen to what the microphone really sent. Household audio never leaves that folder; at most 20 files stay."""
    folder = os.environ.get("MAIPAI_DUMP_UPLINK", "").strip()
    if not folder:
        return
    try:
        path = Path(folder).expanduser()
        path.mkdir(parents=True, exist_ok=True, mode=0o700)
        (path / f"empty-{int(time.time())}.wav").write_bytes(_wav_bytes(samples))
        for old in sorted(path.glob("empty-*.wav"))[:-20]:
            old.unlink()
    except OSError:
        LOG.warning("local speech: could not save the uplink clip; check the folder in MAIPAI_DUMP_UPLINK")


_repo_root: Path | None = None


def configure_repo_root(path: Path | None) -> None:
    """Name the bot's repository folder: audio captures are refused inside it (a capture holds a person's voice)."""
    global _repo_root
    _repo_root = Path(path).resolve() if path is not None else None


def _audio_debug_dir() -> Path:
    explicit = os.environ.get("MAIPAI_DEV_AUDIO_DIR", "").strip()
    if explicit:
        return Path(explicit).expanduser()
    data_dir = os.environ.get("MAIPAI_BOT_DATA_DIR", "").strip()
    if data_dir:
        return Path(data_dir).expanduser() / "audio-debug"
    return Path.home() / f"{identity.current().command}-models" / "hostdata-lab" / "audio-debug"


def _save_audio_debug(samples: np.ndarray, *, text: str, kind: str, speech_offset_s: float, speech_s: float) -> None:
    folder = _audio_debug_dir()
    repo_root = _repo_root
    try:
        resolved = folder.resolve()
        if repo_root is not None and (resolved == repo_root or repo_root in resolved.parents):
            LOG.warning("local speech: audio capture folder is inside the repository; set MAIPAI_DEV_AUDIO_DIR outside it")
            return
        folder.mkdir(parents=True, exist_ok=True, mode=0o700)
        os.chmod(folder, 0o700)
        samples = np.asarray(samples, dtype=np.float32).reshape(-1)
        pcm = (np.clip(samples, -1.0, 1.0) * 32767).astype("<i2")
        stamp = time.strftime("%Y%m%d-%H%M%S", time.gmtime())
        stem = f"turn-{stamp}"
        index = 1
        while (folder / f"{stem}.wav").exists():
            stem = f"turn-{stamp}-{index}"
            index += 1
        wav_path, json_path = folder / f"{stem}.wav", folder / f"{stem}.json"
        wav_buffer = io.BytesIO()
        with wave.open(wav_buffer, "wb") as wav:
            wav.setnchannels(1)
            wav.setsampwidth(2)
            wav.setframerate(16000)
            wav.writeframes(pcm.tobytes())
        wav_data = wav_buffer.getvalue()
        peak = float(np.max(np.abs(samples))) if samples.size else 0.0
        rms = float(np.sqrt(np.mean(np.square(samples, dtype=np.float64)))) if samples.size else 0.0
        metadata = {
            "sample_rate": 16000,
            "channels": 1,
            "sample_count": int(samples.size),
            "seconds": samples.size / 16000,
            "peak": peak,
            "rms": rms,
            "nonzero_samples": int(np.count_nonzero(samples)),
            "text": text or "",
            "outcome_kind": kind,
            "speech_start_offset_s": speech_offset_s,
            "speech_duration_s": speech_s,
        }
        for path, payload in ((wav_path, wav_data), (json_path, json.dumps(metadata, ensure_ascii=False, indent=2).encode("utf-8"))):
            fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
            with os.fdopen(fd, "wb") as stream:
                stream.write(payload)
        pairs = sorted(folder.glob("turn-*.wav"), key=lambda path: path.stat().st_mtime_ns, reverse=True)
        for old in pairs[20:]:
            old.unlink(missing_ok=True)
            old.with_suffix(".json").unlink(missing_ok=True)
    except OSError:
        LOG.warning("local speech: could not save the audio capture; check the configured data folder")


class LocalSttClient:
    """One `run` is one wake's worth of listening: find the speech, end on quiet, transcribe."""

    def __init__(
        self,
        stt_url: str | None,
        *,
        engine=None,
        model: str = "",
        session: requests.Session | None = None,
        timeout_s: float = 30.0,
        wake_patience_s: float = WAKE_PATIENCE_S,
        wait=lambda: "normal",
    ) -> None:
        self._wait = wait
        # No address means the built-in engine (`engine.transcribe(samples, rate)`).
        self._engine = engine
        self._url = _url(stt_url, "/v1/audio/transcriptions") if stt_url else "built-in engine/v1"
        self._model, self._timeout = model, timeout_s
        self._session = session or requests.Session()
        self._patience = wake_patience_s

    def _transcribe(self, samples: np.ndarray) -> str:
        if self._engine is not None:
            try:
                return str(self._engine().transcribe(samples, 16000)).strip()
            except Exception as exc:
                raise SttStreamError(f"built-in speech-to-text failed: {exc}") from exc
        try:
            response = self._session.post(
                self._url,
                files={"file": ("speech.wav", _wav_bytes(samples), "audio/wav")},
                data={"model": self._model} if self._model else None,
                timeout=self._timeout,
            )
            response.raise_for_status()
        except requests.RequestException as exc:
            raise SttStreamError(f"local speech-to-text failed: {exc}") from exc
        return str(response.json().get("text", "")).strip()

    def run(
        self, capture, *, patience_s: float | None = None, stats: dict | None = None, on_early=None, on_early_cancel=None
    ) -> SttStreamResult:
        began = time.monotonic()
        deadline = began + (self._patience if patience_s is None else patience_s)
        speech_at = None
        pre: list[np.ndarray] = []
        kept: list[np.ndarray] = []
        floor = None
        initial_floor = 0.0
        speaking = False
        loud_run = 0
        quiet = 0.0
        voice_ref = 0.0  # the speaker's recent level; the end test is relative to it
        total = 0.0
        recent: list[float] = []
        talk_recent: deque[float] = deque(maxlen=_ROLLING_BLOCKS)
        wait_s = WAIT_S.get(self._wait(), WAIT_S["normal"])
        extended = False
        early_text: str | None = None  # the words read once at EARLY_QUIET_S of quiet, reused at the full wait
        speculative_notified = False
        text: str | None = None
        transcription_s = 0.0
        debug = os.environ.get("MAIPAI_DEV_AUDIO_CAPTURE") == "1"
        every: list[np.ndarray] = []  # dev capture only: the whole listening window, to see why no speech was found
        restarts = 0
        last_block_at = began  # when audio last arrived

        def record_stats(speech_found=False):
            if stats is not None:
                stats.update(
                    speech_found=bool(speech_found),
                    voiced_s=total,
                    floor=float(initial_floor if initial_floor else floor or 0.0),
                    threshold=_start_threshold(floor),
                    start_offset_s=max(0.0, (speech_at or began) - began) if speech_at else 0.0,
                    windows=restarts,
                    audio_s=max(0.0, time.monotonic() - began),
                )

        def nothing_heard(reason: str) -> SttStreamResult:
            record_stats(False)
            if debug and every:
                _save_audio_debug(np.concatenate(every), text="", kind=reason, speech_offset_s=0.0, speech_s=0.0)
            return SttStreamResult(kind="no_speech")

        while True:
            now = time.monotonic()
            follow_up_deadline = getattr(capture, "follow_up_deadline", None)
            capture_deadline = follow_up_deadline(now) if callable(follow_up_deadline) else None
            if capture_deadline is not None:
                deadline = capture_deadline
            follow_up_cap = getattr(capture, "follow_up_cap_reached", None)
            if callable(follow_up_cap) and follow_up_cap(now):
                if speaking:
                    break
                return nothing_heard("no_speech_window")
            if not speaking and now >= deadline:
                return nothing_heard("no_speech_window")
            if total >= _MAX_UTTERANCE_S or (getattr(capture, "closed", False) and speaking):
                break
            blocks = capture.poll_blocks()
            if not blocks:
                if speaking and now - last_block_at >= _STALL_S:
                    # The robot ends its own listening after 8 s without a voice it can hear; room noise just above the quiet limit can keep this side
                    # waiting for a quiet that never comes. Without this the turn stayed open for minutes and no reply was spoken (2026-11-22).
                    LOG.info(
                        "local speech: the robot sent no audio for %.1f s while speech was open; ending the utterance with the %.1f s that arrived",
                        now - last_block_at,
                        total,
                    )
                    break
                time.sleep(_POLL_IDLE_S)
                continue
            last_block_at = now
            for block in blocks:
                if debug:
                    every.append(block)
                rms = float(np.sqrt(np.mean(np.square(block, dtype=np.float64)))) if block.size else 0.0
                if not speaking:
                    recent.append(rms)
                    del recent[:-_STEADY_BLOCKS]
                    floor = _next_floor(floor, rms)
                    if initial_floor == 0.0:
                        initial_floor = float(floor)
                    pre.append(block)
                    del pre[:-_PRE_ROLL_BLOCKS]
                    loud_run = (
                        loud_run + 1
                        if rms > _start_threshold(floor) and len(recent) >= _STEADY_MIN_BLOCKS and not _is_steady(recent)
                        else 0
                    )
                    if loud_run >= 3:  # about 100 ms: a click or a pop is not speech
                        speaking = True
                        speech_at = time.monotonic()
                        kept = list(pre)
                        quiet = 0.0
                        talk_recent.clear()
                        voice_ref = rms
                    continue
                kept.append(block)
                total += _BLOCK_S
                # The room can get louder than before speech; the quietest block of the last
                # second tracks that, so steady noise still counts as the person stopping.
                talk_recent.append(rms)
                voice_ref = max(rms, voice_ref * _VOICE_REF_DECAY)
                # Uneven noise (a servo whine, a TV) can sit above the room floor for good; well under the speaker's own level is quiet.
                if rms > max(_START_RMS * 0.6, 1.5 * max(floor or 0.0, min(talk_recent)), _END_VOICE_FRACTION * voice_ref):
                    quiet = 0.0
                    extended = False
                    early_text = None
                    if speculative_notified:
                        speculative_notified = False
                        if on_early_cancel is not None:
                            try:
                                on_early_cancel()
                            except Exception:
                                LOG.debug("local speech: early transcription cancel callback failed", exc_info=True)
                else:
                    quiet += _BLOCK_S
            if (
                on_early is not None
                and not speculative_notified
                and speaking
                and wait_s == WAIT_S["normal"]
                and SPEC_QUIET_S <= quiet < EARLY_QUIET_S
            ):
                early_began = time.monotonic()
                candidate = self._transcribe(np.concatenate(kept))
                transcription_s += time.monotonic() - early_began
                if finished_sentence(candidate):
                    speculative_notified = True
                    try:
                        on_early(candidate)
                    except Exception:
                        LOG.debug("local speech: early transcription callback failed", exc_info=True)
            if speaking and early_text is None and wait_s == WAIT_S["normal"] and EARLY_QUIET_S <= quiet < wait_s:
                transcribe_began = time.monotonic()
                early_text = self._transcribe(np.concatenate(kept))
                transcription_s += time.monotonic() - transcribe_began
                if finished_sentence(early_text):
                    text = early_text
                    LOG.info("local speech: a finished sentence after %.1f s of quiet; ending the turn early", quiet)
                    break
            if speaking and quiet >= wait_s + (EXTRA_HOLD_S if extended else 0.0):
                # Words so far, to see whether the person stopped mid-clause ("and ...").
                transcribe_began = time.monotonic()
                text = early_text if early_text is not None else self._transcribe(np.concatenate(kept))
                transcription_s += time.monotonic() - transcribe_began
                if not text.strip() and time.monotonic() < deadline:
                    # A burst of noise or our own reply bleeding back, not words: keep listening until the patience runs out
                    # instead of ending the turn before the person has started (captured turns 17:37:40 and 17:37:57).
                    LOG.info("local speech: a %.1f s sound was not words; listening on", total)
                    restarts += 1
                    speaking, loud_run, quiet, total, extended, text, early_text = False, 0, 0.0, 0.0, False, None, None
                    kept, pre = [], []
                    continue
                if not extended and unfinished(text):
                    extended = True
                    LOG.info("local speech: the words stop mid-clause; holding %.1f s more", EXTRA_HOLD_S)
                    continue
                break
        samples = np.concatenate(kept) if kept else np.zeros(0, dtype=np.float32)
        if samples.size < 16000 * 0.25:
            return nothing_heard("no_speech_short")
        ended = time.monotonic()
        if text is None:
            transcribe_began = time.monotonic()
            text = self._transcribe(samples)
            transcription_s += time.monotonic() - transcribe_began
        LOG.info(
            "local speech: speech began %.2f s after listening opened, ended %.2f s later (%.2f s of audio), transcribed in %.2f s",
            (speech_at or began) - began,
            ended - (speech_at or began),
            samples.size / 16000,
            transcription_s,
        )
        if not text:
            record_stats(False)
            _dump_uplink(samples)
            if os.environ.get("MAIPAI_DEV_AUDIO_CAPTURE") == "1":
                _save_audio_debug(samples, text="", kind="no_speech", speech_offset_s=(speech_at or began) - began, speech_s=total)
            return SttStreamResult(kind="no_speech")
        if os.environ.get("MAIPAI_DEV_AUDIO_CAPTURE") == "1":
            _save_audio_debug(samples, text=text, kind="final", speech_offset_s=(speech_at or began) - began, speech_s=total)
        record_stats(True)
        return SttStreamResult(
            kind="final",
            text=text,
            audio=samples,
            speech_s=total,
            engine=("built-in speech engine" if self._engine is not None else f"local speech server {self._url.split('/v1')[0]}"),
        )


class LocalTtsClient:
    """`speak(text)` fetches one WAV and pushes it into the unit's playback."""

    def __init__(
        self,
        tts_url: str | None,
        playback,
        *,
        engine=None,
        model: str = "",
        session: requests.Session | None = None,
        timeout_s: float = 60.0,
        voice=None,
    ) -> None:
        self._voice = voice or (lambda: "")  # the unit's chosen voice id, read at each reply so a change applies at once
        self._engine = engine  # callable returning an object with synthesize(text); None means the address
        self._url = _url(tts_url, "/v1/audio/speech") if tts_url else ""
        self._playback, self._model, self._timeout = playback, model, timeout_s
        self._session = session or requests.Session()

    def speak(
        self,
        text: str,
        *,
        on_first_chunk=None,
        stop_event: threading.Event | None = None,
        turn_id=None,
        generation=None,
    ) -> TtsResult:
        generation = self._playback.generation
        if self._engine is not None:
            return self._speak_built_in(text, stop_event, generation, on_first_chunk)
        try:
            response = self._session.post(
                self._url,
                json=self._body(text),
                timeout=self._timeout,
            )
            response.raise_for_status()
        except requests.RequestException as exc:
            raise TtsLinkLost(f"local text-to-speech failed: {exc}") from exc
        if stop_event is not None and stop_event.is_set():
            return TtsResult(kind="canceled")
        with wave.open(io.BytesIO(response.content), "rb") as wav:
            if wav.getsampwidth() != 2:
                return TtsResult(kind="error", error="the speech server did not return 16-bit audio")
            rate, channels = wav.getframerate(), wav.getnchannels()
            pcm = np.frombuffer(wav.readframes(wav.getnframes()), dtype="<i2")
        if channels > 1:
            pcm = pcm.reshape(-1, channels)[:, 0]
        audio = resample_audio(
            (pcm.astype(np.float32) / 32768.0).astype(np.float32),
            rate,
            self._playback.output_samplerate(),
        )
        if not self._playback.push(audio, generation=generation):
            return TtsResult(kind="canceled")
        if on_first_chunk is not None:
            on_first_chunk()
        return TtsResult(kind="done", first_chunk_pushed=True)

    def _body(self, text: str) -> dict:
        body = {"model": self._model, "input": text, "response_format": "wav"}
        voice = self._voice()
        if voice:
            body["voice"] = voice
        return body

    def _speak_built_in(self, text, stop_event, generation, on_first_chunk) -> TtsResult:
        from maipai_bot_host.speech import delivery_mode

        adaptive = delivery_mode.ACTIVE if delivery_mode.ACTIVE is not None and delivery_mode.ACTIVE.enabled() else None
        buffered = adaptive is not None and adaptive.should_buffer()
        try:
            engine = self._engine()
            from maipai_bot_host.speech.engines import apply_character_voice, offered_voices

            offered = offered_voices(engine)
            apply_character_voice(engine, self._voice() or (offered[0] if offered else None))
            segments = engine.synthesize(text)
            if buffered:  # a busy computer: synthesize the whole reply first, then send it
                started = time.monotonic()
                segments = list(segments)
                synth_s = time.monotonic() - started
        except Exception as exc:
            raise TtsLinkLost(f"built-in text-to-speech failed: {exc}") from exc
        pushed = False
        audio_s = 0.0
        synth_s = synth_s if buffered else 0.0
        mark = time.monotonic()
        rate_out = self._playback.output_samplerate()
        if buffered and segments and stop_event is not None and stop_event.is_set():
            return TtsResult(kind="canceled")
        if buffered and segments:
            preroll = adaptive.preroll(rate_out)
            if len(preroll) and not self._playback.push(preroll, generation=generation):
                return TtsResult(kind="canceled")
        for segment in segments:
            if stop_event is not None and stop_event.is_set():
                return TtsResult(kind="canceled")
            if adaptive is not None:
                audio_s += len(segment.samples) / max(1, segment.sample_rate)
                if not buffered:
                    synth_s += time.monotonic() - mark  # the wait for this segment was synthesis time
            audio = resample_audio(segment.samples, segment.sample_rate, rate_out)
            if not self._playback.push(audio, generation=generation):
                return TtsResult(kind="canceled")
            if not pushed and on_first_chunk is not None:
                on_first_chunk()
            pushed = True
            mark = time.monotonic()
        if adaptive is not None:
            adaptive.record(synth_s, audio_s)
        return TtsResult(kind="done", first_chunk_pushed=pushed)


def builtin_stt_factory(llm):
    """Build the speech engine from the installed model, switching to base after an upgrade."""
    cache: list = []

    def get():
        if not llm.stt_model_dir:
            raise RuntimeError(
                "No speech-to-text is set. Set stt_url under [llm] in robot.toml, or stt_model_dir to a speech model folder."
            )
        from maipai_bot_host.speech.sherpa_engines import MoonshineStt, resolve_moonshine_dir

        model_dir = resolve_moonshine_dir(Path(llm.stt_model_dir))
        if not cache or cache[0].model_dir != model_dir:
            cache[:] = [MoonshineStt(model_dir)]
        return cache[0]

    return get


def _pack_tts(llm):
    """The optional Kokoro or Kitten engine for ``tts_engine``; imported only now, when that voice is chosen. Raises RuntimeError with the install hint when it is not installed."""
    from maipai_bot_host.speech.kokoro_tts import build
    from maipai_bot_host.speech.sherpa_engines import EngineUnavailable

    if not getattr(llm, "tts_pack_dir", None):
        from maipai_bot_host.speech.kokoro_tts import NOT_INSTALLED

        raise RuntimeError(NOT_INSTALLED.format(name=llm.tts_engine.capitalize()))
    try:
        return build(llm.tts_engine, llm.tts_pack_dir)
    except EngineUnavailable as exc:
        raise RuntimeError(str(exc)) from exc


def builtin_tts_factory(llm):
    """The same for text-to-speech, from tts_model, tts_tokens and tts_data_dir."""
    cache: list = []

    def get():
        if not cache and getattr(llm, "tts_engine", "piper") != "piper":
            cache.append(_pack_tts(llm))
        if not cache:
            if not all((llm.tts_model, llm.tts_tokens, llm.tts_data_dir)):
                raise RuntimeError(
                    "No text-to-speech is set. Set tts_url under [llm] in robot.toml, or "
                    "tts_model, tts_tokens and tts_data_dir to a voice model."
                )
            from maipai_bot_host.speech.sherpa_engines import PiperTts

            cache.append(
                PiperTts(
                    "local",
                    llm.tts_model,
                    llm.tts_tokens,
                    llm.tts_data_dir,
                    getattr(llm, "tts_voices_dir", None) or os.path.dirname(llm.tts_model),
                )
            )
        return cache[0]

    return get
