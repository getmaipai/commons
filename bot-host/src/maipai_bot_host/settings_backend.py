# ruff: noqa: E501
"""The settings page's shared backend: the routes every bot serves, as a base class a bot extends.

``SettingsBackendBase`` implements the backend the settings server calls (``settings_server.SettingsBackendLike``): ``route_get`` and
``route_post`` look the address up in a route table and run the method it names. The table is two class-level dicts, ``routes_get`` and
``routes_post``: address -> method name (or a function taking the backend first). A bot's subclass extends or overrides them:

    class SettingsBackend(SettingsBackendBase):
        routes_get = {**SettingsBackendBase.routes_get, "/unit/": "_unit_get"}

Keys are addresses under the identity's ``api_prefix`` ("/phone-link" is ``<api_prefix>/phone-link``); a key that starts with "~" is the
exact address with no prefix ("~/health", "~/settings"). A key that ends with "/" matches every address that starts with it (the longest
wins); any other key matches that address only. A method returns what the server accepts (``None`` for an address it does not answer).

What a bot supplies comes in through ``BackendDeps`` (never an import of the bot's package): how to read its config, the voice picker, the
health document, its version, its brain adapters. The bot's own routes (unit pages, pairing, install, its own state) stay in its subclass.

Nothing here imports a bot or a heavy package when the module loads; each route imports what it needs when it runs.
"""

from __future__ import annotations

import base64
import binascii
import functools
import importlib
import io
import json
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any
from urllib.parse import unquote

from maipai_bot_host import capabilities, identity, services
from maipai_bot_host.i18n import normalize, t

JSON = "application/json"
HTML = "text/html; charset=utf-8"
TOKEN_ACCESS = "token"  # a settings-token login: the settings pages, not the controls that stay on the host computer
NOT_FOUND = "not found"


class StreamingRoute:
    """A streamed GET reply: the server writes each chunk as it comes."""

    def __init__(self, status: int, content_type: str, chunks: Any) -> None:
        self.status, self.content_type, self.chunks = status, content_type, chunks


@dataclass
class BackendDeps:
    """What a bot hands the shared backend. Every field is optional; a missing one turns its route off or takes the shared default."""

    # () -> the bot's whole config model, read on every call (``.packages.<name>.enabled``, ``.brain``, ...). None: ``services.get("load_config")``.
    load_config: Callable[[], Any] | None = None
    # (path) -> the bot's config read from that robot.toml, never creating a starter file. None: the voice list has no [llm] to read.
    load_config_at: Callable[[Path], Any] | None = None
    # () -> the robot.toml the package switches write. None: ``maipai_bot_host.config.example_config_path``. Read on every call.
    config_path: Callable[[], Path] | None = None
    # (llm: () -> [llm] config or None) -> the Voice page's picker (list, download, stop, test). None: ``voice_picker.VoicePicker`` with no voice link.
    voice_picker_factory: Callable[[Callable[[], Any | None]], Any] | None = None
    # () -> the host's health document (``health.build_health``). None: the health routes answer nothing until ``backend.health`` is set.
    health: Callable[[], dict[str, Any]] | None = None
    # () -> the host version shown in the state. None: the installed version of ``identity.dist_name``, or "".
    host_version: Callable[[], str] | None = None
    # The folder that holds ``brand/`` (the pictures served at /assets/brand/<name>). None: no picture is served.
    assets_dir: Path | None = None
    # brain_setup.controller.BrainSetup (the Brain page). The host may also set ``backend.brain_setup`` later.
    brain_setup: Any = None
    # True: any address under a package switch ("/web-search/other") is answered 403 to a non-admin, not "not found".
    switch_prefix_refusal: bool = False


