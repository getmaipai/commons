def test_display_name_and_persona_defaults_and_overrides():
    from maipai_bot_host.identity import BotIdentity

    plain = BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT")
    assert plain.display_name == "bot"
    assert plain.persona() == ""
    named = BotIdentity(
        command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT", product_name="Bot", persona_text=lambda: "Be kind."
    )
    assert named.display_name == "Bot"
    assert named.persona() == "Be kind."


def test_capabilities_declare_ask_and_hide():
    import pytest

    from maipai_bot_host import capabilities, identity
    from maipai_bot_host.identity import BotIdentity

    saved = identity._current
    try:
        identity._current = None
        assert capabilities.declared() == frozenset()
        assert capabilities.supports("camera") is False
        identity.configure(
            BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT", capabilities=frozenset({"camera", "motion"}))
        )
        assert capabilities.supports("camera") and capabilities.supports("motion")
        assert not capabilities.supports("speaker_id")
        assert capabilities.when_supported("camera", "<b>Look</b>") == "<b>Look</b>"
        assert capabilities.when_supported("speaker_id", "<b>Who</b>") == ""
        assert capabilities.when_supported("speaker_id", "<b>Who</b>", "n/a") == "n/a"
        with pytest.raises(ValueError, match="Unknown bot capability: cmaera"):
            capabilities.supports("cmaera")
        with pytest.raises(ValueError, match="Unknown bot capability: flying"):
            identity.configure(
                BotIdentity(command="bot", api_prefix="/api/bot", settings_port_env="BOT_PORT", capabilities=frozenset({"flying"}))
            )
    finally:
        identity._current = saved


def test_capability_registry_has_the_agreed_names():
    from maipai_bot_host import capabilities

    agreed = {
        "camera",
        "room_talk",
        "chirps",
        "playout_buffer",
        "body_games",
        "care_mood",
        "canned_clips",
        "child_gate",
        "duplex_voice",
        "egress_guard",
        "hand_gestures",
        "health_panel",
        "motor_temperature",
        "link_watchdog",
        "motors_off_held",
        "announce_speech",
        "state_report",
        "hub_pairing",
        "host_address",
        "lan_advert",
        "mind_view",
        "network_page",
        "time_page",
        "brain_rediscovery",
        "wake_first",
        "expression_model",
        "quiet_sound",
        "reply_window",
        "role_ports",
        "body_api",
        "onnx_wake",
        "body_cues",
        "motor_fault",
        "move_plan",
        "sleep_touch",
        "speaker_evidence_feed",
        "mic_array",
        "overheard",
        "ambient_light",
        "humane_motion",
        "idle_gaze",
        "speaker_lease",
        "wake_bearing",
        "motion",
        "own_brain",
        "persistent_journal",
        "power",
        "pulse",
        "resource_guard",
        "self_voice_guard",
        "shared_look",
        "speaker_id",
        "face_display",
        "reply_mood",
        "touch",
        "voice_volume_commands",
        "voice_timers",
        "earcons",
        "motion_policy",
        "wake_word",
        "wake_physical",
        "wake_soft_word",
        "wake_stare",
        "urgent_cues",
    }
    assert set(capabilities.KNOWN) == agreed
    assert capabilities.validate(agreed) == frozenset(agreed)
    assert all(text.endswith(".") for text in capabilities.KNOWN.values())
