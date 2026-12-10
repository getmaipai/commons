# Placement: host body (a plain helper for the dashboard and the install page; no Home code)
"""The QR component: a QR code as one inline SVG, made here with segno (BSD-3-Clause).

Error correction M, a quiet zone of 4 modules, ``role="img"`` and an ``aria-label``. The SVG holds no script, no link, no image file and no outside
address (only the XML namespace), and nothing is fetched to make it. The dark squares default to ``currentColor`` and the light ones to transparent, so
the page's own colors show through; a card around it (``.qr`` in maipai_bot_host's settings_ui_p_qr) keeps it readable in dark mode.

``route`` is the body of ``GET <api prefix>/qr?text=...&label=...`` (the bot's settings page calls it): at most 256 characters of text.
"""

from __future__ import annotations

import io
import json
import re
from urllib.parse import parse_qs
from xml.sax.saxutils import quoteattr

import segno

MAX_TEXT = 256
MAX_LABEL = 160
QUIET_ZONE = 4
SVG = "image/svg+xml; charset=utf-8"
JSON = "application/json"

# A color goes into an attribute, so only plain forms pass: #rgb, #rrggbb, #rrggbbaa, a color name (currentColor too) or rgb()/hsl() with numbers.
_COLOR = re.compile(r"^(#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,24}|(?:rgb|rgba|hsl|hsla)\([0-9 ,.%/]{1,40}\))$")
_DARK_STAND_IN, _LIGHT_STAND_IN = "#010203", "#fefdfc"  # segno knows only hex and named colors; these are swapped for the caller's value


def _color(value: str, what: str) -> str:
    if not _COLOR.match(value or ""):
        raise ValueError(
            f"The {what} color {value!r} is not a plain color. Use a name such as currentColor or transparent, a hex value such as #112233, or rgb(0, 0, 0)."
        )
    return value


def svg(text: str, *, label: str, scale: int = 6, dark: str = "currentColor", light: str = "transparent") -> str:
    """The QR code of ``text`` as an inline SVG string. ``light='transparent'`` draws no background."""
    if not text:
        raise ValueError("The text for the QR code is empty. Pass the address or words the code should hold.")
    if len(text) > MAX_TEXT:
        raise ValueError(
            f"The text for the QR code is {len(text)} characters long and the limit is {MAX_TEXT} characters. Pass a shorter text."
        )
    if not 1 <= int(scale) <= 40:
        raise ValueError(f"The QR scale {scale} is outside 1 to 40. Pass a scale in that range.")
    dark, light = _color(dark, "dark"), _color(light, "light")
    out = io.BytesIO()
    segno.make(text, error="m", boost_error=False).save(
        out,
        kind="svg",
        xmldecl=False,
        nl=False,
        scale=int(scale),
        border=QUIET_ZONE,
        svgns=True,
        dark=_DARK_STAND_IN,
        light=None if light.lower() == "transparent" else _LIGHT_STAND_IN,
    )
    markup = out.getvalue().decode("ascii")
    markup = markup.replace(f'"{_DARK_STAND_IN}"', f'"{dark}"').replace(f'"{_LIGHT_STAND_IN}"', f'"{light}"')
    size = re.search(r'width="(\d+)" height="(\d+)"', markup)
    view = f' viewBox="0 0 {size.group(1)} {size.group(2)}"' if size else ""
    return markup.replace("<svg ", f'<svg role="img" aria-label={quoteattr(label)}{view} ', 1)


def route(query: str) -> tuple[int, str, bytes]:
    """(status, content type, body) for ``GET <api prefix>/qr``: the SVG, or a plain JSON error that says what to send."""
    values = parse_qs(query or "", keep_blank_values=True)
    text = (values.get("text") or [""])[0]
    label = ((values.get("label") or [""])[0] or "QR code")[:MAX_LABEL]
    try:
        return 200, SVG, svg(text, label=label).encode("utf-8")
    except ValueError as error:
        message = str(error)
        if not text:
            message = "Send the text to turn into a QR code as ?text=..., for example ?text=http://192.0.2.10:8051&label=Open the page."
        return 400, JSON, json.dumps({"error": message}).encode()
