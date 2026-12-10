# ruff: noqa: E501
# Placement: host dashboard (the QR helper; the route is <api prefix>/qr in the bot's settings_page.py, the drawing is qr.py)
"""``qrEl(text, label)``: a node that shows a QR code of ``text``. Other pages call it (for example the address card and the phone login link).

It returns a ``div.qr`` at once and fills it when the host's ``<api prefix>/qr`` answers (the SVG is made on the host, never by a service on the internet).
The card is a light square with padding and dark modules, so a phone camera reads it on a dark page too. The CSS goes into the page the first time ``qrEl``
is called, so no shared stylesheet is edited. If the host cannot make the code, the card says so in the page's own words and shows the text so it can be typed."""

from __future__ import annotations

import json

CSS = """
.qr{display:inline-block;box-sizing:border-box;max-width:100%;padding:12px;border-radius:12px;background:#fff;color:#000;line-height:0;box-shadow:0 0 0 1px var(--sep)}
.qr svg{display:block;width:100%;max-width:220px;height:auto;min-width:120px}
.qr:empty{width:144px;height:144px}
.qr .qrx{display:block;max-width:220px;padding:8px;font:500 13px/1.4 var(--font);color:#000;word-break:break-all;line-height:1.4}
"""

_JS = r"""
/* ---- the QR helper (settings_ui_p_qr.py) ---- */
const QRCSS=__QRCSS__;
function qrEl(text,label){
  if(!document.getElementById('qrcss')){const st=document.createElement('style');st.id='qrcss';st.textContent=QRCSS;document.head.append(st)}
  const box=h('div',{class:'qr'});
  const fail=()=>{box.replaceChildren(h('span',{class:'qrx'},T('net_error')+' '+String(text)))};
  fetch('__API__/qr?text='+encodeURIComponent(String(text))+'&label='+encodeURIComponent(String(label||'')),{credentials:'same-origin'})
    .then(r=>r.ok?r.text():Promise.reject(new Error('qr '+r.status)))
    .then(markup=>{const root=new DOMParser().parseFromString(markup,'image/svg+xml').documentElement;
      if(!root||root.nodeName!=='svg'||root.querySelector('script,foreignObject,image,a'))throw new Error('qr shape');
      box.replaceChildren(document.importNode(root,true))})
    .catch(fail);
  return box}
"""



def js() -> str:
    """The helper's script, with ``__API__`` filled from the bot's identity (read on every call, nothing cached)."""
    from maipai_bot_host import identity

    return _JS.replace("__QRCSS__", json.dumps(CSS.strip())).replace("__API__", identity.current().api_prefix)
