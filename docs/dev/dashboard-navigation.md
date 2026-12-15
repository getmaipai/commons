# Decision: dashboard navigation (bot-host)

**Type:** decision record. **Status:** accepted 2026-12-15, shipped in `bot-host-v0.28.0`.

**Summary:** every sidebar item is its own address and lights only itself. Home is `/`, a settings section is `/settings/<id>`, a bot page keeps its path. A page with no sidebar item shows one back link to the item it sits under. The search box is in the first HTML of every page. Pages reach each other only through the sidebar.

## Problem

Five faults on the Reachy dashboard, all in shared code, so every bot had them:

1. The settings page drew its search box with script after load.
2. Every sidebar item went to `/settings#<id>`, so pages and settings sections shared one nav.
3. Sidebar Home opened the settings Home section, not `/`, the dashboard Home.
4. A page such as `/health` lit "System" and had no item of its own.
5. Pages linked to each other in circles (Voice to AI, Home to other pages).

## Decision

- **One address per item.** `shell_style.NAV` uses `/` for Home and `/settings/<id>` for each section. A bot nav that still says `/settings#<id>` is read as the real address (`/settings#home` becomes `/`), so no bot has to change at once.
- **Settings page routes by path.** `/settings/<page>[/<detail>]` serves the settings page; the script reads the path, uses `history.pushState`, and listens for `popstate`. An old `#address` is read once and rewritten to the path. `/settings` alone lands on `/settings/home`.
- **Home is `/`.** A bot without its own Home at `/` gets a redirect from `/` to `/settings/home`, so the Home item always works. A bot with a Home page serves it at `/`.
- **A page lights its own item.** `dashboard_shell.resolve_active` returns the page key when the nav has it. A bot that wants Health lit adds a Health item to its nav.
- **A page without an item has one way back.** `ACTIVE` and the bot's `wrapped` table still name the parent item; the parent lights and the page shows one `‹ Parent` link above its title. This is the only link a shared page adds besides the sidebar.
- **Search is markup.** `dashboard_shell.apply` already wrote the search form; the settings page now writes the sidebar and the search form into its first HTML (`#boot`) and the script swaps in the live one.
- **One left column.** `shell_style.sidebar_html` is the only definition: brand, search with the Cmd-K hint, the items, then the language picker (when the bot opts into `dashlang`) and the sponsor line. A wrapped page and the settings page render it alike; the `.bar` copy of the search shows only on a phone. A wrapped page carries one small script for the shortcut and the picker.
- **No circles in shared pages.** Shared pages link only through the sidebar and the back link. `test_nav_model.py` checks this. A bot's own Home data (`/api/home` actions and steps) and its settings rows that jump to another section are the bot's to keep or remove; the rule for them is the same.

- The left column has one slot above the search field, `seams.left_top_html`, drawn on every page by the wrapped shell and the settings boot. A bot with several robots puts its robot picker there; a bot with one robot leaves it empty.

## Not chosen

- Keeping `#` sections and only fixing Home: leaves finding 2 and 4.
- A second nav level for Health and Brain: more chrome for two pages; a back link is enough.
