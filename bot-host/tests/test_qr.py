"""The QR component: the inline SVG (qr.py) and the body of its route. The bot keeps the tests of its own route and page (backend, server, dashboard helper)."""

import json
import re
import xml.etree.ElementTree as ET

import pytest
import segno

from maipai_bot_host import qr

SVG_NS = "{http://www.w3.org/2000/svg}"


def _root(markup: str) -> ET.Element:
    return ET.fromstring(markup)


def test_svg_is_valid_xml_with_role_and_label():
    root = _root(qr.svg("http://192.0.2.10:8051/install", label="Open the install page"))
    assert root.tag == SVG_NS + "svg"
    assert root.get("role") == "img" and root.get("aria-label") == "Open the install page"


def test_the_label_is_escaped_so_it_cannot_break_out_of_the_attribute():
    label = 'a "b" <script>x</script> & c'
    root = _root(qr.svg("hello", label=label))
    assert root.get("aria-label") == label and not list(root.iter(SVG_NS + "script"))


def test_no_script_no_link_no_external_reference():
    markup = qr.svg("https://example.org/a?b=c", label="x")
    assert "<script" not in markup.lower() and "href" not in markup and "src=" not in markup and "url(" not in markup
    for node in _root(markup).iter():
        assert not {k for k in node.attrib if "href" in k or k == "src"}
    assert re.findall(r"https?://[^\"' ]+", markup) == ["http://www.w3.org/2000/svg"]  # only the XML namespace


def test_error_correction_m_and_quiet_zone_4_at_the_given_scale():
    text = "http://192.0.2.10:8051/install"
    code = segno.make(text, error="m", boost_error=False)
    modules = code.symbol_size(scale=1, border=0)[0]
    root = _root(qr.svg(text, label="x", scale=5))
    assert root.get("width") == str((modules + 8) * 5)  # a quiet zone of 4 modules on each side
    assert root.get("viewBox") == f"0 0 {(modules + 8) * 5} {(modules + 8) * 5}"
    assert code.error == "M"


def test_default_colors_follow_the_page_and_the_arguments_change_them():
    default = qr.svg("hello", label="x")
    assert 'stroke="currentColor"' in default and "fill=" not in default  # transparent light: no background shape
    custom = qr.svg("hello", label="x", dark="#112233", light="#ffeedd")
    assert 'stroke="#112233"' in custom and 'fill="#ffeedd"' in custom
    assert 'stroke="rebeccapurple"' in qr.svg("hello", label="x", dark="rebeccapurple")


@pytest.mark.parametrize("bad", ['red" onload="x', "url(http://x)", "", "a;b", "<b>"])
def test_a_color_that_could_carry_markup_is_refused_with_a_fix(bad):
    with pytest.raises(ValueError, match="color.*Use"):
        qr.svg("hello", label="x", dark=bad)


def test_text_limits():
    assert qr.svg("a" * 256, label="x").startswith("<svg")
    with pytest.raises(ValueError, match="256 characters"):
        qr.svg("a" * 257, label="x")
    with pytest.raises(ValueError, match="empty"):
        qr.svg("", label="x")


def test_the_route_returns_the_svg():
    status, ctype, body = qr.route("text=http%3A%2F%2F192.0.2.10%3A8051%2Finstall&label=Open%20the%20page")
    assert status == 200 and ctype.startswith("image/svg+xml")
    assert _root(body.decode()).get("aria-label") == "Open the page"


def test_the_route_refuses_empty_and_long_text_in_plain_words():
    for query in ("", "text=", "label=x"):
        status, ctype, body = qr.route(query)
        assert status == 400 and ctype.startswith("application/json") and "Send the text" in json.loads(body)["error"]
    status, _, body = qr.route("text=" + "a" * 257)
    assert status == 400 and "256 characters" in json.loads(body)["error"] and "shorter" in json.loads(body)["error"]
