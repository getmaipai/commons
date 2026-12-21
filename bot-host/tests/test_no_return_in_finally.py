"""A `return` inside `finally` swallows the result of the block before it: HUM-91 once did that to every turn after speech to text."""

import ast
import pathlib

SOURCE = pathlib.Path(__file__).parent.parent / "src"


def test_no_finally_block_returns():
    found = []
    for path in SOURCE.rglob("*.py"):
        for node in ast.walk(ast.parse(path.read_text())):
            for final in getattr(node, "finalbody", []):
                found += [f"{path.name}:{n.lineno}" for n in ast.walk(final) if isinstance(n, ast.Return)]
    assert found == []
