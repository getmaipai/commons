Result: declared camera HFOV drives bot-host paths.
Commit: a6fc963f3.
Release version: bot-host-v0.118.0.
Default: 68.75 degrees, defined once in camera.py.
Bot declaration: BotIdentity(..., hfov_deg=75.0).
No declaration: hfov_deg defaults to None.
No declaration resolves to the historical 68.75 degrees.
Geometry hello: use bot_geometry_hello(vfov_deg, limits).
That helper reads the bot declaration for geometry.hfov_deg.
LookFeed resolves the same declared value for look bearings.
Shared look head bearing uses the same declared value.
Run loop head pose uses the same declared value.
Vision watch head pose uses the same declared value.
Full bot-host tests: 2534 passed, 1 skipped; one stale generated list was fixed.
Focused camera, affected path, module-list tests: 21 passed; Ruff clean.
