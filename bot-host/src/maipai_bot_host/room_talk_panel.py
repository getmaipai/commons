"""The shared room section: whether the room is quiet or busy, the signs behind it, and whether hearing help is on.

A bot declares the ``room_talk`` capability and feeds ``presence.room_talk_view``. The dashboard server serves
``room_talk_view.view()`` at ``/api/room`` and ``panel`` draws it; the words are all written in the view. It shows now, never a history.
"""

from __future__ import annotations

from maipai_bot_host import capabilities

CAPABILITY = "room_talk"
ROUTE = "/api/room"

_PANEL = """<section id="room-talk" hidden>
<style>
#room-talk { margin: 0 0 24px; padding: 14px 18px; border-radius: 16px; background: var(--grp); }
#room-talk h2 { font-size: 20px; margin: 0; }
#room-talk .head { display: flex; align-items: baseline; gap: 12px; }
#room-talk-signs { margin: 10px 0; }
#room-talk-signs div { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 2px 12px; padding: 7px 0;
  border-bottom: 1px solid var(--sep); }
#room-talk-signs span + span { color: var(--mut); }
#room-talk h3 { font-size: 16px; margin: 0 0 2px; }
#room-talk p { margin: 0; color: var(--mut); }
</style>
<div class="head"><h2>The room</h2><span id="room-talk-state"></span></div>
<div id="room-talk-signs"></div>
<h3>Hearing help</h3>
<p id="room-talk-help"></p>
<script>
(function () {
  var el = function (id) { return document.getElementById(id); };

  function line(sign) {
    var row = document.createElement("div");
    var label = document.createElement("span");
    var value = document.createElement("span");
    label.textContent = sign.label;
    value.textContent = sign.value;
    row.append(label, value);
    return row;
  }

  function show(view) {
    el("room-talk-state").textContent = view.room;
    el("room-talk-help").textContent = view.help;
    var signs = el("room-talk-signs");
    signs.replaceChildren();
    view.signs.forEach(function (sign) { signs.append(line(sign)); });
    el("room-talk").hidden = false;
  }

  function refresh() {
    fetch("/api/room").then(function (res) {
      if (!res.ok) throw new Error();
      return res.json();
    }).then(show).catch(function () { el("room-talk").hidden = true; });
  }

  refresh();
  setInterval(refresh, 5000);
})();
</script>
</section>
"""


def panel() -> str:
    """The room section for a dashboard page, empty for a bot without ``room_talk``. Put it inside ``<main>``."""
    return capabilities.when_supported(CAPABILITY, _PANEL)
