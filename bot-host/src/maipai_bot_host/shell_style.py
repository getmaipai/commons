# ruff: noqa: E501
"""The one look of the dashboard: a sidebar (six items by default: Home, Personalize, AI, Network, Control, System; a bot may set its own
through ``BotIdentity.nav``, read by ``nav()``), a wide search field, one column of
rounded groups. A bot's settings page and the pages wrapped by ``dashboard_shell`` both use these tokens, the sidebar and the search field,
so there is one definition of each. What is bot-specific (the brand mark and the brand title) comes from ``identity.BotIdentity``,
read on every call, so a bot can configure it in its package ``__init__``."""

from __future__ import annotations

import html

from maipai_bot_host import capabilities, identity, seams

# The label of the second item. The one place to change it: the nav, the page title and the search path read this constant, and it is also the i18n key of
# ``i18n_dash.py`` (one entry per language).
# search path read this constant, and it is also the i18n key of ``i18n_dash.py`` (one entry per language).
PERSONALIZE_LABEL = "Personalize"
# The label of the first item (the dashboard of all robots). The same rule: one constant, one i18n key.
HOME_LABEL = "Home"
# The label of the third item (AI is its own section, away from System and Control). The same rule: one constant, one i18n key.
AI_LABEL = "AI"
# (id, label, path, icon path). Every item is its own address: Home is "/", a settings section is "/settings/<id>", a bot page keeps its own path.
NAV: tuple[tuple[str, str, str, str], ...] = (
    ("home", HOME_LABEL, "/", "M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10"),
    (
        "personalize",
        PERSONALIZE_LABEL,
        "/settings/personalize",
        "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2 2.2.8-2.2.8L19 22l-.8-2.2-2.2-.8 2.2-.8z",
    ),
    (
        "ai",
        AI_LABEL,
        "/settings/ai",
        "M9 4a3 3 0 00-3 3 3 3 0 00-2 5 3 3 0 002 5 3 3 0 003 3h1V4zM15 4a3 3 0 013 3 3 3 0 012 5 3 3 0 01-2 5 3 3 0 01-3 3h-1V4z",
    ),
    ("network", "Network", "/settings/network", "M2 9a15 15 0 0120 0M5 13a10 10 0 0114 0M8.5 16.5a5 5 0 017 0M12 20h.01"),
    ("control", "Control", "/settings/control", "M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"),
    (
        "system",
        "System",
        "/settings/system",
        "M12 8a4 4 0 100 8 4 4 0 000-8zM3 12h2M19 12h2M12 3v2M12 19v2M5.6 5.6L7 7M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4",
    ),
)
SEARCH_PLACEHOLDER = "Search settings"


def _address(item: tuple) -> tuple[str, str, str, str]:
    """One nav item with a real address: an older ``/settings#<id>`` path becomes ``/settings/<id>``, and ``/settings#home`` becomes ``/`` (Home)."""
    ident, label, path, icon = item
    if path.startswith("/settings#"):
        section = path.split("#", 1)[1]
        path = "/" if section == "home" else f"/settings/{section}"
    return ident, label, path, icon


def nav() -> tuple[tuple[str, str, str, str], ...]:
    """The sidebar items for this bot: ``BotIdentity.nav`` when set, else the shared six (``NAV``). Read now, never at import."""
    try:
        custom = identity.current().nav
    except RuntimeError:
        custom = None
    return tuple(_address(tuple(item)) for item in custom) if custom else NAV  # type: ignore[arg-type]


def side_items() -> tuple[tuple[str, str, str, str], ...]:
    """The sidebar's items: ``nav()``, then Mind when the bot has it. The phone bar keeps ``nav()`` alone: it has no room for one more."""
    items = nav()
    if capabilities.supports("mind_view") and not any(item[0] == "mind" for item in items):
        items += (("mind", "Mind", "/mind", "M12 3a9 9 0 100 18 9 9 0 000-18zM12 8v5m0 3h.01"),)
    return items


