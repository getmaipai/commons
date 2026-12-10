import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_shared_lists_for_bot_boundary_check_are_current():
    script = ROOT / "bot-template" / "make-shared-lists.py"
    if not script.exists():  # bot-host installed outside the commons tree
        return
    done = subprocess.run([sys.executable, str(script), "--check"], capture_output=True, text=True)
    assert done.returncode == 0, done.stdout + done.stderr
