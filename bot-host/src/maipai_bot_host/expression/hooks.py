"""What a bot tells the shared expression engine about its body, per body profile id.

A bot calls ``seams.set_expression_hooks(profile_id, ExpressionHooks(...))`` once, when its own package is imported. Nothing here
imports a motion worker or a renderer: the bot hands them over as callables, so this module stays light.
"""

from __future__ import annotations

from collections.abc import Callable, Sequence
from dataclasses import dataclass
from typing import Any

from maipai_bot_host.expression.renderers import PrimitiveRenderer


@dataclass(frozen=True)
class MotionKit:
    """The bot's motion worker and the step table it renders from. The engine owns no motion code; it drives these."""

    # (client, profile, *, threaded, speech_rms_provider, initial_target, state_feed_factory) -> the bot's motion worker
    worker_factory: Callable[..., Any]
    # the worker's layer enum: it needs EXPRESSION, GAZE and IDLE
    layer: Any
    # MotionTarget(pose=, antennas=, body_yaw=, owned_axes=): one target on the worker's axes
    target: Callable[..., Any]
    # (previous_target, next_target) -> blend seconds
    entry_blend_seconds: Callable[[Any, Any], float]
    # (primitive, profile, *, doa_angle_rad=0.0) -> steps; each step has pose, antennas and body_yaw, any of them None
    build_steps: Callable[..., Sequence[Any]]


@dataclass(frozen=True)
class ExpressionHooks:
    """One body's rules for ``ExpressionEngine``. The rest default to "the generic path"."""

    # The bot's motion worker and step table. None: the body only draws on its own device (``renders_on_device=True``), moves its
    # head through its own driver, and the engine builds no worker (an off feature costs no memory).
    motion: MotionKit | None = None
    # () -> the body's PrimitiveRenderer. None: the one registered with ``renderers.register_renderer(profile.id, ...)``.
    renderer_factory: Callable[[], PrimitiveRenderer] | None = None
    # True: a primitive is drawn by calling the renderer on the expression device (stop holds that device) instead of queuing
    # targets on the motion worker. A body whose face or display is the expression sets this.
    renders_on_device: bool = False
    # (client) -> the device the renderer draws on, or None to use the client. No function here means the client always.
    expression_device: Callable[[Any], Any] | None = None
    # (state, device, *, mood, firmware_version) -> None: draw the body's closed cue for a turn state. None: the engine does nothing.
    render_turn_state: Callable[..., None] | None = None
    # False: the engine's ``sleep_breathe`` never lifts the head while asleep (a body that has no head to lift).
    breathes_asleep: bool = True

    def __post_init__(self) -> None:
        if self.motion is None and not self.renders_on_device:
            raise ValueError(
                "A body with no motion kit must draw on its own device. Pass renders_on_device=True, or pass a MotionKit "
                "(worker_factory, layer, target, entry_blend_seconds, build_steps)."
            )


def hooks_for(profile_id: str) -> ExpressionHooks:
    """The hooks the bot registered for ``profile_id``, or one plain NotSupported that says what to register."""
    from maipai_bot_host import seams
    from maipai_bot_host.hal.errors import NotSupported

    try:
        return seams.expression_hooks[profile_id]
    except KeyError:
        raise NotSupported(
            f"no expression hooks are registered for body {profile_id!r}. Call "
            "maipai_bot_host.seams.set_expression_hooks(profile_id, ExpressionHooks(...)) when the bot package is imported."
        ) from None