SPONSOR_LINE = 'Support this project: <a href="https://github.com/sponsors/JesseWebDotCom">GitHub Sponsors</a>.'

CSS = """
:root{color-scheme:light dark;--bg:#f2f2f7;--grp:#fff;--grp2:#f2f2f7;--sep:#e5e5ea;--fg:#1c1c1e;--mut:#6c6c70;--ac:#0066d6;--on-ac:#fff;--ok:#1f9d55;--warn:#b26a00;--bad:#d1342b;--side:#f9f9fb;--pill:#fff;--hover:rgba(60,60,67,.07);--font:system-ui,-apple-system,"SF Pro Text","Segoe UI",Roboto,sans-serif}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]){--bg:#000;--grp:#1c1c1e;--grp2:#2c2c2e;--sep:#38383a;--fg:#f2f2f7;--mut:#98989f;--ac:#4da3ff;--on-ac:#001a33;--ok:#32d583;--warn:#f0b64a;--bad:#ff6b61;--side:#111113;--pill:#555559;--hover:rgba(235,235,245,.08)}}
:root[data-theme=dark]{color-scheme:dark;--bg:#000;--grp:#1c1c1e;--grp2:#2c2c2e;--sep:#38383a;--fg:#f2f2f7;--mut:#98989f;--ac:#4da3ff;--on-ac:#001a33;--ok:#32d583;--warn:#f0b64a;--bad:#ff6b61;--side:#111113;--pill:#555559;--hover:rgba(235,235,245,.08)}
:root[data-theme=light]{color-scheme:light}
.side{position:static;height:100%;min-height:0;overflow-y:auto;overscroll-behavior:contain;width:232px;flex:none;background:var(--side);border-right:1px solid var(--sep);padding:20px 12px;display:flex;flex-direction:column;gap:20px;box-sizing:border-box;font-family:var(--font)}
.side .brand{display:flex;align-items:center;gap:10px;padding:0 8px;font-weight:700;font-size:15px;letter-spacing:-.01em;color:var(--fg);text-decoration:none}
.side .brand img{width:30px;height:30px;display:block}
.side .nv{display:flex;flex-direction:column;gap:2px}
.side .nv a,.side .nv button{display:flex;align-items:center;gap:12px;min-height:40px;padding:0 10px;border:0;border-radius:10px;background:none;color:var(--fg);font:500 15px/1 var(--font);text-align:left;text-decoration:none;cursor:pointer}
.side .nv a:hover,.side .nv button:hover{background:var(--hover)}
.side .nv [aria-current=page],.side .nv [aria-current=page]:hover,.side .nv [aria-current=page]:focus-visible,.side .nv [aria-current=page]:active{background:var(--ac);color:var(--on-ac)}
.side .nv a:focus-visible,.side .nv button:focus-visible{outline:2px solid var(--ac);outline-offset:2px}.side .nv [aria-current=page]:focus-visible{outline-color:var(--fg)}
.side .nv svg{width:20px;height:20px;flex:none;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.side .foot{margin-top:auto;padding:0 8px;font-size:12px;color:var(--mut);line-height:1.4}.side .foot a{color:var(--mut)}
.bar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:12px;padding:14px 0 10px;background:color-mix(in srgb,var(--bg) 86%,transparent);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);font-family:var(--font)}
.find{position:relative;flex:1 1 auto;min-width:0}
.a2 .find input,.find input{width:100%;box-sizing:border-box;min-height:44px;border-radius:12px;border:0;background:var(--grp);color:var(--fg);font:400 17px/1.2 var(--font);padding:0 16px 0 44px;box-shadow:0 0 0 1px var(--sep) inset;transition:box-shadow .15s}
.a2 .find input{padding:0 16px 0 44px;background:var(--grp);min-height:44px;border-radius:12px;font:400 17px/1.2 var(--font)}
.find input:focus{outline:0;box-shadow:0 0 0 2px var(--ac) inset}
.find svg{position:absolute;left:14px;top:12px;width:20px;height:20px;stroke:var(--mut);fill:none;stroke-width:1.8;stroke-linecap:round;pointer-events:none}
@media (max-width:760px){.side{display:none}}
html{height:100%;overflow:hidden}
body.a2{margin:0;height:100vh;height:100dvh;overflow:hidden;background:var(--bg);color:var(--fg);font:400 17px/1.4 var(--font);-webkit-font-smoothing:antialiased}
/* an app shell: the window never scrolls; the nav column and the main pane are the only scroll containers (a sticky column moved with the page in Safari) */
.a2 .app{display:grid;grid-template-columns:232px minmax(0,1fr);height:100vh;height:100dvh;overflow:hidden}
.a2 .pane{height:100%;min-height:0;min-width:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:0 clamp(16px,4vw,48px) 96px;outline:0}
.a2 .col{max-width:720px;margin:0 auto}
.a2 .brand .lt{display:block}.a2 .brand .dk{display:none}
@media (prefers-color-scheme:dark){:root:not([data-theme=light]) .brand .lt{display:none}:root:not([data-theme=light]) .brand .dk{display:block}}
:root[data-theme=dark] .brand .lt{display:none}:root[data-theme=dark] .brand .dk{display:block}
.bottom{display:none;position:fixed;left:0;right:0;bottom:0;z-index:40;background:color-mix(in srgb,var(--side) 90%,transparent);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);border-top:1px solid var(--sep);padding:6px 4px calc(6px + env(safe-area-inset-bottom));justify-content:space-around}
.bottom a{display:flex;flex:1 1 0;flex-direction:column;align-items:center;gap:3px;min-width:46px;padding:4px 2px;white-space:nowrap;overflow:hidden;border-radius:10px;color:var(--mut);font:500 11px/1 var(--font);text-decoration:none}
.bottom a svg{width:24px;height:24px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.bottom a[aria-current=page]{color:var(--ac)}
.side .nv a.nl,.bottom a.nl{color:var(--mut);opacity:.55;cursor:not-allowed}.side .nv a.nl:hover{background:none}.nlk{margin-left:auto;display:inline-flex}.nlk svg{width:14px;height:14px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}.bottom a.nl .nlk{position:absolute;margin:0;transform:translate(14px,-12px)}.bottom a{position:relative}
.a2 .crumb{display:inline-flex;align-items:center;gap:4px;margin:14px 0 0 2px;color:var(--ac);font:500 15px/1 var(--font);text-decoration:none}.a2 .crumb:hover{text-decoration:underline}
.a2 .foot2{margin:40px 0 0;color:var(--mut);font-size:13px;text-align:center}.a2 .foot2 a{color:var(--mut)}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
@media (max-width:760px){
 .a2 .app{display:block;height:100vh;height:100dvh}.a2 .pane{padding:0 16px 120px}
 .bottom{display:flex!important}.lt{font-size:30px}
}
"""


