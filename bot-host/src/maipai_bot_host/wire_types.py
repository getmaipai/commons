"""Every message type a bot and Home exchange, defined once, here in commons.

A bot that sends or handles a type missing from this file is carrying its own wire definition, which is how one bot
ends up with a feature the other lacks. Add the type here first (with the shared module that owns its meaning), tag,
then the bots use it. ``behavior_guard`` reads these sets.
"""

from __future__ import annotations

# Bot to Home over the duplex voice socket (speech/duplex.py, presence/overheard_wire.py, presence/source_feed.py).
BOT_TO_HOME: frozenset[str] = frozenset(
    {"hello", "played", "direction", "evidence", "woke", "said", "overheard", "trace", "handled", "heartbeat", "ack", "ping", "pong"}
)

# Home to bot: the duplex socket plus the typed device command envelope.
HOME_TO_BOT: frozenset[str] = frozenset(
    {
        "audio",
        "flush",
        "state",
        "transcript",
        "command",
        "cue",
        "look",
        "listen",
        "floor",
        "trace",
        "hearing_help",
        "device-command",
        "ping",
        "pong",
    }
)

# The ``kind`` of a typed hub-to-device command (spec/schemas/device-command.schema.json).
DEVICE_COMMAND_KINDS: frozenset[str] = frozenset(
    {
        "mute",
        "find_me",
        "unmute",
        "capture_request",
        "alarm",
        "notify",
        "notify_gesture",
        "offer",
        "play_move",
        "settings_changed",
        "time",
        "live_view_start",
        "live_view_stop",
        "asset_changed",
        "motor_reboot",
        "play_media",
        "self_test",
        "dance",
        "music_test",
        "listen_song",
        "song_title",
        "wifi_add",
        "wifi_forget",
        "wifi_use",
        "prefer_tailnet",
        "announce",
        "timer_set",
        "alarm_set",
        "timer_list",
        "timer_cancel",
        "timer_stop",
        "timer_snooze",
    }
)

# The ``type`` or ``t`` of one NDJSON line of Home's turn stream (``POST /api/turn/stream``). The tool shapes are in
# spec/schemas/turn-stream-event.schema.json; the rest are defined by the Home backend and named by that schema's description.
TURN_STREAM: frozenset[str] = frozenset(
    {"turn_meta", "signal", "delta", "reasoning", "spoken_cue", "done", "error", "tool_call", "tool_result", "tool_error", "block"}
)

# Home's reply to a bot heartbeat on the link.
HEARTBEAT_REPLY: frozenset[str] = frozenset({"heartbeat_ack"})

# The ``kind`` of an address Home lists for itself in ``/api/devices/me/hub-endpoints``.
ENDPOINT_KINDS: frozenset[str] = frozenset({"lan", "overlay"})

ALL: frozenset[str] = BOT_TO_HOME | HOME_TO_BOT | DEVICE_COMMAND_KINDS | TURN_STREAM | HEARTBEAT_REPLY | ENDPOINT_KINDS
