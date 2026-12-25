"""The shared expression engine against a fake motion kit: the cue rules (the bots' own engine tests, run on a recording worker) and each
hook a bot registers per body profile id. The bots keep the tests that need their real motion worker (stop in flight, serialized writes)."""

from __future__ import annotations

import enum
from dataclasses import dataclass, field
from types import SimpleNamespace
from typing import Any

import pytest

from maipai_bot_host import seams
from maipai_bot_host.cue import Cue, Phase
from maipai_bot_host.expression import engine as engine_module
from maipai_bot_host.expression import renderers
from maipai_bot_host.expression.engine import SLEEP_BREATHE_PERIOD_S, ExpressionEngine
from maipai_bot_host.expression.hooks import ExpressionHooks, MotionKit, hooks_for
from maipai_bot_host.expression.primitives import SLEEP_STATE
from maipai_bot_host.expression.scripted_source import scripted_bench_sequence
from maipai_bot_host.expression.suppression import SuppressionContext
from maipai_bot_host.hal.errors import NotSupported
from maipai_bot_host.hal.seam import AntennaPositions, BodyProfile, HeadPose
from maipai_bot_host.presence.arbitration import ArbitrationState


class Layer(enum.Enum):
    EXPRESSION = "expression"
    GAZE = "gaze"
    IDLE = "idle"


@dataclass
class Target:
    pose: HeadPose = field(default_factory=HeadPose)
    antennas: AntennaPositions = field(default_factory=lambda: AntennaPositions(left=0.0, right=0.0))
    body_yaw: float = 0.0
    owned_axes: frozenset = frozenset()


@dataclass
class Step:
    pose: HeadPose | None = None
    antennas: AntennaPositions | None = None
    body_yaw: float | None = None
    primitive: str = ""


class FakeWorker:
    """Records what the engine asks of a motion worker; it never moves anything."""

    def __init__(self, client, profile, **kwargs) -> None:
        self.client, self.profile, self.kwargs = client, profile, kwargs
        self.sequences: list[tuple[Any, list, dict]] = []
        self.layers: list[tuple[Any, dict]] = []
        self.cleared: list[Any] = []
        self.stops = 0
        self.flushes = 0
        self.running = True
        self.last_target = None
        self.dropped_cues = 0
        self.closed = False

    def close(self):
        self.closed = True

    def drop_stale_target(self):
        self.dropped_cues += 1

    def stop(self):
        self.stops += 1

    def submit_sequence(self, layer, sequence, **kwargs):
        self.sequences.append((layer, sequence, kwargs))

    def set_layer(self, layer, **kwargs):
        self.layers.append((layer, kwargs))

    def clear_layer(self, layer):
        self.cleared.append(layer)

    def set_speech_rms(self, rms):
        self.rms = rms

    def antenna_probe(self):
        return "probe"

    def flush(self):
        self.flushes += 1


def _kit(built: list[FakeWorker]) -> MotionKit:
    def worker_factory(client, profile, **kwargs):
        worker = FakeWorker(client, profile, **kwargs)
        built.append(worker)
        return worker

    def build_steps(primitive, profile, *, doa_angle_rad=0.0):
        antennas = AntennaPositions(left=0.2, right=0.2) if primitive == SLEEP_STATE else None  # the sleep rest pose holds the antennas
        return [Step(pose=HeadPose(yaw=doa_angle_rad), antennas=antennas, primitive=primitive)]

    return MotionKit(
        worker_factory=worker_factory,
        layer=Layer,
        target=Target,
        entry_blend_seconds=lambda previous, target: 0.25,
        build_steps=build_steps,
    )


def _profile(profile_id: str) -> BodyProfile:
    return BodyProfile(
        id=profile_id,
        capabilities=[],
        axes=[],
        channels=[],
        sensors=[],
        physical_cuts=[],
        speech_placement="robot",
    )