def brand_icon() -> str:
    """The brand mark's URL, from the bot's identity (read now, not at import). One file for both themes, never redrawn; an optional ``{theme}``
    in the value becomes ``light`` or ``dark``. With no identity configured, the default mark."""
    return _brand()[0]


def brand_title() -> str:
    """The name beside the brand mark, from the bot's identity (read now). With no identity configured, "MaiPai"."""
    return _brand()[1]


def _brand() -> tuple[str, str]:
    try:
        ident = identity.current()
    except RuntimeError:
        return identity.DEFAULT_BRAND_ICON, identity.DEFAULT_BRAND_TITLE
    return ident.brand_icon or identity.DEFAULT_BRAND_ICON, ident.brand_title or identity.DEFAULT_BRAND_TITLE


def lang_picker_on() -> bool:
    """Whether this bot's settings page carries the dashboard language picker (its table lists the ``dashlang`` module). The wrapped pages follow it."""
    try:
        table = seams.settings_table_source() if callable(seams.settings_table_source) else seams.settings_table_source
    except Exception:
        return False
    return any(getattr(m, "__name__", "").endswith("p_dashlang") for m in getattr(table, "page_modules", ()) or ())


def lang_picker_html() -> str:
    """The language picker as markup (the settings page replaces it with its live one, the wrapped pages run ``CHROME_JS``)."""
    from maipai_bot_host.dashboard_languages import entries

    langs = entries()
    first = langs[0]
    menu = "".join(
        f'<button type="button" role="option" lang="{html.escape(d["code"])}" data-code="{html.escape(d["code"])}" aria-selected="{"true" if d is first else "false"}">'
        f'<span class="fl" aria-hidden="true">{d["flag"]}</span><span>{html.escape(d["native"])}</span></button>'
        for d in langs
    )
    return (
        '<div class="dlw"><button type="button" class="dl" aria-haspopup="listbox" aria-expanded="false" aria-label="Dashboard language">'
        f'<span class="fl" aria-hidden="true">{first["flag"]}</span><span class="nm">{html.escape(first["native"])}</span>'
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>'
        f'<div class="dlm" role="listbox" aria-label="Dashboard language" hidden>{menu}</div></div>'
    )


