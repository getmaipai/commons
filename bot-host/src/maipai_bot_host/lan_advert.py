"""The host tells the home network where a robot link is, over mDNS (zeroconf), on the LAN interfaces only.

The bot passes its own service types (the first is the label robots in the field ask for, later ones are extra labels) and TXT record.
This module owns the rest. Only private IPv4 LAN addresses are used (never loopback, link-local or Tailscale), so the multicast stays on the
home network. A host that listens on loopback only does not advertise. ``start`` never raises and never stops the host: a failure logs one
plain line. zeroconf registers with a probe that takes a moment, so a non-blocking start runs in its own thread. ``zeroconf`` is imported
only when the advert starts: a bot that turns it off costs no memory, and a missing module is a plain log line, not a crash. Nothing here
imports Home code.
"""

from __future__ import annotations

import ipaddress
import logging
import re
import socket
import threading
from collections.abc import Callable, Mapping, Sequence
from typing import Any

logger = logging.getLogger("maipai_bot_host.lan_advert")

_LAN = tuple(ipaddress.ip_network(n) for n in ("192.168.0.0/16", "10.0.0.0/8", "172.16.0.0/12"))
_ANY = {"", "0.0.0.0", "::"}


def _label(hostname: str | None, default: str = "maipai-host") -> str:
    """The first label of the host name as a DNS label (letters, digits, spaces, hyphens; at most 63 characters), or ``default``."""
    first = (hostname or "").strip().split(".")[0]
    first = re.sub(r"[^A-Za-z0-9 -]", "", first).strip()
    return first[:63] or default


def instance_name(hostname: str | None, service_type: str, default: str = "maipai-host") -> str:
    return f"{_label(hostname, default)}.{service_type}"


def _lan_only(addresses: Sequence[str]) -> list[str]:
    out: list[str] = []
    for text in addresses:
        try:
            ip = ipaddress.IPv4Address(text)
        except ValueError:
            continue
        if any(ip in net for net in _LAN) and text not in out:
            out.append(text)
    return out


def _is_loopback(host: str) -> bool:
    if host.lower() == "localhost":
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


class Advertiser:
    """Registers the service and takes it down again. ``start`` and ``stop`` never raise."""

    def __init__(
        self,
        port: int,
        *,
        service_types: Sequence[str],
        txt: Mapping[str, str],
        default_label: str = "maipai-host",
        bind_host: str = "0.0.0.0",
        hostname: str | None = None,
        addresses: Sequence[str] | None = None,
        zeroconf_module: Any = None,
        loader: Callable[[], Any] | None = None,
    ) -> None:
        self.port, self.bind_host, self._hostname, self._addresses = port, bind_host, hostname, addresses
        self._types, self._txt, self._default = tuple(service_types), dict(txt), default_label
        self._module, self._loader = zeroconf_module, loader
        self._zc: Any = None
        self._info: Any = None
        self._extra: list[Any] = []  # the same record under the compliant label
        self._thread: threading.Thread | None = None
        self._lock = threading.Lock()
        self._result = False

    def start(self, block: bool = False) -> bool:
        """Begin advertising. ``block=False`` returns at once and registers in a thread; ``block=True`` waits and says if it registered."""
        try:
            plan = self._plan()
        except Exception as error:  # the advert is a convenience: nothing here may stop the host
            self._say_failed(error)
            return False
        if plan is None:
            return False
        if block:
            self._register(*plan)
            return self._result
        self._thread = threading.Thread(target=self._register, args=plan, name="discovery-advert", daemon=True)
        self._thread.start()
        return True

    def wait(self, timeout: float | None = None) -> None:
        if self._thread is not None:
            self._thread.join(timeout)

    def stop(self) -> None:
        """Take the service down and close the sockets. Safe to call twice, or without a start."""
        self.wait(5)
        with self._lock:
            zc, info, extra, self._zc, self._info, self._extra = self._zc, self._info, list(self._extra), None, None, []
        if zc is None:
            return
        for step, args in tuple((zc.unregister_service, (one,)) for one in (info, *extra)) + ((zc.close, ()),):
            try:
                step(*args)
            except Exception:
                logger.debug("The network advertisement did not close cleanly.", exc_info=True)

    def _plan(self) -> tuple[list[str], str] | None:
        host = self.bind_host.strip()
        if _is_loopback(host):
            logger.info(
                "The host listens on %s only, so robots cannot find it on the network. "
                "Set the host's listen address to 0.0.0.0 to let robots connect, then restart.",
                host,
            )
            return None
        if self._addresses is None:
            from maipai_bot_host import host_address

            self._addresses = host_address.lan_ipv4s()
        lan = _lan_only(self._addresses)
        if host not in _ANY and host in lan:
            lan = [host]
        if not lan:
            logger.info(
                "This computer has no home network address, so the network advertisement is off. "
                "Connect it to your home network and restart the host."
            )
            return None
        name = self._hostname
        if name is None:
            try:
                name = socket.gethostname()
            except OSError:
                name = ""
        return lan, name

    def _register(self, interfaces: list[str], hostname: str) -> None:
        zc = None
        try:
            module = self._module
            if module is None:
                module = self._loader() if self._loader else _load_zeroconf()
            zc = module.Zeroconf(interfaces=interfaces, ip_version=module.IPVersion.V4Only)
            label = _label(hostname, self._default)
            server = f"{label.replace(' ', '-')}.local."
            addresses = [socket.inet_aton(a) for a in interfaces]
            infos = [
                module.ServiceInfo(kind, f"{label}.{kind}", port=self.port, properties=dict(self._txt), addresses=addresses, server=server)
                for kind in self._types
            ]
            # The first label is the one robots in the field ask for; a name over 15 characters fails zeroconf's strict check,
            # so it registers with strict=False. Later labels (the compliant ones) are best effort.
            zc.register_service(infos[0], strict=False)
            info, extra = infos[0], []
            for more in infos[1:]:
                try:
                    zc.register_service(more, strict=False)
                    extra.append(more)
                except Exception:
                    logger.debug("An extra service label did not register.", exc_info=True)
        except Exception as error:
            if zc is not None:
                try:
                    zc.close()
                except Exception:
                    logger.debug("The network advertisement did not close cleanly.", exc_info=True)
            self._say_failed(error)
            return
        with self._lock:
            self._zc, self._info, self._extra, self._result = zc, info, extra, True
        logger.info(
            "Robots can find this computer on the home network as %s on port %s.",
            info.name if hasattr(info, "name") else self._types[0],
            self.port,
        )

    @staticmethod
    def _say_failed(error: Exception) -> None:
        logger.warning(
            "Robots cannot find this computer by itself: the network advertisement did not start (%s). "
            "Type this computer's address on the robot's setup page, or turn the advertisement off in the settings to stop this message.",
            error,
        )


def _load_zeroconf() -> Any:
    import zeroconf

    return zeroconf


def start_from_config(
    enabled: bool, bind_host: str, port: int, *, service_types: Sequence[str], txt: Mapping[str, str], **kw: Any
) -> Advertiser | None:
    """What the host calls at start: None when the advertisement is off, else a started Advertiser (the caller calls ``stop`` on exit)."""
    if not enabled:
        return None
    advert = Advertiser(port, service_types=service_types, txt=txt, bind_host=bind_host, **kw)
    advert.start()
    return advert
