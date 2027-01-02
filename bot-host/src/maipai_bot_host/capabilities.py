"""What a bot can do, declared once, so shared code and pages can ask instead of guessing.

Every bot follows the same design and machinery; each has its own body. A capability is a bot-neutral skill the shared host knows how
to run (a safety check, a technique). A bot lists the ones its hardware and firmware implement in ``BotIdentity.capabilities``. Shared
code asks ``supports(name)``; a shared page wraps a feature in ``when_supported(name, html)`` so a bot without it never shows it.
A later bot, or a new version of an old one, switches a capability on by adding the name: no shared code changes.

New capability: add its name and one plain sentence to ``KNOWN`` here (commons first), tag, then bots declare it. A name that is not
in ``KNOWN`` is refused when the identity is configured, so a typo cannot silently hide a feature.
"""

from __future__ import annotations

from collections.abc import Iterable

KNOWN: dict[str, str] = {
    "camera": "The bot has a camera and can look at its surroundings.",
    "canned_clips": "The bot plays the shared canned clips (speech/offline_clips.py) when no voice engine is ready.",
    "state_report": "The bot tells Home its activity, power and health, only what it measured (link/state_frame.py).",
    "time_page": "The bot shows the shared Time page: where the robot gets the time, its zone, and the Test button (time_page.py).",
    "network_page": "The bot shows the shared Network page: route checks, its robots, and the away-from-home card (network_page.py).",
    "lan_advert": "The bot's host tells the home network where the robot link is, over mDNS, on LAN interfaces only (lan_advert.py).",
    "host_address": "The bot shows the address of this computer to type into the robot (host_address.py).",
    "hub_pairing": "The bot pairs with Home: code, approval, redeem, enrollment code, leased address (link/pairing_flow.py).",
    "announce_speech": "The bot speaks a line Home announces, waiting for a free speaker (link/announce_speech.py).",
    "brain_rediscovery": "The bot finds its brain computer again after the address changes (link/rediscovery.py).",
    "care_mood": "The bot has a resting mood that follows how it is cared for, set by the shared mood rule.",
    "child_gate": "The bot applies the shared child and teen reply gate before it speaks.",
    "duplex_voice": "The bot talks to Home over the two-way voice socket (speech/duplex.py).",
    "egress_guard": "The bot proves and enforces that nothing leaves the home network except what the owner allowed.",
    "hand_gestures": "The bot answers a wave and holds still for an open palm (presence/hand_feed.py; Home reads the hand points).",
    "health_panel": "The bot reports its health on the shared health panel.",
    "motor_temperature": "The bot measures and reports temperatures for its motors.",
    "overheard": "The bot keeps what was said just before its wake and Home gets it with the wake (presence/overheard_wire.py).",
    "speaker_evidence_feed": "The bot tells Home where a voice came from and sends a clip when asked (presence/source_feed.py).",
    "mic_array": "The bot reports readings from its microphone array (presence/source_feed.py).",
    "room_talk": "The bot keeps four running numbers about talk in the room and sends them with a voice sample (presence/room_talk.py).",
    "wake_first": "The bot never speaks asleep: it wakes and confirms before any alert or announce (speech/wake_first.py).",
    "motors_off_held": "The bot rests its motors while held or lying down and says its carry lines (presence/handling_reaction.py).",
    "link_watchdog": "The bot watches its gateway and brain computer and recovers its own network (link/watchdog.py).",
    "motion": "The bot can move its body (head, arms, wheels) on a cue.",
    "reply_mood": "The bot shows the mood of a reply as it speaks, from the mood cue Home sends (speech/duplex_wire.py mood_cue).",
    "face_display": "The bot has a face on a screen that shows how it feels.",
    "touch": "The bot feels touch on its body.",
    "playout_buffer": "The bot holds a little reply audio before it plays, so Home may send further ahead (speech/duplex.py).",
    "own_brain": "The bot can run its own small model without the Home hub.",
    "persistent_journal": "The bot keeps a crash-safe journal of what it did, readable after a restart.",
    "power": "The bot measures its own power and shows plugged in, on battery or low on the shared power panel.",
    "pulse": "The bot sends the shared pulse record to its hub (pulse.py): full on a change, a keepalive otherwise.",
    "resource_guard": "The bot watches memory, CPU and temperature and sheds optional work before it fails.",
    "shared_look": "The bot glances where a person keeps looking (presence/shared_look_runner.py).",
    "self_voice_guard": "The bot never takes its own voice, or a replay of it, for a person (speech/self_voice.py).",
    "speaker_id": "The bot can tell who is speaking from their voice.",
    "voice_volume_commands": "The bot understands spoken volume commands on its own (speech/volume_command.py).",
    "voice_timers": "The bot sets, lists and cancels alarms and timers by voice with no hub (initiative/voice_timers.py).",
    "motion_policy": "The bot decides head moves with the shared reasons and order (motion_policy.py); it supplies the facts.",
    "earcons": "The bot plays short sounds under the shared earcon rules (speech/earcon_rules.py); it supplies the sounds.",
    "wake_word": "The bot listens for a wake word on its own microphone.",
    "wake_physical": "The bot wakes when touched or moved by hand.",
    "wake_soft_word": "The bot wakes quietly when it hears its name in a sentence and Home says it was meant for it.",
    "wake_stare": "The bot wakes quietly when someone looks at it.",
    "chirps": "The bot makes wordless chirps and purrs from tones it computes (speech/chirps.py).",
    "body_games": "The bot plays a quiz answered by moving its head or antennas (games/tilt_quiz.py); it supplies the readings.",
    "ambient_light": "The bot sets its lights from the room's brightness, read from its camera sensor (presence/ambient_light.py).",
    "humane_motion": "The bot moves with the shared move shape: head leads, body follows, eased curves (expression/humane_move.py).",
    "idle_gaze": "The bot glances about now and then while awake and idle (presence/idle_gaze.py).",
    "speaker_lease": "The bot's sounds share one speaker by priority: safety lines, then Home speech, then cues (speech/speaker_lease.py).",
    "wake_bearing": "The bot faces where the wake word came from, read from its microphone array (presence/wake_bearing.py).",
    "motor_fault": "The bot stops a faulted motor and asks for help once, then every half hour (presence/motor_fault.py).",
    "move_plan": "The bot times its moves to its own limits and ramps every target under one speed ceiling (motion_plan.py).",
    "sleep_touch": "The bot wakes to a touch on a sleeping body, read from its own antenna polling (presence/sleep_touch.py).",
    "expression_model": "The bot answers whether a face is smiling with the shared on-bot expression model (vision/expression_model.py).",
    "onnx_wake": "The bot runs the shared openWakeWord pipeline on its own microphone (speech/onnx_wake.py).",
    "body_cues": "The bot plans silent body cues (notice, offer, relax, glances) with the shared runner (presence/cue_runner.py).",
    "role_ports": "The bot reaches Home on the port leased for each role and refreshes the lease when one is refused (link/role_ports.py).",
    "body_api": "The bot serves the small body API the brain computer calls: look, clip, wake-events and health (link/body_api.py).",
    "reply_window": "The bot keeps listening, with no wake word, after it says a question (speech/reply_window.py).",
    "urgent_cues": "The bot sends urgent cues from its own detectors to Home, which tells the adults (link/urgent_cues.py).",
    "quiet_sound": "The bot plays a sound it cannot turn down itself at a lower volume, then restores it (speech/quiet_action.py).",
    "mind_view": "The bot exposes a local live view of what it senses, thinks and does.",
}


def validate(names: Iterable[str]) -> frozenset[str]:
    """Return the names as a set, or raise one plain error naming every unknown one."""
    found = frozenset(names)
    unknown = sorted(found - KNOWN.keys())
    if unknown:
        raise ValueError(
            f"Unknown bot capability: {', '.join(unknown)}. Known: {', '.join(sorted(KNOWN))}. "
            "Fix the spelling in BotIdentity.capabilities, or add the new capability to maipai_bot_host/capabilities.py in commons first."
        )
    return found


def declared() -> frozenset[str]:
    """The capabilities the configured bot declares. No identity configured: none."""
    from maipai_bot_host import identity

    return identity.declared_capabilities()


def supports(name: str) -> bool:
    """True when the configured bot declares ``name``. An unknown name is a bug and raises, so a typo never reads as "not supported"."""
    validate([name])
    return name in declared()


def when_supported(name: str, html: str, otherwise: str = "") -> str:
    """``html`` when the configured bot supports ``name``, else ``otherwise`` (empty by default): how a shared page hides a feature."""
    return html if supports(name) else otherwise