@pytest.fixture
def hook_table():
    """An empty hook table and renderer registry for the test, put back afterwards."""
    saved_hooks = dict(seams.expression_hooks)
    saved_renderers = dict(renderers._RENDERERS)
    seams.expression_hooks.clear()
    try:
        yield seams.expression_hooks
    finally:
        seams.expression_hooks.clear()
        seams.expression_hooks.update(saved_hooks)
        renderers._RENDERERS.clear()
        renderers._RENDERERS.update(saved_renderers)


@pytest.fixture
def worker_engine(hook_table):
    """The generic path (a body driven through the motion worker): the engine, the worker it built and the renderer calls."""
    built: list[FakeWorker] = []
    calls: list[tuple] = []
    renderers.register_renderer("arm", lambda primitive, client, profile, **kw: calls.append((primitive, client, kw)))
    seams.set_expression_hooks("arm", ExpressionHooks(motion=_kit(built)))
    client = SimpleNamespace(name="client")
    engine = ExpressionEngine(client, _profile("arm"))
    return SimpleNamespace(engine=engine, worker=built[0], client=client, calls=calls)


@pytest.fixture
def device_engine(hook_table):
    """The on-device path (a body whose face is the expression): a renderer on the expression device."""
    built: list[FakeWorker] = []
    calls: list[tuple] = []
    turn_states: list[tuple] = []
    device = SimpleNamespace(name="device", holds=0)
    device.hold = lambda: setattr(device, "holds", device.holds + 1)
    client = SimpleNamespace(name="client", expression_device=device, holds=0)
    client.hold = lambda: setattr(client, "holds", client.holds + 1)

    def renderer(primitive, target, profile, *, doa_angle_rad=0.0, real_time=False):
        calls.append((primitive, target, profile.id, doa_angle_rad))

    seams.set_expression_hooks(
        "face",
        ExpressionHooks(
            motion=_kit(built),
            renderer_factory=lambda: renderer,
            renders_on_device=True,
            expression_device=lambda c: getattr(c, "expression_device", None),
            render_turn_state=lambda state, target, *, mood=None, firmware_version=None: turn_states.append(
                (state, target, mood, firmware_version)
            ),
            breathes_asleep=False,
        ),
    )
    engine = ExpressionEngine(client, _profile("face"))
    return SimpleNamespace(engine=engine, worker=built[0], client=client, device=device, calls=calls, turn_states=turn_states)


# ---- hooks -------------------------------------------------------------------------------------------------------------


def test_a_body_with_no_registered_hooks_is_refused_with_what_to_register(hook_table):
    with pytest.raises(NotSupported, match=r"no expression hooks are registered for body 'ghost'.*set_expression_hooks"):
        ExpressionEngine(SimpleNamespace(), _profile("ghost"))
    with pytest.raises(NotSupported, match="ghost"):
        hooks_for("ghost")


def test_set_expression_hooks_registers_one_entry_per_profile_id_and_none_removes_it(hook_table):
    hooks = ExpressionHooks(motion=_kit([]))
    seams.set_expression_hooks("a", hooks)
    assert hooks_for("a") is hooks
    seams.set_expression_hooks("a", None)
    assert "a" not in seams.expression_hooks


def test_with_no_renderer_factory_the_registered_renderer_for_the_profile_is_used(hook_table):
    seams.set_expression_hooks("arm", ExpressionHooks(motion=_kit([])))
    with pytest.raises(NotSupported, match="no expression renderer registered for body 'arm'"):
        ExpressionEngine(SimpleNamespace(), _profile("arm"))
    renderer = lambda *a, **k: None  # noqa: E731
    renderers.register_renderer("arm", renderer)
    assert ExpressionEngine(SimpleNamespace(), _profile("arm"))._renderer is renderer