UNIT_JS = r"""<script>(function(){
function sync(){var s=document.querySelectorAll('select[data-unit-picker]'),u='';try{u=sessionStorage.getItem('unit')||''}catch(e){}
s.forEach(function(x){if(u&&Array.prototype.some.call(x.options,function(o){return o.value===u}))x.value=u})}
window.maipaiUnitSync=sync;sync();
document.addEventListener('change',function(e){var t=e.target;if(!t||!t.matches||!t.matches('select[data-unit-picker]'))return;
try{sessionStorage.setItem('unit',t.value)}catch(x){}
document.querySelectorAll('select[data-unit-picker]').forEach(function(o){o.value=t.value});
var ev=new CustomEvent('unitchange',{detail:{unit:t.value},cancelable:true});if(dispatchEvent(ev)&&!window.maipaiUnitHandled)location.reload()})})()</script>"""


def unit_picker_html(units, *, label: str = "Robot") -> str:
    """A robot picker for the block above the search field (``seams.set_left_top``). ``units`` is a list of ``(id, name)`` pairs or dicts with
    ``id`` and ``name`` (and an optional ``online`` flag). One robot or none draws nothing, so a one-robot bot never shows it. The choice is
    kept in ``sessionStorage['unit']`` and announced as a ``unitchange`` event; a wrapped page reloads, the settings page draws again."""
    rows = []
    for u in units or ():
        uid, name, online = (u["id"], u.get("name") or u["id"], u.get("online", True)) if isinstance(u, dict) else (u[0], u[1], True)
        rows.append(
            f'<option value="{html.escape(str(uid), quote=True)}">{html.escape(str(name))}{"" if online else " (offline)"}</option>'
        )
    if len(rows) < 2:
        return ""
    return (
        f'<label class="unitpick"><span class="sub">{html.escape(label)}</span>'
        f'<select data-unit-picker aria-label="{html.escape(label, quote=True)}">{"".join(rows)}</select></label>{UNIT_JS}'
    )