# switch address -> (package name in config.packages, needs-On-or-Off text, refusal when the built-in model is not chosen, failure text, refuse even when turning off, after turning off)
_SWITCHES: dict[str, tuple[str, str, str, str, bool, str]] = {
    "/web-search/set": (
        "web_search",
        "The Web search switch needs On or Off. Choose a setting and try again.",
        "Web search works only with the built-in local model. Choose MaiPai Mini AI, then try again.",
        "Web search was not changed. {error}",
        True,
        "",
    ),
    "/smarter-understanding/set": (
        "smarter_understanding",
        "The Smarter understanding switch needs On or Off. Choose a setting and try again.",
        "Smarter understanding works only with the built-in local model. Choose MaiPai Mini AI, then try again.",
        "The Smarter understanding setting was not changed. {error}",
        False,
        "_stop_smarter",
    ),
    "/recent-chats/set": (
        "recent_chats",
        "The recent chat switch needs On or Off. Choose a setting and try again.",
        "Recent chat review works only with the built-in local model. Choose MaiPai Mini AI, then try again.",
        "The recent chat setting was not changed. {error}",
        False,
        "_clear_recent_chats",
    ),
    "/chat-memory/set": (
        "chat_memory",
        "The Remember things switch needs On or Off. Choose a setting and try again.",
        "Remembering what you say works only with the built-in local model. Choose MaiPai Mini AI, then try again.",
        "The Remember things setting was not changed. {error}",
        False,
        "",
    ),
}
_COACH_ACTIONS = ("lesson", "cards", "seen", "quiz", "grade", "progress", "more-cards", "forget")


def _package_error(module: str, name: str) -> type[BaseException]:
    """The error class a package raises for a plain refusal (``CoachError``, ``InterpreterError``), found when needed. A host without the package gets a class nothing raises."""
    try:
        return getattr(importlib.import_module(module), name)
    except (ImportError, AttributeError):
        return type(f"No{name}", (Exception,), {})


