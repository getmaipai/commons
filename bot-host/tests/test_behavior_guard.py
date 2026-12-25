"""The behavior guard, with three small fixture bots: clean, undefined message, undeclared module."""

from __future__ import annotations

import json
import re
from pathlib import Path

from maipai_bot_host import behavior_guard as bg
from maipai_bot_host import capabilities, wire_types

CLEAN = "from maipai_bot_host.speech.duplex import hold\n\ndef f(m):\n    return m.get('type') == 'audio'\n"


def _bot(tmp_path: Path, files: dict[str, str]) -> Path:
    for name, text in files.items():
        f = tmp_path / name
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(text)
    return tmp_path


def test_clean_bot_passes(tmp_path):
    bot = _bot(tmp_path, {"home_client.py": CLEAN + "SEND = {'type': 'hello'}\n"})
    cap = tmp_path / "caps.txt"
    cap.write_text("duplex_voice\n")
    assert bg.check(bot, None, None, cap) == []


def test_undefined_message_type_fails(tmp_path):
    bot = _bot(tmp_path, {"home_client.py": CLEAN + "SEND = {'type': 'bot_only_thing'}\n"})
    out = bg.check(bot)
    assert any("bot_only_thing" in p and "wire_types" in p for p in out)


def test_handled_command_kind_is_checked(tmp_path):
    bot = _bot(
        tmp_path,
        {
            "home_channel.py": "from maipai_bot_host import x\n\ndef h(c):\n    if c.get('kind') == 'made_up':\n        pass\n    if c.get('kind') == 'mute':\n        pass\n"
        },
    )
    out = bg.check(bot)
    assert any("made_up" in p for p in out) and not any("'mute'" in p for p in out)


def test_behavior_module_without_commons_import_fails_until_declared(tmp_path):
    bot = _bot(tmp_path, {"wake_thing.py": "def wake():\n    return 1\n", "ok.py": "import maipai_bot_host\n"})
    out = bg.check(bot)
    assert any(p.startswith("wake_thing.py") for p in out) and not any(p.startswith("ok.py") for p in out)
    seams = tmp_path / "seams.txt"
    seams.write_text("wake_thing.py  # drives the motor directly\n")
    assert bg.check(bot, None, seams) == []
    seams.write_text("wake_thing.py\n")
    assert any("no reason" in p for p in bg.check(bot, None, seams))


def test_capability_must_match_the_import(tmp_path):
    bot = _bot(tmp_path, {"a.py": "from maipai_bot_host.speech import duplex\n"})
    assert any("duplex_voice" in p and "does not declare" in p for p in bg.check(bot))
    cap = tmp_path / "c.txt"
    cap.write_text("duplex_voice\nwake_first\n")
    out = bg.check(bot, None, None, cap)
    assert any("wake_first" in p and "never imports" in p for p in out)


def test_identity_keyword_counts_as_declaration(tmp_path):
    bot = _bot(tmp_path, {"a.py": "from maipai_bot_host.speech import duplex\nI = Id(capabilities=frozenset({'duplex_voice'}))\n"})
    assert bg.check(bot) == []


def test_debt_lists_known_offenders_and_only_shrinks(tmp_path):
    bot = _bot(tmp_path, {"glue.py": "x = 1\n"})
    debt = tmp_path / "debt.txt"
    assert bg.write_debt(bot, debt, reason="first run") == 1
    assert bg.check(bot, debt) == []
    # a new offender is not covered by the old list
    _bot(tmp_path, {"more.py": "y = 2\n"})
    assert any(p.startswith("more.py") for p in bg.check(bot, debt))
    # a fixed offender must leave the list
    (tmp_path / "more.py").write_text("import maipai_bot_host\n")
    (tmp_path / "glue.py").write_text("import maipai_bot_host\n")
    assert any("no longer offends" in p for p in bg.check(bot, debt))


def test_debt_count_must_match_and_a_reason_is_required(tmp_path):
    bot = _bot(tmp_path, {"glue.py": "x = 1\n"})
    debt = tmp_path / "debt.txt"
    debt.write_text("# count: 0\nmodule glue.py  # why\n")
    assert any("count says 0" in p for p in bg.check(bot, debt))
    debt.write_text("# count: 1\nmodule glue.py\n")
    assert any("no reason" in p for p in bg.check(bot, debt))


def test_main_exit_code(tmp_path, capsys):
    bot = _bot(tmp_path, {"glue.py": "x = 1\n"})
    assert bg.main([str(bot)]) == 1
    (tmp_path / "glue.py").write_text("import maipai_bot_host\n")
    assert bg.main([str(bot)]) == 0


def test_wire_types_match_the_spec_device_command_schema():
    schema = Path(__file__).resolve().parents[2] / "spec" / "schemas" / "device-command.schema.json"
    if not schema.exists():
        return
    kinds = {o["properties"]["kind"]["const"] for o in json.loads(schema.read_text())["oneOf"]}
    assert kinds == set(wire_types.DEVICE_COMMAND_KINDS)


def test_capability_modules_name_real_capabilities_and_modules():
    root = Path(bg.__file__).parent
    for cap, mods in bg.CAPABILITY_MODULES.items():
        assert cap in capabilities.KNOWN
        for m in mods:
            rel = m.replace("maipai_bot_host.", "", 1).replace(".", "/")
            assert (root / f"{rel}.py").exists() or (root / rel / "__init__.py").exists(), m


def test_an_import_inside_a_hardware_layer_counts_as_implemented(tmp_path):
    bot = _bot(tmp_path, {"bodies/x/duplex.py": "from maipai_bot_host.speech import duplex\n"})
    cap = tmp_path / "c.txt"
    cap.write_text("duplex_voice\n")
    assert bg.check(bot, None, None, cap) == []


_PRODUCT = re.compile(r"reachy|stackchan", re.I)
_PRODUCT_LINES_TODAY = 11  # lines that name a product in commons source, as measured when this test was added; it only goes down


def test_commons_source_names_no_new_product():
    """Commons is bot-neutral: a new line that names a bot product (a comment, a docstring, a value) fails here."""
    root = Path(bg.__file__).parent
    skip = {"name_head_data.py"}  # "Reach" and sound-alike names are data for a wake-word recipe, not a product reference
    lines = [
        f"{p.relative_to(root)}:{n}"
        for p in root.rglob("*.py")
        if p.name not in skip
        for n, line in enumerate(p.read_text(encoding="utf-8").splitlines(), 1)
        if _PRODUCT.search(line)
    ]
    assert len(lines) <= _PRODUCT_LINES_TODAY, (
        f"{len(lines)} lines name a bot product (was {_PRODUCT_LINES_TODAY}); say 'a bot' instead: " + ", ".join(lines)
    )


def test_capabilities_given_as_a_module_constant_are_read(tmp_path):
    bot = _bot(
        tmp_path,
        {
            "ident.py": "DECLARED = frozenset({'duplex_voice'})\nIDENT = make(capabilities=DECLARED)\n",
            "uses.py": "from maipai_bot_host.speech.duplex import hold\n",
        },
    )
    assert not any("duplex_voice" in key for key in bg.offenders(bot))