# What a wrapped page needs from script: the Cmd-K hint and shortcut, and the language picker (the choice is kept in this browser, as on the settings page).
CHROME_JS = r"""<script>(function(){
var q=document.querySelector('.side .find input'),k=document.querySelector('.side .kbd');
if(k&&!/Mac|iPhone|iPad/.test(navigator.platform||''))k.textContent='Ctrl K';
document.addEventListener('keydown',function(e){if((e.metaKey||e.ctrlKey)&&!e.altKey&&String(e.key).toLowerCase()==='k'&&q){e.preventDefault();q.focus();q.select()}});
var w=document.querySelector('.side .dlw');if(!w)return;
var b=w.querySelector('.dl'),m=w.querySelector('.dlm'),o=m.querySelectorAll('button'),c=null;
try{c=localStorage.getItem('dashlang')}catch(e){}
o.forEach(function(x){if(x.dataset.code===c){o.forEach(function(y){y.setAttribute('aria-selected','false')});x.setAttribute('aria-selected','true');b.querySelector('.fl').textContent=x.querySelector('.fl').textContent;b.querySelector('.nm').textContent=x.children[1].textContent}
 x.addEventListener('click',function(){try{localStorage.setItem('dashlang',x.dataset.code)}catch(e){}location.reload()})});
b.addEventListener('click',function(){var open=m.hidden;m.hidden=!open;b.setAttribute('aria-expanded',String(open))});
document.addEventListener('click',function(e){if(!e.target.closest('.dlw')){m.hidden=true;b.setAttribute('aria-expanded','false')}});
m.addEventListener('keydown',function(e){if(e.key==='Escape'){m.hidden=true;b.focus()}});
})()</script>"""


def sidebar_html(active: str, *, buttons: bool = False) -> str:
    """The sidebar. ``buttons`` makes the items buttons (the settings page switches pages without a reload); otherwise they are links."""
    icon_url, title = brand_icon(), html.escape(brand_title())
    items = []
    for ident, label, path, icon in side_items():
        cur = ' aria-current="page"' if ident == active else ""
        svg = f'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="{icon}"/></svg>'
        items.append(f'<a href="{path}" data-nav="{ident}"{cur}>{svg}{label}</a>')
    return (
        f'<nav class="side" aria-label="Sections"><a class="brand" href="/"><img class="lt" src="{icon_url.replace("{theme}", "light")}" alt="" width="30" height="30"><img class="dk" src="{icon_url.replace("{theme}", "dark")}" alt="" width="30" height="30">{title}</a>'
        f'{_left_search()}<div class="nv">{"".join(items)}</div><div class="foot">{lang_picker_html() if lang_picker_on() else ""}{SPONSOR_LINE}</div></nav>'
    )


def _left_search() -> str:
    """The search field of the left column, under the brand: the same on every page, with the Cmd-K hint."""
    top = seams.left_top_html() if seams.left_top_html else ""
    top = f'<div class="lct" data-left-top>{top}</div>' if top else ""
    return f'<div class="lc">{top}{search_html(hint=True)}</div>'


def search_html(*, hint: bool = False) -> str:
    """The wide search field. On a page that is not the settings page it sends the question to the settings page, which shows the answers."""
    return (
        '<form class="find" role="search" action="/settings" method="get"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4a7 7 0 100 14 7 7 0 000-14zM21 21l-5-5"/></svg>'
        f'<input type="search" name="q" aria-label="{SEARCH_PLACEHOLDER}" placeholder="{"Search" if hint else SEARCH_PLACEHOLDER}" autocomplete="off">{'<span class="kbd" aria-hidden="true">\u2318K</span>' if hint else ""}</form>'
    )


def bottom_html(active: str) -> str:
    """The nav items (six by default) as a bar at the foot of a phone screen."""
    links = "".join(
        f'<a href="{path}" data-nav="{ident}"{" aria-current=page" if ident == active else ""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="{icon}"/></svg>{label}</a>'
        for ident, label, path, icon in nav()
    )
    return f'<nav class="bottom" aria-label="Sections">{links}</nav>'