class SettingsBackendBase:
    """The routes both bots serve. Subclass it, extend ``routes_get`` / ``routes_post`` and add the bot's own methods."""

    token_access = TOKEN_ACCESS  # what the shared server passes as "admin" for a settings-token login
    language = "en"
    deps: BackendDeps = BackendDeps()
    # The package objects the host sets only when each is switched on, and the host's own callbacks (all set by the host after construction).
    health: Callable[[], dict[str, Any]] | None = None
    brain_setup: Any = None
    service_state: Any = None  # () -> {"can_install": bool}
    service_handover: Any = None  # () -> {"ok", "message"}: starts the handover to the service
    language_coach: Any = None
    wakeword: Any = None
    interpreter: Any = None
    phone_link: Callable[[], dict[str, Any]] | None = None  # {"lan", "base", "token"} for the phone login link
    host_address = ""
    _voice_picker: Any = None

    # The picture folders under the assets folder: the file kinds each one may serve. Only a plain file name of a listed kind is served.
    ASSET_KINDS: dict[str, dict[str, str]] = {"brand": {".png": "image/png"}}

    routes_get: dict[str, Any] = {
        "/qr": "_qr_get",
        "~/assets/brand/": "_brand_get",
        "/wakeword": "_wakeword_get",
        "/wakeword/": "_wakeword_get",
        "/interpreter": "_interpreter_get",
        "/web-search": "_web_search_get",
        "/voices": "_voices_get",
        "/smarter-understanding": "_smarter_get",
        "/recent-chats": "_recent_chats_get",
        "/chat-memory": "_chat_memory_get",
        "/language-coach": "_language_coach_get",
        "/health": "_health_get",
        "/network": "_network_get",
        "/time": "_time_get",
        "~/health": "_health_get",
        "/brain": "_brain_get",
        "~/brain": "_brain_get",
        "/brain/mini-ai": "_mini_ai_get",
        "/phone-link": "_phone_link_get",
        "/settings": "_settings_get",
        "~/settings/": "_settings_get",
        "~/settings": "_settings_get",
    }
    routes_post: dict[str, Any] = {
        "/web-search/set": "_switch_post",
        "/smarter-understanding/set": "_switch_post",
        "/recent-chats/set": "_switch_post",
        "/chat-memory/set": "_switch_post",
        "/smarter-understanding/download": "_smarter_download_post",
        "/chat-memory/forget": "_chat_memory_forget_post",
        "/web-search": "_switch_catchall_post",
        "/web-search/": "_switch_catchall_post",
        "/smarter-understanding": "_switch_catchall_post",
        "/smarter-understanding/": "_switch_catchall_post",
        "/recent-chats": "_switch_catchall_post",
        "/recent-chats/": "_switch_catchall_post",
        "/chat-memory": "_switch_catchall_post",
        "/chat-memory/": "_switch_catchall_post",
        "/voices/download": "_voices_post",
        "/voices/stop": "_voices_post",
        "/voice/test": "_voices_post",
        "/service/keep-running": "_keep_running_post",
        "/interpreter/": "_interpreter_post",
        "/language-coach/": "_language_coach_route_post",
        "/wakeword/": "_wakeword_route_post",
        "/brain/": "_brain_route_post",
        "/network/": "_network_post",
        "/time": "_time_post",
        "/time/": "_time_post",
    }

    def __init__(self, deps: BackendDeps | None = None, *, host_address: str = "", language: str = "en") -> None:
        self.deps = deps or BackendDeps()
        self.health = self.deps.health
        self.brain_setup = self.deps.brain_setup
        self.host_address = host_address
        self.language = normalize(language)

    # -- the table -----------------------------------------------------------------------------------------------------------
    def _find(self, table: dict[str, Any], path: str) -> Any:
        """The handler for an address: an exact key first, else the longest key that ends with "/" and starts the address."""
        prefix = identity.current().api_prefix
        best: tuple[int, Any] | None = None
        for key, handler in table.items():
            address = key[1:] if key.startswith("~") else prefix + key
            if address == path:
                return handler
            if address.endswith("/") and path.startswith(address) and (best is None or len(address) > best[0]):
                best = (len(address), handler)
        return best[1] if best else None

    def _bind(self, handler: Any) -> Callable[..., Any]:
        return getattr(self, handler) if isinstance(handler, str) else functools.partial(handler, self)

    def route_get(self, path: str, lang: str, local_admin: Any, query: str = "") -> Any:
        """(status, content type, body), a ``StreamingRoute``, or None when no route answers. ``query`` is the raw query string."""
        handler = self._find(self.routes_get, path)
        return None if handler is None else self._bind(handler)(path, lang, local_admin, query)

    def route_post(self, path: str, body: dict[str, Any], local_admin: Any) -> tuple[int, dict[str, Any]] | None:
        """(status, JSON payload) or None when no route answers."""
        handler = self._find(self.routes_post, path)
        return None if handler is None else self._bind(handler)(path, body, local_admin)

    # -- helpers -------------------------------------------------------------------------------------------------------------
    def _suffix(self, path: str) -> str:
        """The address with the identity's API prefix taken off."""
        prefix = identity.current().api_prefix
        return path[len(prefix) :] if path.startswith(prefix) else path

    @staticmethod
    def _json(status: int, payload: Any) -> tuple[int, str, bytes]:
        return status, JSON, json.dumps(payload).encode()

    def _local_only(self, lang: str) -> tuple[int, str, bytes]:
        return self._json(403, {"error": t(lang, "settings.local_only")})

    def _post_lang(self, body: dict[str, Any]) -> str:
        """The language of a POST: the body's ``lang``, else the page's."""
        return normalize(str(body.get("lang", "")) or self.language)

    def _refused(self, lang: str) -> tuple[int, dict[str, Any]]:
        return 403, {"error": t(lang, "settings.local_only")}

    def _config(self) -> Any:
        load = self.deps.load_config or services.get("load_config")
        if load is None:
            raise RuntimeError(
                "No config reader is set. The bot passes BackendDeps(load_config=...) or calls services.configure({'load_config': ...})."
            )
        return load()

    def _config_path(self) -> Path:
        if self.deps.config_path is not None:
            return Path(self.deps.config_path())
        from maipai_bot_host.config import example_config_path

        return example_config_path()

    def host_version(self) -> str:
        if self.deps.host_version is not None:
            return self.deps.host_version()
        try:
            from importlib.metadata import version

            return version(identity.current().dist_name)
        except Exception:
            return ""

    def render_page(self, lang: str | None) -> bytes:
        """The whole settings page for one language, drawn by the shared engine from the bot's table. A bot overrides this to add its own tokens."""
        from maipai_bot_host import settings_ui

        return settings_ui.render_page(lang)

    @property
    def voice_picker(self) -> Any:
        """The Voice page's list, downloads and test sentence; built on first use."""
        if self._voice_picker is None:
            factory = self.deps.voice_picker_factory
            if factory is not None:
                self._voice_picker = factory(self._llm_config)
            else:
                from maipai_bot_host.voice_picker import VoicePicker

                self._voice_picker = VoicePicker(llm=self._llm_config, voice_link=lambda: None)
        return self._voice_picker

    def _llm_config(self) -> Any | None:
        """[llm] from robot.toml, or None when the file is missing or unreadable (reading never creates a starter file)."""
        path = getattr(self.brain_setup, "config_path", None)
        load = self.deps.load_config_at
        if load is None or not path or not Path(path).is_file():
            return None
        try:
            return load(Path(path)).llm
        except Exception:
            return None

    def state(self, lang: str | None = None) -> dict[str, Any]:
        """What the page reads at /settings under the API prefix. A bot adds fields in ``state_extras`` or replaces the method."""
        return {
            "host_address": self.host_address,
            "language": normalize(lang or self.language),
            "host_version": self.host_version(),
            **self.state_extras(),
        }

    def state_extras(self) -> dict[str, Any]:
        return {}

    # -- pictures --------------------------------------------------------------------------------------------------------------
    def _asset(self, folder: str, name: str) -> tuple[int, str, bytes]:
        """One picture of ``assets_dir/<folder>``: only a plain file name of a listed kind, no path and no other folder."""
        kinds = self.ASSET_KINDS.get(folder, {})
        root = self.deps.assets_dir
        kind = kinds.get(Path(name).suffix) if name and name == Path(name).name and name not in {".", ".."} else None
        target = Path(root) / folder / name if root is not None else None
        if kind is None or target is None or not target.is_file():
            return 404, "text/plain; charset=utf-8", b"That picture is not here."
        return 200, kind, target.read_bytes()

    def _brand_asset(self, name: str) -> tuple[int, str, bytes]:
        return self._asset("brand", name)

    def _brand_get(self, path: str, lang: str, admin: Any, query: str) -> tuple[int, str, bytes]:
        return self._brand_asset(path[len("/assets/brand/") :])

    # -- GET routes ----------------------------------------------------------------------------------------------------------
    def _qr_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        """The QR code of a short text, for the dashboard; no cross-origin header is ever sent, so another page cannot read it."""
        if not admin:
            return self._local_only(lang)
        from maipai_bot_host import qr

        return qr.route(query)

    def _wakeword_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        if self.wakeword is None:
            return self._json(200, {"enabled": False})
        if admin is not True:
            return self._local_only(lang)
        word = unquote(path[len(identity.current().api_prefix + "/wakeword") + 1 :])
        try:
            return self._json(200, self.wakeword.state(word))
        except ValueError as error:
            return self._json(400, {"error": str(error)})

    def _interpreter_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        if self.interpreter is None:
            return self._json(200, {"enabled": False})
        if admin is not True:
            return self._local_only(lang)
        return self._json(200, self.interpreter.view())

    def _web_search_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        if admin is not True:
            return self._local_only(lang)
        try:
            from maipai_bot_host.brain.local_tools import built_in_model_active

            config = self._config()
            enabled = config.packages.web_search.enabled
            available = built_in_model_active(config)
        except Exception:
            enabled = False
            available = False
        return self._json(200, {"enabled": True, "active": enabled, "available": available})

    def _voices_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        if admin is not True:
            return self._local_only(lang)
        return self._json(200, self.voice_picker.view())

    def _smarter_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        if admin is not True:
            return self._local_only(lang)
        try:
            from maipai_bot_host.brain import intent_router
            from maipai_bot_host.brain.local_tools import built_in_model_active
            from maipai_bot_host.brain_setup import catalog

            config = self._config()
            available = built_in_model_active(config)
            setup = self.brain_setup
            installed = setup.installer.embed_present() if setup is not None else intent_router.SERVICE.installed()
            state = setup.installer.embed_state() if setup is not None else {}
            downloading = state.get("state") == "downloading"
            view = {
                "enabled": True,
                "active": config.packages.smarter_understanding.enabled,
                "available": available,
                "installed": installed,
                "download_bytes": catalog.EMBED_MODEL.size,
                "memory_mb": catalog.EMBED_MEMORY_MB,
                "downloading": downloading,
                "percent": state.get("percent", 0) if downloading else 0,
                "status": intent_router.SERVICE.status()["state"],
            }
        except Exception:
            view = {"enabled": True, "active": False, "available": False, "installed": False}
        return self._json(200, view)

    def _package_flag(self, package: str) -> tuple[bool, bool]:
        """(available, enabled) for a switch that works only with the built-in local model."""
        try:
            from maipai_bot_host.brain.local_tools import built_in_model_active

            config = self._config()
            return built_in_model_active(config), bool(getattr(config.packages, package).enabled)
        except Exception:
            return False, False

    def _recent_chats_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        return self._flag_get("recent_chats", lang, admin)

    def _chat_memory_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        return self._flag_get("chat_memory", lang, admin)

    def _flag_get(self, package: str, lang: str, admin: Any) -> Any:
        if admin is not True:
            return self._local_only(lang)
        available, enabled = self._package_flag(package)
        return self._json(200, {"enabled": True, "active": enabled, "available": available})

    def _language_coach_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        coach = self.language_coach
        if coach is None:
            return self._json(200, {"enabled": False})
        if admin is not True:
            return self._local_only(lang)
        return self._json(200, coach.view())

    def _health_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        if self.health is None:
            return None
        if admin is not True:
            return self._local_only(lang)
        from maipai_bot_host import health as health_mod

        doc = self.health()
        if self.service_state is not None:
            doc = {**doc, "service": self.service_state()}
        if path == "/health":
            return 200, HTML, health_mod.render_page(doc)
        return self._json(200, doc)

    def _network_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        if self.health is None or not capabilities.supports("network_page"):
            return None
        if admin is not True:
            return self._local_only(lang)
        from maipai_bot_host import network_page

        return self._json(200, network_page.view(self.health()))

    def _time_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        if not capabilities.supports("time_page"):
            return None
        if admin is not True:
            return self._local_only(lang)
        from urllib.parse import parse_qs

        from maipai_bot_host import time_page

        unit = (parse_qs(query).get("unit") or [""])[0]
        return self._json(200, time_page.view(unit, lang))

    def _time_post(self, path: str, body: dict[str, Any], admin: Any) -> tuple[int, dict[str, Any]] | None:
        if not capabilities.supports("time_page"):
            return None
        if admin is not True:
            return self._refused(self._post_lang(body))
        from maipai_bot_host import time_page

        action = self._suffix(path)
        if action == "/time":
            return time_page.save_source(body)
        if action == "/time/zone":
            return time_page.save_zone(body)
        if action == "/time/test":
            return time_page.run_test(body)
        return 404, {"error": NOT_FOUND}

    def _network_post(self, path: str, body: dict[str, Any], admin: Any) -> tuple[int, dict[str, Any]] | None:
        if self.health is None or not capabilities.supports("network_page"):
            return None
        if admin is not True:
            return self._refused(self._post_lang(body))
        from maipai_bot_host import network_page

        action = self._suffix(path)
        if action == "/network/check":
            return 200, network_page.view(self.health())
        return 404, {"error": NOT_FOUND}

    def _brain_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        if self.brain_setup is None:
            return None
        if admin is not True:
            return self._local_only(lang)
        if path == "/brain":
            from maipai_bot_host.brain_page import render_brain_page

            return 200, HTML, render_brain_page()
        return self._json(200, self.brain_setup.view())

    def _mini_ai_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        """The Home page chip: light, no speed probe."""
        if self.brain_setup is None:
            return None
        if admin is not True:
            return self._local_only(lang)
        return self._json(200, self.brain_setup.mini_ai())

    def _phone_link_view(self) -> dict[str, Any]:
        """The address and QR code that log a phone in to this page (host computer only)."""
        info = self.phone_link() if self.phone_link else {"lan": False}
        if not info.get("lan"):
            return {
                "enabled": False,
                "note": "The page is for this computer only. To open it from a phone, set lan = true under [settings] in robot.toml and restart the host.",
            }
        import segno

        url = f"{info['base']}/settings?token={info['token']}"
        out = io.BytesIO()
        segno.make(url, error="m").save(out, kind="svg", xmldecl=False, nl=False, scale=6, border=2)
        return {"enabled": True, "url": url, "svg": out.getvalue().decode("ascii")}

    def _phone_link_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        if admin is not True:
            return self._local_only(lang)
        return self._json(200, self._phone_link_view())

    def _settings_get(self, path: str, lang: str, admin: Any, query: str) -> Any:
        """The page itself (/settings) and its state (<api_prefix>/settings); the host computer or a token login."""
        if not admin:
            return self._local_only(lang)
        if path == "/settings" or path.startswith("/settings/"):
            return 200, HTML, self.render_page(lang)
        return self._json(200, self.state(lang))

    # -- POST routes ---------------------------------------------------------------------------------------------------------
    def _switch_post(self, path: str, body: dict[str, Any], admin: Any) -> tuple[int, dict[str, Any]]:
        """The package switches that work only with the built-in local model: web search, smarter understanding, recent chats, chat memory."""
        if admin is not True:
            return self._refused(self.language)
        package, needs, refusal, failed, always, after = _SWITCHES[self._suffix(path)]
        enabled = body.get("enabled")
        if type(enabled) is not bool:
            return 400, {"error": needs}
        try:
            from maipai_bot_host.brain.local_tools import built_in_model_active
            from maipai_bot_host.brain_setup.modes import set_values

            if (always or enabled) and not built_in_model_active(self._config()):
                return 400, {"error": refusal}
            set_values(self._config_path(), f"packages.{package}", {"enabled": enabled})
            if not enabled and after:
                getattr(self, after)()
        except (OSError, ValueError) as error:
            return 400, {"error": failed.format(error=error)}
        return 200, {"enabled": True, "active": enabled}

    def _stop_smarter(self) -> None:
        from maipai_bot_host.brain import intent_router

        intent_router.SERVICE.shutdown()  # off costs no memory: the small model stops now

    def _clear_recent_chats(self) -> None:
        from maipai_bot_host.brain.recent_chats import clear

        clear()

    def _switch_catchall_post(self, path: str, body: dict[str, Any], admin: Any) -> tuple[int, dict[str, Any]] | None:
        """Any other address under a switch: refused for a non-admin when the bot sets the flag, else not an address."""
        if self.deps.switch_prefix_refusal and admin is not True:
            return self._refused(self.language)
        return None

    def _smarter_download_post(self, path: str, body: dict[str, Any], admin: Any) -> tuple[int, dict[str, Any]]:
        if admin is not True:
            return self._refused(self.language)
        if self.brain_setup is None:
            return 400, {"error": "MaiPai Mini AI is not set up on this computer. Open the AI page and install it first."}
        result = self.brain_setup.installer.add_embed_model()
        return (200 if result.get("ok") else 400), result

    def _chat_memory_forget_post(self, path: str, body: dict[str, Any], admin: Any) -> tuple[int, dict[str, Any]]:
        if admin is not True:
            return self._refused(self.language)
        try:
            from maipai_bot_host.brain.chat_memory_gate import forget_everything

            removed = forget_everything(self._config())
        except (OSError, ValueError) as error:
            return 400, {"error": f"Nothing was forgotten. {error} Check the notes folder, then try again."}
        return 200, {"ok": True, "removed": removed}

    def _voices_post(self, path: str, body: dict[str, Any], admin: Any) -> Any:
        if admin is not True:
            return self._refused(self.language)
        suffix = self._suffix(path)
        if suffix == "/voice/test":
            return self.voice_picker.test(body)
        if suffix == "/voices/stop":
            return 200, self.voice_picker.stop()
        return self.voice_picker.download(body.get("id"))

    def _keep_running_post(self, path: str, body: dict[str, Any], admin: Any) -> tuple[int, dict[str, Any]] | None:
        if self.service_handover is None:
            return None
        if admin is not True:
            return self._refused(self._post_lang(body))
        if body.get("confirm") is not True:
            return 400, {"error": "Press Confirm to keep the host running. Nothing was changed."}
        state = self.service_state() if self.service_state is not None else {}
        if not (state or {}).get("can_install"):
            return 400, {"error": "The host already runs as a service, or this computer is not supported. Nothing was changed."}
        return 200, self.service_handover()

    def _interpreter_post(self, path: str, body: dict[str, Any], admin: Any) -> tuple[int, dict[str, Any]] | None:
        if self.interpreter is None:
            return None
        if admin is not True:
            return self._refused(self._post_lang(body))
        if self._suffix(path) != "/interpreter/set":
            return 404, {"error": NOT_FOUND}
        try:
            return 200, self.interpreter.set(active=body.get("active"), target=body.get("target"), speak=body.get("speak"))
        except _package_error("maipai_packages.interpreter", "InterpreterError") as error:
            return 400, {"error": str(error)}

    def _language_coach_route_post(self, path: str, body: dict[str, Any], admin: Any) -> tuple[int, dict[str, Any]] | None:
        if self.language_coach is None:
            return None
        if admin is not True:
            return self._refused(self._post_lang(body))
        return self._language_coach_post(self._suffix(path)[len("/language-coach/") :], body)

    def _language_coach_post(self, action: str, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        """The language coach actions: lesson, cards, seen, quiz, grade, progress, more-cards, forget."""
        coach = self.language_coach
        language, person = str(body.get("language") or ""), str(body.get("person") or "")
        if action not in _COACH_ACTIONS:
            return 404, {"error": NOT_FOUND}
        if not language:
            return 400, {"error": "Pick a language, then try again."}
        try:
            if action == "lesson":
                return 200, coach.lesson(language, person)
            if action == "cards":
                return 200, coach.cards(language, str(body.get("topic") or ""), person)
            if action == "seen":
                return 200, {"ok": True, "seen": coach.mark_seen(language, person, body.get("ids") or [])}
            if action == "quiz":
                return 200, coach.quiz(language, person, str(body.get("topic") or "") or None)
            if action == "grade":
                return 200, coach.grade(language, person, body.get("answers") or [])
            if action == "progress":
                return 200, coach.progress(language, person)
            if action == "more-cards":
                return 200, {"ok": True, **coach.more_cards(language, str(body.get("topic") or ""))}
            return 200, {"ok": True, "removed": coach.forget(person, language)}
        except _package_error("maipai_packages.language_coach", "CoachError") as error:
            return 400, {"error": str(error)}

    def _wakeword_route_post(self, path: str, body: dict[str, Any], admin: Any) -> tuple[int, dict[str, Any]] | None:
        if self.wakeword is None:
            return None
        if admin is not True:
            return self._refused(self._post_lang(body))
        return self._wakeword_post(self._suffix(path)[len("/wakeword/") :], body)

    def _wakeword_post(self, action: str, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        """clip | train | install | clear, for the wake word maker package. A message is plain words; nothing is logged."""
        word = str(body.get("word", ""))
        try:
            if action == "clip":
                try:
                    wav = base64.b64decode(str(body.get("wav_b64", "")), validate=True)
                except (binascii.Error, ValueError):
                    return 400, {"error": "The recording did not arrive whole. Try recording again."}
                count = self.wakeword.store.add_clip(word, str(body.get("kind", "")), wav)
                return 200, {"count": count, **self.wakeword.state(word)}
            if action == "train":
                return 200, self.wakeword.train(word)
            if action == "install":
                return 200, {"installed": self.wakeword.install(word)}
            if action == "clear":
                self.wakeword.store.clear(word)
                return 200, self.wakeword.state(word)
        except ValueError as error:  # ClipError is a ValueError
            return 400, {"error": str(error)}
        return 404, {"error": NOT_FOUND}

    def _brain_route_post(self, path: str, body: dict[str, Any], admin: Any) -> tuple[int, dict[str, Any]] | None:
        if self.brain_setup is None:
            return None
        if admin is not True:
            return self._refused(self._post_lang(body))
        return self._brain_post(self._suffix(path)[len("/brain/") :], body)

    def _brain_post(self, action: str, body: dict[str, Any]) -> tuple[int, dict[str, Any]]:
        """The Brain page's buttons: test an address, apply a mode, install, update, stop and remove the local stack."""
        setup = self.brain_setup
        if action == "test":
            return 200, setup.test(
                str(body.get("kind", "")), str(body.get("url", "")), str(body.get("model", "")), str(body.get("api_key", ""))
            )
        if action == "apply":
            result = setup.apply(str(body.get("mode", "")), body)
            return (200 if result.get("ok") or result.get("needs_consent") else 400), result  # needs_consent is a question, not an error
        if action == "install":
            result = setup.install(str(body.get("choice", "")))
            return (200 if result.get("ok") else 400), result
        if action == "upgrade-hearing":
            result = setup.upgrade_hearing()
            return (200 if result.get("ok") else 400), result
        if action == "update":
            ids = body.get("components")
            result = setup.update([str(i) for i in ids] if isinstance(ids, list) and ids else None)
            return (200 if result.get("ok") else 400), result
        if action == "check-updates":
            result = setup.check_updates()
            return (200 if result.get("ok") else 400), result
        if action == "stop":
            setup.installer.stop()
            return 200, {"ok": True}
        if action == "remove":
            return 200, setup.remove()
        return 404, {"error": NOT_FOUND}
