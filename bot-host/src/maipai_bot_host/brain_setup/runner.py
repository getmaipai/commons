"""Start and stop the local model server (llama.cpp `llama-server`) and time one test turn. Both are injectable for tests."""

from __future__ import annotations

import os
import re
import subprocess
import sys
import threading
import time
from collections.abc import Callable
from pathlib import Path
from typing import Any

from maipai_bot_host.brain_setup import catalog


class LlamaServer:
    """One `llama-server` child on 127.0.0.1 only. It stops with the host."""

    def __init__(self, popen: Callable[..., Any] = subprocess.Popen) -> None:
        self._popen = popen
        self._proc: Any = None
        self._lock = threading.Lock()

    def start(self, server: str, model: str, port: int = catalog.LLAMA_PORT) -> None:
        with self._lock:
            if self._proc is not None and self._proc.poll() is None:
                return
            if not Path(server).is_file() or not Path(model).is_file():
                raise RuntimeError("The local model server or model is missing. Open the AI page and press Install again.")
            platform_id = catalog.detect_platform()
            gpu = catalog.gpu_backend_available(server, platform_id)
            command = [
                server,
                "-m",
                model,
                "--host",
                "127.0.0.1",
                "--port",
                str(port),
                "-c",
                "4096",
                "--no-webui",
                "--jinja",
                "--reasoning",
                "off",
            ]
            if gpu:
                command.extend(["-ngl", "all"])
            else:
                command.extend(["-ngl", "0", "--threads", str(_physical_cores())])
            self._proc = self._popen(command, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    def stop(self) -> None:
        with self._lock:
            if self._proc is not None and self._proc.poll() is None:
                self._proc.terminate()
                try:
                    self._proc.wait(timeout=5)
                except Exception:
                    self._proc.kill()
            self._proc = None

    def running(self) -> bool:
        return self._proc is not None and self._proc.poll() is None


def wait_until_up(
    url: str,
    *,
    timeout: float = 90.0,
    get: Callable[..., Any] | None = None,
    sleep: Callable[[float], None] = time.sleep,
    clock: Callable[[], float] = time.monotonic,
) -> bool:
    import requests

    get = get or requests.get
    end = clock() + timeout
    while clock() < end:
        try:
            if get(f"{url}/health", timeout=2).status_code == 200:
                return True
        except requests.RequestException:
            pass
        sleep(0.5)
    return False


def _physical_cores() -> int:
    """Use physical CPU cores when no Metal, CUDA or Vulkan device is available."""
    if sys.platform == "darwin":
        try:
            return max(1, int(subprocess.check_output(["sysctl", "-n", "hw.physicalcpu"], text=True).strip()))
        except (OSError, ValueError, subprocess.CalledProcessError):
            pass
    try:
        result = subprocess.check_output(["lscpu"], text=True, stderr=subprocess.DEVNULL)
        sockets = int(re.search(r"(?m)^Socket\(s\):\s+(\d+)", result)[1])
        cores = int(re.search(r"(?m)^Core\(s\) per socket:\s+(\d+)", result)[1])
        return max(1, sockets * cores)
    except (OSError, TypeError, ValueError, subprocess.CalledProcessError):
        return max(1, (os.cpu_count() or 2) // 2)


def time_one_turn(
    base_url: str, model: str, *, post: Callable[..., Any] | None = None, clock: Callable[[], float] = time.monotonic
) -> dict[str, Any]:
    """One short streamed chat turn against the local model: seconds to the first word and to the end (both measured)."""
    import json

    import requests

    post = post or requests.post
    started = clock()
    response = post(
        f"{base_url}/v1/chat/completions",
        json={
            "model": model,
            "messages": [{"role": "user", "content": "Say hello in one short sentence."}],
            "max_tokens": 24,
            "stream": True,
        },
        timeout=120,
        stream=True,
    )
    response.raise_for_status()
    first: float | None = None
    text = ""
    for raw in response.iter_lines():
        line = raw.decode() if isinstance(raw, bytes) else raw
        if not line.startswith("data:") or line.strip() == "data: [DONE]":
            continue
        try:
            piece = json.loads(line[5:])["choices"][0].get("delta", {}).get("content") or ""
        except (ValueError, KeyError, IndexError):
            continue
        if piece and first is None:
            first = clock() - started
        text += piece
    total = clock() - started
    return {"model_first_word_s": round(first if first is not None else total, 2), "model_total_s": round(total, 2), "reply": text[:80]}


def time_speech(paths: dict[str, str]) -> dict[str, Any]:
    """Time local speech engines through the body adapter when one is available."""
    from maipai_bot_host.services import get

    measure = get("time_speech")
    return measure(paths) if measure is not None else {}
