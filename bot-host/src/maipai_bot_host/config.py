"""Shared model settings and the common robot.toml reader."""

from __future__ import annotations

import os
import tomllib
from collections.abc import Callable
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class StrictModel(BaseModel):
    model_config = ConfigDict(extra="forbid")


class LlmConfig(StrictModel):
    url: str = ""
    model: str = ""
    stt_url: str | None = None
    tts_url: str | None = None
    api_key_env: str | None = None
    persona: str = (
        "You are a helpful robot. Keep spoken replies concise. "
        "Speak plain words only: no markdown, no asterisks, no lists, no emoji. If you are not sure of a fact, say you are not sure."
    )
    timeout_seconds: float = 30.0
    history_messages: int = 8
    max_tokens: int = Field(default=120, ge=16)
    keep_warm_seconds: float = Field(default=90.0, ge=0)
    stt_model_dir: str | None = None
    tts_model: str | None = None
    tts_tokens: str | None = None
    tts_data_dir: str | None = None
    tts_voices_dir: str | None = None
    tts_voices: list[str | dict[str, str]] = Field(default_factory=list, max_length=100)
    tts_engine: Literal["piper", "kokoro", "kitten"] = "piper"
    tts_pack_dir: str | None = None

    @model_validator(mode="after")
    def find_voice_files_beside_the_model(self):
        if self.tts_model:
            folder = Path(self.tts_model).parent
            if not self.tts_tokens and (folder / "tokens.txt").is_file():
                self.tts_tokens = str(folder / "tokens.txt")
            if not self.tts_data_dir and (folder / "espeak-ng-data").is_dir():
                self.tts_data_dir = str(folder / "espeak-ng-data")
        if self.tts_engine != "piper" and not self.tts_pack_dir and self.tts_model and len(Path(self.tts_model).parents) > 2:
            from maipai_bot_host.brain_setup.catalog import voice_pack_dir

            self.tts_pack_dir = str(voice_pack_dir(Path(self.tts_model).parents[2], self.tts_engine))
        return self


class HomeConfig(StrictModel):
    url: str = ""
    language: str = "en"
    quiet_hours_from: str | None = None
    quiet_hours_to: str | None = None


class RemoteConfig(StrictModel):
    enabled: bool | None = None


class UpdateConfig(StrictModel):
    source: str | None = None
    trusted_key: str | None = None
    host_key: str = ""
    preset: Literal["core", "home"] = "core"


def example_config_path() -> Path:
    """Return the host's robot.toml path, respecting the local override."""
    override = os.environ.get("MAIPAI_ROBOT_TOML")
    return Path(override) if override else Path.home() / ".config" / "maipai" / "robot.toml"


def load_config[ConfigT: BaseModel](
    path: str | Path | None = None,
    *,
    config_type: type[ConfigT],
    template_path: str | Path | None = None,
    error_handler: Callable[[Exception, Path], str] | None = None,
) -> ConfigT:
    """Read and validate the bot's complete robot.toml model without owning its schema."""
    config_path = Path(path) if path else example_config_path()
    if not config_path.exists():
        config_path.parent.mkdir(parents=True, exist_ok=True)
        if template_path is None or not Path(template_path).is_file():
            raise FileNotFoundError("robot.example.toml is missing; reinstall the host")
        config_path.write_text(Path(template_path).read_text(encoding="utf-8"), encoding="utf-8")
        print(f"Created {config_path}. Edit this file to choose your brain and settings.")
    from maipai_bot_host import brain_route

    brain_route.migrate_saved_route(config_path)  # an old route word becomes stock once, before the bot's model reads the file
    try:
        return config_type.model_validate(tomllib.loads(config_path.read_text(encoding="utf-8")))
    except Exception as exc:
        if error_handler is not None:
            raise ValueError(error_handler(exc, config_path)) from exc
        if hasattr(exc, "errors"):
            first = exc.errors()[0]
            key = ".".join(str(part) for part in first.get("loc", ())) or "configuration"
            raise ValueError(f"Unknown or invalid key {key}. Correct or remove this key in {config_path}.") from exc
        raise ValueError(f"Could not read {config_path}. Fix its TOML syntax and try again.") from exc


def build_brain(config, **brain_dependencies):
    """Create the configured shared brain. Body packages are attached by the bot adapter."""
    from maipai_bot_host.services import get

    brain_dependencies.setdefault("push_state", get("push_state"))
    brain_dependencies = {key: value for key, value in brain_dependencies.items() if value is not None}
    if config.brain == "home":
        from maipai_bot_host.brain.home import HomeBrain

        return HomeBrain(**brain_dependencies)
    brain_dependencies.setdefault("load_config", get("load_config"))
    if brain_dependencies.get("load_config") is None:
        brain_dependencies.pop("load_config")
    from maipai_bot_host.brain.own_llm import OwnLLMBrain

    return OwnLLMBrain(config.llm, **brain_dependencies)
