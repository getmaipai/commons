from typing import Literal

import pytest
from pydantic import Field

from maipai_bot_host.config import HomeConfig, LlmConfig, RemoteConfig, StrictModel, UpdateConfig, load_config


class RobotConfig(StrictModel):
    brain: Literal["llm", "home"] = "llm"
    llm: LlmConfig = Field(default_factory=LlmConfig)
    home: HomeConfig = Field(default_factory=HomeConfig)
    remote: RemoteConfig = Field(default_factory=RemoteConfig)
    update: UpdateConfig = Field(default_factory=UpdateConfig)


def test_robot_toml_reader_keeps_the_nested_shape(tmp_path):
    path = tmp_path / "robot.toml"
    path.write_text(
        '[llm]\nurl = "http://127.0.0.1:8081"\nmodel = "local"\n'
        '[home]\nlanguage = "fr"\n[remote]\nenabled = false\n'
        '[update]\npreset = "home"\n'
    )
    config = load_config(path, config_type=RobotConfig)
    assert config.llm.url == "http://127.0.0.1:8081"
    assert config.home.language == "fr"
    assert config.remote.enabled is False
    assert config.update.preset == "home"


def test_robot_toml_reader_refuses_unknown_keys(tmp_path):
    path = tmp_path / "robot.toml"
    path.write_text('[llm]\nmodle = "local"\n')
    with pytest.raises(ValueError, match="Unknown or invalid key llm.modle"):
        load_config(path, config_type=RobotConfig)