LANG_CSS = """
.dlw{position:relative;margin:0 0 10px}
.dl{display:flex;align-items:center;gap:8px;width:100%;box-sizing:border-box;min-height:44px;padding:0 10px;border:0;border-radius:10px;background:var(--grp);color:var(--fg);font:500 14px/1 var(--font);text-align:left;cursor:pointer;box-shadow:0 0 0 1px var(--sep) inset}
.dl:hover{background:var(--hover)}.dl:focus-visible{outline:2px solid var(--ac);outline-offset:2px}
.dl .fl,.dlm .fl{font-size:18px;line-height:1;flex:none}
.dl .nm{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dl svg{width:16px;height:16px;flex:none;stroke:var(--mut);fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.dlm{position:absolute;left:0;right:0;bottom:50px;max-height:min(60vh,520px);overflow:auto;background:var(--grp);border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.28),0 0 0 1px var(--sep);padding:6px;z-index:60;min-width:200px}
.dlm[hidden]{display:none}
.dlm button{display:flex;align-items:center;gap:10px;width:100%;min-height:40px;padding:0 10px;border:0;border-radius:8px;background:none;color:var(--fg);font:500 15px/1 var(--font);text-align:left;cursor:pointer}
.dlm button:hover{background:var(--hover)}.dlm button[aria-selected=true]{background:var(--ac);color:var(--on-ac)}
.dlm .dr{margin-left:auto;font:600 11px/1 var(--font);text-transform:uppercase;letter-spacing:.04em;padding:3px 6px;border-radius:6px;background:var(--hover);color:var(--mut)}
.dlm button[aria-selected=true] .dr{background:rgba(255,255,255,.22);color:inherit}
.dltop{display:none;margin:14px 0 0}.dltop .dlw{margin:0;max-width:240px}.dltop .dlm{top:50px;bottom:auto}
.side .foot .dlw{margin:0 0 12px}
@media(max-width:760px){.dltop{display:block}}
"""

CSS = (
    CSS
    + LANG_CSS
    + """
.unitpick{display:flex;flex-direction:column;gap:4px}.unitpick select{min-height:44px;border-radius:12px;border:0;background:var(--grp);color:var(--fg);font:400 17px/1.2 var(--font);padding:0 12px;box-shadow:0 0 0 1px var(--sep) inset}
.lc{display:flex;flex-direction:column;gap:10px;min-width:0;font-family:var(--font)}
.lc .find{flex:none;max-width:none}
.a2 .lc .find input{min-height:36px;border-radius:10px;font:400 15px/1.2 var(--font);padding:0 40px 0 32px}
.lc .find svg{left:10px;top:9px;width:18px;height:18px}
.lc .find .kbd{position:absolute;right:8px;top:50%;transform:translateY(-50%);padding:3px 5px;border-radius:5px;background:var(--hover);color:var(--mut);font:500 11px/1 var(--font);pointer-events:none}
.lc .find input:focus~.kbd,.lc .find input:not(:placeholder-shown)~.kbd{display:none}
.a2 .bar{display:none}
@media (max-width:760px){.a2 .bar{display:flex}.side .lc{display:none}}
"""
)


# The pages wrapped by dashboard_shell keep their own colors under these names; the new tokens replace them.
WRAPPED_CSS = """
:root:root:root{--card:var(--grp);--card2:var(--grp2);--line:var(--sep);--muted:var(--mut);--accent:var(--ac);--on-accent:var(--on-ac);--good:var(--ok);--surface:var(--grp)}
.a2 main{max-width:none;margin:0;padding:0 0 24px;font:400 17px/1.45 var(--font)}
.a2 main>h1:first-of-type{font:700 34px/1.1 var(--font);letter-spacing:-.025em;margin:18px 0 12px}
.a2 main h2{font:600 13px/1.2 var(--font);color:var(--mut);text-transform:uppercase;letter-spacing:.04em;margin:24px 0 8px 4px}
.a2 .card{background:var(--grp);border-radius:14px;border:0;padding:16px}
.a2 button:not(.dl):not([role=option]){background:var(--ac);color:var(--on-ac);border-radius:10px;font:600 16px/1 var(--font)}
.a2 button.plain:not(.dl){background:transparent;color:var(--ac);border:1px solid var(--ac)}
.a2 input,.a2 select{background:var(--grp2);color:var(--fg);border:0;border-radius:10px;min-height:44px;padding:0 12px;font:400 17px/1.2 var(--font)}
"""
