"""The shared Home page: a robot card with shortcuts over a "Get started" list. It holds no bot's words or pictures: the bot passes its
picture and serves the data at ``/api/home``."""

from __future__ import annotations

from maipai_bot_host import health_record, power_panel, room_talk_panel


def page(picture_html: str) -> str:
    """The whole Home document. ``picture_html`` is trusted markup from the bot and goes into the card as is."""
    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Home</title><style>
body {{ font-family: var(--font); color: var(--fg); }}
[hidden] {{ display: none !important; }}
#error {{ margin: 0 0 16px; padding: 12px 16px; border-radius: 14px; background: var(--bad); color: var(--on-ac); }}
.hero {{ display:grid; grid-template-columns:minmax(0,220px) minmax(0,1fr); gap:20px; align-items:center; padding:18px; margin:0 0 24px;
  border-radius:20px; background:var(--grp) }}
@media (max-width: 760px) {{ .hero {{ grid-template-columns: minmax(0,1fr); }} }}
.pic {{ background: #000; border-radius: 16px; overflow: hidden; }}
.pic svg {{ width:100%; height:auto; display:block }}
h1 {{ font-size: 28px; font-weight: bold; margin: 0 0 6px; }}
#state {{ display: inline-flex; align-items: center; gap: 8px; color: var(--mut); }}
#state::before {{ content: ""; width: 10px; height: 10px; border-radius: 50%; background: var(--bad); }}
#state.on::before {{ background: var(--ok); }}
#lines {{ margin: 8px 0 0; color: var(--mut); }}
#help {{ margin: 8px 0 0; color: var(--mut); }}
#count {{ display: inline-block; margin: 10px 0 0; padding: 2px 10px; border-radius: 999px; background: var(--ac); color: var(--on-ac);
  font-size: 13px; }}
#actions {{ display: flex; flex-wrap: wrap; gap: 10px; margin: 14px 0 0; }}
#actions a {{ display: inline-flex; align-items: center; height: 44px; padding: 0 18px; border-radius: 999px; background: var(--hover);
  color: var(--fg); text-decoration: none; }}
#get-started {{ margin: 0 0 24px; }}
#get-started h2 {{ font-size: 20px; margin: 0 0 10px; }}
#steps {{ border-radius: 16px; background: var(--grp); overflow: hidden; }}
#steps .row {{ display: flex; align-items: center; min-height: 48px; padding: 0 16px; border-bottom: 1px solid var(--sep); }}
#steps .row:last-child {{ border-bottom: 0; }}
#steps .row.done {{ color: var(--mut); }}
#steps .row.done .check {{ margin-right: 10px; color: var(--ok); }}
#steps a {{ display: flex; align-items: center; justify-content: space-between; width: 100%; color: var(--fg); text-decoration: none; }}
#steps a::after {{ content: "\\203A"; color: var(--mut); }}
</style></head><body><main>
<p id="error" role="alert" hidden></p>
<div class="hero">
<div class="pic">{picture_html}</div>
<div class="col">
<h1 id="name">Looking for your robot…</h1>
<span id="state" hidden></span>
<div id="lines"></div>
<p id="help" hidden></p>
<span id="count" hidden></span>
<div id="actions"></div>
</div>
</div>
{power_panel.panel()}{room_talk_panel.panel()}{health_record.panel()}<section id="get-started" hidden>
<h2>Get started</h2>
<div id="steps"></div>
</section>
</main>
<script>
(function () {{
  var el = function (id) {{ return document.getElementById(id); }};
  var local = function (href) {{ return href.charAt(0) === "/" && href.slice(0, 2) !== "//"; }};

  function chip(action) {{
    var a = document.createElement("a");
    a.setAttribute("href", action.href);
    a.textContent = action.label;
    return a;
  }}

  function row(step) {{
    var div = document.createElement("div");
    div.className = "row" + (step.done ? " done" : "");
    if (step.done) {{
      var mark = document.createElement("span");
      mark.className = "check";
      mark.textContent = "\\u2713";
      var label = document.createElement("span");
      label.textContent = step.label;
      div.append(mark);
      div.append(label);
    }} else if (local(step.href)) {{
      var a = document.createElement("a");
      a.setAttribute("href", step.href);
      a.textContent = step.label;
      div.append(a);
    }} else {{
      div.textContent = step.label;
    }}
    return div;
  }}

  async function load() {{
    var res = await fetch("/api/home");
    var data = await res.json();
    if (!res.ok) {{
      var err = el("error");
      err.textContent = data.error || "The dashboard did not answer. Reload the page.";
      err.hidden = false;
      el("name").textContent = "Robot";
      return;
    }}
    el("error").hidden = true;
    el("name").textContent = data.name;
    var state = el("state");
    state.hidden = false;
    state.className = data.online ? "on" : "";
    state.textContent = data.online ? "Online" : "Offline";
    var lines = el("lines");
    lines.replaceChildren();
    (data.status || []).forEach(function (line) {{
      var span = document.createElement("div");
      span.textContent = line;
      lines.append(span);
    }});
    var help = el("help");
    if (!data.online && data.help) {{
      help.textContent = data.help;
      help.hidden = false;
    }} else {{
      help.hidden = true;
    }}
    var actions = el("actions");
    actions.replaceChildren();
    (data.actions || []).filter(function (action) {{ return local(action.href); }}).forEach(function (action) {{
      actions.append(chip(action));
    }});
    var steps = data.steps || [];
    var done = steps.filter(function (step) {{ return step.done; }}).length;
    var open = steps.some(function (step) {{ return !step.done; }});
    var started = el("get-started");
    var count = el("count");
    if (open) {{
      started.hidden = false;
      var list = el("steps");
      list.replaceChildren();
      steps.forEach(function (step) {{ list.append(row(step)); }});
      count.textContent = done + "/" + steps.length;
      count.hidden = false;
    }} else {{
      started.hidden = true;
      count.textContent = "";
      count.hidden = true;
    }}
  }}

  function refresh() {{
    load().catch(function () {{
      var err = el("error");
      err.textContent = "The dashboard did not answer. Check that it is running, then reload the page.";
      err.hidden = false;
      el("name").textContent = "Robot";
    }});
  }}

  refresh();
  setInterval(refresh, 30000);
}})();
</script></body></html>"""
