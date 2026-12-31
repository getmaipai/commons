from maipai_bot_host import envvars


def test_text_number_and_flag():
    env = {"A": "  x ", "N": "2.5", "BAD": "two", "ON": "Yes", "OFF": "0", "EMPTY": " "}
    assert envvars.env_str("A", env=env) == "x"
    assert envvars.env_str("EMPTY", "d", env=env) == "d"
    assert envvars.env_value("N", 1.0, env=env) == 2.5
    assert envvars.env_value("BAD", 1.0, env=env) == 1.0
    assert envvars.env_value("MISSING", 3, int, env=env) == 3
    assert envvars.env_flag("ON", env=env) is True
    assert envvars.env_flag("OFF", True, env=env) is False
    assert envvars.env_flag("BAD", True, env=env) is True
    assert envvars.env_flag("MISSING", env=env) is False
