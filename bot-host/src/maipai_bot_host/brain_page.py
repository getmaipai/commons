# ruff: noqa: E501
"""The old Brain page address (``/brain``, also the first-run link ``/brain?first=1``): it sends the browser to the AI page, where the paths and their details now live.

Kept so old links, the first-run hint and the command line message keep working. Placement: host dashboard only."""

PAGE = r"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Choose your AI</title>
<meta http-equiv="refresh" content="0; url=/settings#ai">
<style>
:root{--bg:#fff;--fg:#17202a;--accent:#0b6bcb}
@media (prefers-color-scheme:dark){:root{--bg:#101418;--fg:#eaeef2;--accent:#6cb2ff}}
body{margin:0;background:var(--bg);color:var(--fg);font:18px/1.5 system-ui,sans-serif}
main{max-width:44rem;margin:0 auto;padding:2rem 16px}a{color:var(--accent)}
</style></head><body><main>
<h1>AI</h1>
<p>The AI settings now live on the AI page. <a href="/settings#ai">Open the AI page</a>.</p>
</main>
<script>location.replace('/settings#ai')</script></body></html>
"""


def render_brain_page() -> bytes:
    from maipai_bot_host.dashboard_shell import apply

    return apply(PAGE, "brain").encode("utf-8")
