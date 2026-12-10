"""The Brain page's one object: what is set now, the test buttons, applying a mode, and the local stack's install, start and removal."""

from __future__ import annotations

import tomllib
from collections.abc import Callable
from pathlib import Path
from typing import Any

from maipai_bot_host import brain_kinds, brain_route
from maipai_bot_host.brain_setup import catalog, modes, runner, tester, updates
from maipai_bot_host.brain_setup.installer import Installer


class BrainSetup:
    def __init__(
        self,
        config_path: Path,
        stack_folder: Path,
        *,
        installer: Installer | None = None,
        llama: runner.LlamaServer | None = None,
        session: Any = None,
        timer: Callable[[str, str], dict[str, Any]] | None = None,
    ) -> None:
        self.config_path = Path(config_path)
        self.on_leave_stock: Callable[[], object] | None = None  # the host asks each unit to erase its vendor link
        self.llama = llama or runner.LlamaServer()
        self._session = session
        self._timer = timer or self._measure
        self.installer = installer or Installer(stack_folder, test_turn=self._test_turn, on_ready=self._installed)
        if installer is not None:
            installer._test_turn, installer._on_ready = installer._test_turn or self._test_turn, installer._on_ready or self._installed
        self.installer._on_updated = self.installer._on_updated or self._updated

    # -- reading ---------------------------------------------------------------------------------------------------------
    def current(self) -> dict[str, Any]:
        try:
            raw = tomllib.loads(self.config_path.read_text(encoding="utf-8")) if self.config_path.exists() else {}
        except tomllib.TOMLDecodeError:
            return {"mode": "none", "problem": "robot.toml could not be read. Fix it, or press a mode below to write it again."}
        llm, local = raw.get("llm", {}), raw.get("local_stack", {})
        brain = raw.get("brain", "")
        if brain == "home" and raw.get("home", {}).get("url"):
            mode = "home"
        elif local.get("enabled"):
            mode = "local"
        elif llm.get("url") or llm.get("stt_url") or llm.get("tts_url"):
            mode = "own"
        else:
            mode = "none"
        return {
            "mode": mode,
            "route": brain_route.read(self.config_path),
            "hosted_proven": brain_route.HOSTED_PROVEN,  # kept for current pages; same value as stock_proven
            "stock_proven": brain_route.HOSTED_PROVEN,
            "voice_line": brain_route.VOICE_LINE,
            "kinds": brain_kinds.kinds(),
            "stock_selected": brain_kinds.stock_brain() is not None and brain_route.read(self.config_path) == "stock",
            "stock_consent": brain_kinds.consent_state(self.config_path),
            "home_url": raw.get("home", {}).get("url", ""),
            "llm_url": llm.get("url", ""),
            "model": llm.get("model", ""),
            "stt_url": llm.get("stt_url", ""),
            "tts_url": llm.get("tts_url", ""),
            "api_key_env": llm.get("api_key_env", ""),
        }

    def needs_choice(self) -> bool:
        """True on a first run: no brain is set yet, so the first-run page asks."""
        return self.current()["mode"] == "none"

    def view(self) -> dict[str, Any]:
        return {
            **self.current(),
            "install": self.installer.state(),
            "overview": self.installer.overview(),
            "running": self.llama.running(),
            "installed_choice": self.installer.installed_choice(),
            **self._updates_view(),
        }

    def _updates_view(self) -> dict[str, Any]:
        status = self.mini_ai_status()
        return {"updates": status, "chip": updates.mini_ai_chip(status)}

    def mini_ai_status(self) -> dict[str, Any]:
        """Each part of MaiPai Mini AI against this host's catalog (offline); see brain_setup/updates.py."""
        return updates.mini_ai_status(
            self.installer.folder,
            platform_id=self.installer.platform_id,
            install_state=self.installer.state(),
            kws_cache_dir=self.installer.kws_cache_dir,
        )

    def mini_ai(self) -> dict[str, Any]:
        """The light read the Home page chip uses: the status and the one chip boiled down from it. No speed probe, no subprocess."""
        status = self.mini_ai_status()
        return {"status": status, "chip": updates.mini_ai_chip(status), "install": self.installer.state()}

    # -- the test buttons (mode b) -----------------------------------------------------------------------------------------
    def test(self, kind: str, url: str, model: str = "", api_key: str = "") -> dict[str, Any]:
        if kind == "model":
            return tester.test_model(url, api_key, model, self._session)
        if kind in ("stt", "tts"):
            return tester.test_speech(url, kind, self._session)
        return {"ok": False, "message": "Pick one of model, stt or tts."}

    # -- applying a mode ---------------------------------------------------------------------------------------------------
    def apply(self, mode: str, body: dict[str, Any]) -> dict[str, Any]:
        was_stock = brain_route.read(self.config_path) == "stock"
        was_local = self.current()["mode"] == "local"
        leave = {"note": brain_route.LEAVE_NOTE} if was_stock else {}
        if mode == brain_kinds.STOCK:
            if brain_kinds.stock_brain() is None:
                return {"ok": False, "error": "This robot has no stock brain. Pick home, own or local."}
        try:
            if mode == brain_kinds.STOCK:
                if not brain_route.HOSTED_PROVEN:
                    return {
                        "ok": False,
                        "error": "The stock route is planned, not ready: it needs a test build that shows M5Stack/Xiaozhi's server accepts this firmware. Pick Custom for now.",
                    }
                if brain_kinds.needs_consent(self.config_path):
                    if body.get("confirm_notice") is not True:
                        return {
                            "ok": False,
                            "needs_consent": True,
                            "notice": brain_kinds.CLOUD_NOTICE,
                            "notice_version": brain_kinds.NOTICE_VERSION,
                        }
                    brain_kinds.record_consent(self.config_path)
                modes.set_values(self.config_path, "", {"brain_route": "stock"})
                removed = self._drop_local_stack(was_local)
                return {"ok": True, "message": "Saved. Your voice now goes to M5Stack/Xiaozhi's servers, outside your home." + removed}
            if mode == "home":
                modes.apply_home(self.config_path, str(body.get("url", "")))
                modes.set_values(self.config_path, "", {"brain_route": "custom"})
                self._leave_stock_units(was_stock)
                removed = self._drop_local_stack(was_local)
                return {
                    "ok": True,
                    "message": "Saved. The host now uses MaiPai Home. Restart the host, then pair the robot with Home." + removed,
                    **leave,
                }
            if mode == "local":
                choice = self.installer.installed_choice()
                if not choice:
                    return {"ok": False, "error": "MaiPai Mini AI is not installed yet. Press Download first, then choose it."}
                self._installed(choice)
                modes.set_values(self.config_path, "", {"brain_route": "custom"})
                self._leave_stock_units(was_stock)
                self.start_if_enabled()
                return {"ok": True, "message": "Saved. The host now uses MaiPai Mini AI.", **leave}
            if mode == "own":
                modes.apply_own(
                    self.config_path,
                    str(body.get("llm_url", "")),
                    str(body.get("model", "")),
                    str(body.get("stt_url", "")),
                    str(body.get("tts_url", "")),
                    str(body.get("api_key_env", "")),
                )
                modes.set_values(self.config_path, "", {"brain_route": "custom"})
                self._leave_stock_units(was_stock)
                removed = self._drop_local_stack(was_local)
                return {"ok": True, "message": "Saved. The host now uses your own stack. Restart the host to use it." + removed, **leave}
        except ValueError as error:
            return {"ok": False, "error": str(error)}
        return {"ok": False, "error": "Pick stock, home, own or local. The local stack is installed with the Install button."}

    def _drop_local_stack(self, was_local: bool) -> str:
        """Leaving the small stack on this computer uninstalls it: the server stops, its downloaded files go and its config lines clear."""
        if not was_local:
            return ""
        result = self.remove()
        if not result.get("ok"):
            return " The small stack could not be fully removed. Press Remove it on the Brain page to finish."
        return " The small stack on this computer was removed to free its disk space."

    def _leave_stock_units(self, was_stock: bool) -> None:
        """Only after the new setting is saved: each unit erases its vendor link and restarts."""
        if was_stock and self.on_leave_stock is not None:
            try:
                self.on_leave_stock()
            except Exception:
                pass  # the saved route already changed; the unit keeps its link until asked again

    # -- the local stack ---------------------------------------------------------------------------------------------------
    def install(self, choice: str) -> dict[str, Any]:
        return self.installer.start(choice)

    def upgrade_hearing(self) -> dict[str, Any]:
        return self.installer.upgrade_hearing(self._hearing_upgraded)

    def update(self, ids: list[str] | None = None) -> dict[str, Any]:
        """The Update buttons: download and check the newer parts, then switch. Only a press of the button gets here."""
        return self.installer.update(ids)

    def check_updates(self) -> dict[str, Any]:
        """The Check for updates button. It re-reads the catalog this host shipped with against what is installed, offline: the host has no update
        channel for the AI parts of its own (docs/design/mini-updates.md), so newer parts arrive with a host update."""
        status = self.mini_ai_status()
        if not status["installed"]:
            return {"ok": False, "error": "MaiPai Mini AI is not installed. Install it first, then check for updates."}
        found = status["updates"]
        message = (
            "This host's catalog has newer parts. Press Update all to install them."
            if found
            else "Updates come with host updates; this host's catalog has nothing newer."
        )
        return {"ok": True, "found": found, "message": message, "status": status}

    def _updated(self, ids: list[str]) -> bool:
        """After an update's files are switched (and again after a put-back): the config follows the files, and the model server restarts when its
        runtime or model changed. True only when the model answers a test turn. The old files are removed by the installer after that answer, never
        before. When the Mini AI is not the brain right now the server runs only for the test and stops again."""
        try:
            raw = tomllib.loads(self.config_path.read_text(encoding="utf-8")) if self.config_path.exists() else {}
            active = bool(raw.get("local_stack", {}).get("enabled"))
            choice = self.installer.installed_choice() or raw.get("local_stack", {}).get("choice", "tiny")
            if active:
                self._installed(choice)
            if not {"runtime", "model"} & set(ids):
                return True
            paths = self.installer.paths(choice)
            self.llama.stop()
            self.llama.start(paths["server"], paths["model"])
            try:
                base = f"http://127.0.0.1:{catalog.LLAMA_PORT}"
                result = self._timer(base, catalog.MODEL_NAMES.get(choice, choice)) if runner.wait_until_up(base) else None
                return result is not None and bool(str(result.get("reply", "ok")).strip())
            finally:
                if not active:
                    self.llama.stop()
        except Exception:
            return False

    def _hearing_upgraded(self, model_dir: Path) -> None:
        try:
            raw = tomllib.loads(self.config_path.read_text(encoding="utf-8")) if self.config_path.exists() else {}
        except tomllib.TOMLDecodeError:
            return
        if raw.get("local_stack", {}).get("enabled"):
            modes.set_values(self.config_path, "llm", {"stt_model_dir": str(model_dir)})

    def _installed(self, choice: str) -> None:
        modes.apply_local(self.config_path, choice, self.installer.paths(choice))

    def _test_turn(self, folder: Path, choice: str) -> dict[str, Any]:
        paths = self.installer.paths(choice)
        result: dict[str, Any] = {}
        try:
            self.llama.start(paths["server"], paths["model"])
            base = f"http://127.0.0.1:{catalog.LLAMA_PORT}"
            if not runner.wait_until_up(base):
                raise RuntimeError("The local model server did not start in time. Press Install to try again, or pick the small model.")
            result.update(self._timer(base, catalog.MODEL_NAMES[choice]))
        finally:
            pass
        result.update(runner.time_speech(paths))
        return result

    @staticmethod
    def _measure(base: str, model: str) -> dict[str, Any]:
        return runner.time_one_turn(base, model)

    def remove(self) -> dict[str, Any]:
        self.llama.stop()
        result = self.installer.remove()
        if self.config_path.exists():
            modes.clear_local(self.config_path)
        return result

    def start_if_enabled(self) -> bool:
        """At host start: run the model server when the local stack is the brain. Never raises."""
        try:
            raw = tomllib.loads(self.config_path.read_text(encoding="utf-8")) if self.config_path.exists() else {}
            local = raw.get("local_stack", {})
            if not local.get("enabled") or not self.installer.installed():
                return False
            # Old installed.json files still name the former two choices. Resolve them
            # by their metadata so an existing installation keeps using its own file.
            choice = self.installer.installed_choice() or local.get("choice", "tiny")
            paths = self.installer.paths(choice)
            self.llama.start(paths["server"], paths["model"])
            return True
        except Exception:
            return False
