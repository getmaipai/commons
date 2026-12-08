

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
