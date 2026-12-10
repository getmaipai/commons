"""The expression engine and its parts: ``engine`` (cue in, one primitive rendered or withheld), ``hooks`` (what a bot registers per body
profile id with ``seams.set_expression_hooks``), gaze, idle, primitives, suppression, the renderer registry and the scripted source.

Each bot keeps its motion worker and its renderer; importing the bot's own ``expression`` package registers them through
``renderers.register_renderer`` and ``seams.set_expression_hooks``."""