def test_the_worker_is_built_by_the_kit_with_the_engines_arguments(hook_table):
    built: list[FakeWorker] = []
    renderers.register_renderer("arm", lambda *a, **k: None)
    seams.set_expression_hooks("arm", ExpressionHooks(motion=_kit(built)))
    feed = lambda: None  # noqa: E731
    rms = lambda: 0.5  # noqa: E731
    client = SimpleNamespace()
    ExpressionEngine(client, _profile("arm"), threaded=True, speech_rms_provider=rms, initial_target="t0", state_feed_factory=feed)
    worker = built[0]
    assert worker.client is client and worker.profile.id == "arm"
    assert worker.kwargs == {"threaded": True, "speech_rms_provider": rms, "initial_target": "t0", "state_feed_factory": feed}


def test_the_worker_path_queues_one_expression_target_per_step(worker_engine):
    engine, worker = worker_engine.engine, worker_engine.worker
    outcome = engine.handle(Cue(phase=Phase.HEARD, cue_seq=0), SuppressionContext(), doa_angle_rad=-0.7)
    assert outcome.rendered and outcome.rendered_primitive == "listen"
    ((layer, sequence, kwargs),) = worker.sequences
    assert layer is Layer.EXPRESSION and kwargs == {"release_on_end": False}
    target, blend = sequence[0]
    assert blend == 0.25 and target.pose.yaw == -0.7
    assert target.owned_axes == frozenset({"head_pitch", "head_roll", "head_yaw"})  # only the pose was set
    assert worker.flushes == 0  # the worker is running
    assert worker_engine.calls == []  # the renderer column is not the worker path


def test_a_stopped_worker_is_flushed_and_settle_is_held_at_rest(worker_engine):
    engine, worker = worker_engine.engine, worker_engine.worker
    worker.running = False
    worker._clock = lambda: 5.0
    worker.tick = lambda at: setattr(worker, "ticked", at)
    engine.render_primitive("settle", SuppressionContext())
    assert worker.flushes == 1 and worker.ticked == pytest.approx(5.02)
    layer, kwargs = worker.layers[0]
    assert layer is Layer.EXPRESSION and kwargs["pose"] == HeadPose() and kwargs["duration_s"] == 0.0


def test_step_axes_and_blending_follow_the_steps_and_the_previous_target(hook_table):
    built: list[FakeWorker] = []
    renderers.register_renderer("arm", lambda *a, **k: None)
    kit = _kit(built)
    seen = []
    kit = MotionKit(
        worker_factory=kit.worker_factory,
        layer=Layer,
        target=Target,
        entry_blend_seconds=lambda previous, target: seen.append(previous) or 0.5,
        build_steps=lambda primitive, profile, *, doa_angle_rad=0.0: [
            Step(pose=HeadPose(), antennas=AntennaPositions(left=0.1, right=0.1)),
            Step(body_yaw=0.3),
        ],
    )
    seams.set_expression_hooks("arm", ExpressionHooks(motion=kit))
    engine = ExpressionEngine(SimpleNamespace(), _profile("arm"))
    built[0].last_target = "previous"
    engine.render_primitive("breathe", SuppressionContext())
    sequence = built[0].sequences[0][1]
    assert [t.owned_axes for t, _ in sequence] == [
        frozenset({"head_pitch", "head_roll", "head_yaw", "antenna_left", "antenna_right"}),
        frozenset({"body_yaw"}),
    ]
    assert seen[0] == "previous" and seen[1] is sequence[0][0]  # each step blends from the one before


def test_stop_on_the_worker_path_stops_the_worker(worker_engine):
    outcome = worker_engine.engine.handle(Cue(phase=Phase.CANCEL, cue_seq=0), SuppressionContext(muted=True))
    assert outcome.rendered and outcome.rendered_primitive == "stop"
    assert worker_engine.worker.stops == 1 and worker_engine.worker.sequences == []


