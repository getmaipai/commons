"""Route Home calls through the roles leased to this bot.

A hosted bot talks to Home on one port per role (voice, vision, control, avatar) when Home leases a port range; otherwise
everything goes to the one configured address. ``role_for`` maps a call to its role from the route table (the shared
``robot-network`` vocabulary, packaged in ``data/`` and checked against ``spec`` by a test);
``HubPorts`` picks the base address for a role, refreshes the lease
from ``/api/devices/me/hub-endpoints`` when a port is missing or refused, and caches it in ``state_path``.
"""

from __future__ import annotations

import json
import re
import threading
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit

PORT_MIN, PORT_MAX = 62900, 62999  # the range Home leases role ports from (the robot-network vocabulary)
GRANT_ROLES = {"mic": "voice", "speaker": "voice", "camera": "vision"}
TABLE = Path(__file__).with_name("data") / "robot-network.json"
ROUTES = json.loads(TABLE.read_text())["routes"]


def role_for(method, path, routes=ROUTES):
    """The role a call goes through: voice, vision or control (the default for a path no route names)."""
    path = urlsplit(path).path
    for route in routes:
        pattern = route["path"]
        pattern = re.sub(r":\w+", r"[^/]+", pattern)
        if route["method"] == method.upper() and re.fullmatch(pattern, path):
            return GRANT_ROLES.get(route["grant"], "control")
    return "control"


class HubPorts:
    def __init__(self, configured, routes=None, state_path=None, opener=urllib.request.urlopen, auth_headers=None):
        self.configured = configured.rstrip("/")
        parsed = urlsplit(self.configured)
        try:
            self.leased = PORT_MIN <= parsed.port <= PORT_MAX
        except TypeError:
            self.leased = False
        self.host = parsed.hostname or ""
        self.scheme = parsed.scheme or "http"
        self.control = self.configured
        self.opener = opener
        # Called for each refresh: the headers (a session Cookie or a Bearer token) the gateway needs on /api/devices/me/*.
        self.auth_headers = auth_headers
        self.routes = ROUTES if routes is None else routes
        if state_path is None:
            raise ValueError("HubPorts needs a state_path to cache the leased ports in; pass a file in this bot's state folder")
        self.state_path = Path(state_path)
        self.ports = {}
        self.lock = threading.RLock()
        if self.leased:
            self.refresh_if_cached()

    def refresh_if_cached(self):
        try:
            data = json.loads(self.state_path.read_text())
            if data.get("control") == self.control:
                self.ports = data.get("ports", {})
        except (OSError, ValueError, AttributeError):
            pass

    def refresh(self):
        headers = {"Origin": self.control}
        if self.auth_headers is not None:
            headers.update(self.auth_headers())
        request = urllib.request.Request(self.control + "/api/devices/me/hub-endpoints", headers=headers)
        with self.opener(request, timeout=8) as response:
            data = json.loads(response.read().decode())
        entries = data.get("endpoints", []) if isinstance(data, dict) else []
        ports = {}
        for item in entries:
            if isinstance(item, dict):
                ports.update(item.get("ports", {}))
        if isinstance(data, dict):
            ports.update(data.get("ports", {}))
        self.ports = ports
        self.state_path.parent.mkdir(parents=True, exist_ok=True)
        self.state_path.write_text(json.dumps({"control": self.control, "ports": ports}))

    def base_for(self, role):
        if not self.leased or role == "control":
            return self.control
        port = self.ports.get(role)
        if port is None:
            self.refresh()
            port = self.ports.get(role)
        if port is None:
            raise RuntimeError(f"Home did not provide a {role} port; check this bot's leased endpoints and retry")
        return f"{self.scheme}://{self.host}:{int(port)}"

    def base_for_known(self, role):
        """Return a cached endpoint without doing network I/O during startup."""
        if not self.leased or role == "control":
            return self.control
        port = self.ports.get(role)
        return f"{self.scheme}://{self.host}:{int(port)}" if port is not None else self.control

    def url_for(self, method, path):
        return self.base_for(role_for(method, path, self.routes)) + path

    def origin_for(self, method, path):
        return self.base_for(role_for(method, path, self.routes))

    def request(self, request, **kwargs):
        original = request.full_url
        try:
            return self.opener(request, **kwargs)
        except (OSError, urllib.error.URLError, ConnectionError):
            if not self.leased:
                raise
            self.refresh()
            parsed = urlsplit(original)
            path = parsed.path
            target = self.base_for(role_for(request.get_method(), path, self.routes))
            request.full_url = target + path + (("?" + parsed.query) if parsed.query else "")
            request.headers["Origin"] = target
            return self.opener(request, **kwargs)

    def open_role(self, method, path, **kwargs):
        role = role_for(method, path, self.routes)
        target = self.base_for(role)
        request = urllib.request.Request(target + path, method=method, headers={"Origin": target})
        try:
            return self.opener(request, **kwargs)
        except (OSError, urllib.error.URLError, ConnectionError):
            if not self.leased:
                raise
            with self.lock:
                self.refresh()
            target = self.base_for(role)
            request.full_url = target + path
            request.headers["Origin"] = target
            return self.opener(request, **kwargs)

    def open(self, request, **kwargs):
        return self.request(request, **kwargs)
