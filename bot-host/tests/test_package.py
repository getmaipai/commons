import tomllib
from pathlib import Path

import maipai_bot_host


def test_version_matches_pyproject_when_installed():
    declared = tomllib.loads((Path(__file__).parent.parent / "pyproject.toml").read_text())["project"]["version"]
    assert maipai_bot_host.__version__ in (declared, "0.0.0+source")


def test_imports_no_bot_and_no_product():
    src = (Path(maipai_bot_host.__file__).parent).rglob("*.py")
    banned = ("stackchan", "reachy", "maipai_body", "import home")
    for path in src:
        code = [line for line in path.read_text().splitlines() if line.lstrip().startswith(("import ", "from "))]
        for line in code:
            assert not any(word in line for word in banned), f"{path.name}: {line}"