def test_the_device_path_draws_on_the_expression_device_and_never_queues_on_the_worker(device_engine):
    engine, device = device_engine.engine, device_engine.device
    cue = Cue(phase=Phase.SIGNAL, cue_seq=0, has_target=True, target_direction_rad=-0.5)
    engine.handle(cue, SuppressionContext(), doa_angle_rad=0.9)
    assert device_engine.calls == [("glance", device, "face", -0.5)]  # the cue's own direction wins over the live one
    assert device_engine.worker.sequences == []


def test_the_device_path_without_an_expression_device_draws_on_the_client(hook_table):
    calls: list[tuple] = []
    seams.set_expression_hooks(
        "face",
        ExpressionHooks(
            motion=_kit([]),
            renderer_factory=lambda: lambda primitive, target, profile, **kw: calls.append((primitive, target)),
            renders_on_device=True,
        ),
    )
    client = SimpleNamespace(holds=0)
    client.hold = lambda: setattr(client, "holds", client.holds + 1)
    engine = ExpressionEngine(client, _profile("face"))
    engine.handle(Cue(phase=Phase.HEARD, cue_seq=0), SuppressionContext())
    engine.handle(Cue(phase=Phase.CANCEL, cue_seq=1), SuppressionContext())
    assert calls == [("listen", client)] and client.holds == 1


def test_stop_on_the_device_path_holds_the_device_not_the_worker(device_engine):
    outcome = device_engine.engine.handle(Cue(phase=Phase.CANCEL, cue_seq=0), SuppressionContext())
    assert outcome.rendered
    assert device_engine.device.holds == 1 and device_engine.client.holds == 0 and device_engine.worker.stops == 0


def test_render_turn_state_goes_to_the_hook_with_the_device(device_engine):
    device_engine.engine.render_turn_state("listening", mood="happy", firmware_version="1.2")
    device_engine.engine.render_turn_state("thinking")
    assert device_engine.turn_states == [
        ("listening", device_engine.device, "happy", "1.2"),
        ("thinking", device_engine.device, None, None),
    ]


def test_render_turn_state_falls_back_to_the_client_and_is_silent_without_a_hook(hook_table, worker_engine):
    worker_engine.engine.render_turn_state("listening")  # no hook: nothing happens, nothing raises
    seen = []
    seams.set_expression_hooks(
        "face",
        ExpressionHooks(motion=_kit([]), renderer_factory=lambda: lambda *a, **k: None, render_turn_state=lambda *a, **k: seen.append(a)),
    )
    client = SimpleNamespace()
    ExpressionEngine(client, _profile("face")).render_turn_state("speaking")
    assert seen == [("speaking", client)]


def test_the_asleep_rule_decides_whether_the_head_breathes(worker_engine, device_engine):
    arbitration = ArbitrationState(expression_active=True)
    for fixture, breathes in ((worker_engine, True), (device_engine, False)):
        engine = fixture.engine
        assert engine.sleep_breathe(0.0) is False  # awake
        assert engine.set_sleep(True, arbitration) is not None
        assert engine.sleep_breathe(100.0) is False  # first call schedules the breath
        assert engine.sleep_breathe(100.0 + SLEEP_BREATHE_PERIOD_S - 1) is False
        assert engine.sleep_breathe(100.0 + SLEEP_BREATHE_PERIOD_S) is breathes
    sequences = worker_engine.worker.sequences
    breath = sequences[-1][1]
    assert (
        sequences[-1][0] is Layer.EXPRESSION
        and len(breath) == 2
        and [blend for _, blend in breath] == [engine_module.SLEEP_BREATHE_HALF_S] * 2
    )
    assert breath[0][0].pose.pitch == pytest.approx(-engine_module.SLEEP_BREATHE_LIFT_RAD) and breath[1][0].pose.pitch == 0.0
    assert device_engine.worker.sequences == []


def test_the_gaze_and_idle_layers_use_the_kits_layer_enum(worker_engine):
    engine, worker = worker_engine.engine, worker_engine.worker
    engine.set_gaze(HeadPose(yaw=0.2), 0.1)
    engine.clear_gaze()
    engine.set_idle(HeadPose(), None)
    engine.clear_idle()
    assert [layer for layer, _ in worker.layers] == [Layer.GAZE, Layer.IDLE]
    assert worker.cleared == [Layer.GAZE, Layer.IDLE]
    assert worker.layers[0][1] == {"pose": HeadPose(yaw=0.2), "body_yaw": 0.1, "duration_s": 0.1}


def test_the_engine_forwards_the_workers_own_calls(worker_engine):
    engine, worker = worker_engine.engine, worker_engine.worker
    engine.set_speech_rms(0.4)
    assert worker.rms == 0.4 and engine.antenna_probe() == "probe"
    engine.close()
    assert worker.closed


# ---- the cue rules (the bots' own engine tests, on the fake worker) ------------------------------------------------------


def test_the_scripted_bench_sequence_renders_every_mapped_primitive(worker_engine):
    rendered = {
        o.primitive for o in (worker_engine.engine.handle(cue, SuppressionContext()) for cue in scripted_bench_sequence()) if o.rendered
    }
    assert rendered == {"listen", "glance", "tilt", "nod", "perk", "attend", "speak", "settle"}


def test_a_cue_that_maps_to_nothing_renders_nothing(worker_engine):
    outcome = worker_engine.engine.handle(Cue(phase=Phase.PLAN, cue_seq=0), SuppressionContext())
    assert (outcome.rendered, outcome.primitive) == (False, None)
    assert worker_engine.worker.sequences == []


def test_a_suppressed_primitive_renders_nothing(worker_engine):
    outcome = worker_engine.engine.handle(Cue(phase=Phase.OUTCOME, cue_seq=0, outcome_ok=True), SuppressionContext(guard_forbidden=True))
    assert (outcome.rendered, outcome.primitive, outcome.suppressed_reason) == (False, "nod", "guard_forbidden")
    assert worker_engine.worker.sequences == []


def test_muted_suppresses_a_cue_but_set_muted_renders_the_pose_once_per_edge(worker_engine):
    engine, worker = worker_engine.engine, worker_engine.worker
    muted = engine.handle(Cue(phase=Phase.HEARD, cue_seq=0), SuppressionContext(muted=True))
    assert (muted.rendered, muted.suppressed_reason) == (False, "muted")
    arbitration = ArbitrationState(expression_active=True)
    first = engine.set_muted(True, arbitration)
    assert first is not None and first.rendered_primitive == "muted"
    assert engine.set_muted(True, arbitration) is None  # no edge
    falling = engine.set_muted(False, arbitration)
    assert falling is not None and falling.rendered_primitive == "settle"
    assert len(worker.sequences) == 2


def test_set_muted_defers_until_arbitration_releases(worker_engine):
    engine, worker = worker_engine.engine, worker_engine.worker
    assert engine.set_muted(True, ArbitrationState(tracking_active=True)) is None
    assert worker.sequences == []
    caught_up = engine.set_muted(True, ArbitrationState(expression_active=True))
    assert caught_up is not None and caught_up.rendered_primitive == "muted"


def test_duplicate_and_after_done_cues_are_dropped_and_counted(worker_engine):
    engine = worker_engine.engine
    context = SuppressionContext()
    engine.handle(Cue(phase=Phase.HEARD, cue_seq=1), context)
    engine.handle(Cue(phase=Phase.HEARD, cue_seq=1), context)
    engine.handle(Cue(phase=Phase.DONE, cue_seq=2), context)
    late = engine.handle(Cue(phase=Phase.OUTCOME, cue_seq=3, outcome_ok=True), context)
    assert late.suppressed_reason == "out_of_sequence" and engine.dropped_cues == 2


def test_a_newer_cue_renders_after_an_earlier_one_was_suppressed(worker_engine):
    engine = worker_engine.engine
    cue = Cue(phase=Phase.OUTCOME, cue_seq=0, outcome_ok=True)
    suppressed = engine.handle(cue, SuppressionContext(guard_forbidden=True))
    allowed = engine.handle(cue.model_copy(update={"cue_seq": 1}), SuppressionContext())
    assert suppressed.rendered is False and allowed.rendered and allowed.rendered_primitive == "nod"


def test_render_primitive_refuses_an_unknown_name_and_reports_suppression(worker_engine):
    with pytest.raises(ValueError, match="unknown expression primitive 'dance'"):
        worker_engine.engine.render_primitive("dance", SuppressionContext())
    muted = worker_engine.engine.render_primitive("listen", SuppressionContext(muted=True))
    assert not muted.rendered and muted.suppressed_reason == "muted"


def test_alarm_renders_on_each_edge_only_and_bypasses_mute(worker_engine):
    engine = worker_engine.engine
    on = engine.set_alarm(True)
    assert on is not None and on.rendered_primitive == "alarm"
    assert engine.set_alarm(True) is None
    off = engine.set_alarm(False)
    assert off is not None and off.rendered_primitive == "settle"


def test_the_held_look_is_requested_on_the_expression_layer(worker_engine):
    outcome = worker_engine.engine.render_held_look()
    assert outcome.rendered and worker_engine.worker.sequences[0][0] is Layer.EXPRESSION


def test_the_ambient_render_reports_a_suppression(worker_engine):
    assert not worker_engine.engine.render_ambient("listen", SuppressionContext(muted=True)).rendered
    assert worker_engine.engine.render_ambient("settle", SuppressionContext()).rendered


# ---- a body with no motion kit ---------------------------------------------------------------------------------------


@pytest.fixture
def kitless_engine(hook_table):
    """A body that only draws on its own device and moves its head through its own driver: no motion kit, no worker."""
    calls: list[tuple] = []
    turn_states: list[tuple] = []
    device = SimpleNamespace(name="device", holds=0)
    device.hold = lambda: setattr(device, "holds", device.holds + 1)
    client = SimpleNamespace(name="client", expression_device=device)

    def renderer(primitive, target, profile, *, doa_angle_rad=0.0, real_time=False):
        calls.append((primitive, target, profile.id))

    seams.set_expression_hooks(
        "face_only",
        ExpressionHooks(
            renderer_factory=lambda: renderer,
            renders_on_device=True,
            expression_device=lambda c: getattr(c, "expression_device", None),
            render_turn_state=lambda state, target, *, mood=None, firmware_version=None: turn_states.append((state, mood)),
        ),
    )
    engine = ExpressionEngine(client, _profile("face_only"))
    return SimpleNamespace(engine=engine, device=device, calls=calls, turn_states=turn_states)


def test_a_kitless_device_body_renders_ambient_and_turn_state_and_closes_cleanly(kitless_engine):
    e = kitless_engine
    assert e.engine._worker is None
    assert e.engine.render_ambient("settle", SuppressionContext()).primitive == "settle"
    assert [c[0] for c in e.calls] == ["settle"]
    e.engine.render_turn_state("listening", mood="happy")
    assert e.turn_states == [("listening", "happy")]
    e.engine.close()


def test_a_kitless_body_answers_the_worker_only_calls_with_neutral_values(kitless_engine):
    engine = kitless_engine.engine
    assert engine.dropped_cues == 0
    assert engine.antenna_probe() is None
    engine.set_speech_rms(0.2)
    engine.set_gaze(HeadPose(yaw=0.1), 0.0)
    engine.clear_gaze()
    engine.set_idle(HeadPose(), None)
    engine.clear_idle()
    assert engine.sleep_breathe(10_000.0) is False


def test_no_motion_kit_without_a_device_renderer_is_refused_with_what_to_do():
    with pytest.raises(ValueError, match="renders_on_device=True.*MotionKit"):
        ExpressionHooks()
