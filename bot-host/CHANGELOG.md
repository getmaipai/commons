## [0.145.1] - 2027-01-02

### Fixed

- Dashboard: signing in with `?token=` also works when the bot draws its own front page.

## [0.145.0] - 2027-01-02

### Changed

- Dashboard: muting and the movement buttons need a sign-in from any device other than the host computer. Open the page once with `?token=` (from `<command> settings-token`), as on the settings pages.

## [0.144.0] - 2027-01-02

### Added

- Duplex wire: Home to bot `{"type": "floor", "open": true, "seconds": n}` and `{"type": "floor", "open": false, "reason": "quiet" | "cap" | "dismissed" | "sleep" | "closed"}`. While the floor is open the server answers every line with no name; a bot shows its listening signs for exactly that state. Builders `floor_open`, `floor_closed`, reader `parse_floor`; the shared client calls `handler.floor(is_open, seconds, reason)`. A malformed one is ignored, and a handler without `floor` ignores it.
- Duplex wire: an optional `quiet_wake_wait_s` on a `floor` message, the longest the server takes to answer a quiet wake. The client calls `handler.quiet_wake_wait(seconds)`; `soft_word.Engagement(started, drop_after_s=...)` uses it as the drop time, never shorter than `DROP_AFTER_S` (6 s) and never longer than 30 s.
- Duplex wire: `woke(kind, wake_rad=None)` builds the bot's wake message for the middle of a session (`{"type": "woke", "woke": "wake_word" | "antenna" | "stare" | "soft_word", "wake_rad"?}`), so a wake no longer needs a new session.

## [0.143.0] - 2027-01-01

### Added

- `room_talk_panel`: a section on the shared Home page for a bot with `room_talk`. It shows whether the room is quiet or busy, the signs behind that, and whether hearing help is on and why. The dashboard serves it at `/api/room`.
- `presence/room_talk_view.py`: the bot calls `update(RoomTalk.block())`; the panel reads from it. Memory only, no history. A block older than two minutes is dropped.
- Duplex wire: Home to bot `{"type": "hearing_help", "on": bool, "reason": str}`. A malformed one is ignored.

## [0.142.0] - 2027-01-01

### Added

- `presence/room_talk.py`: `RoomTalk`, four running numbers about talk in the room, fed once per microphone block (voiced or not, level, and a bearing when the array has one). It gives the share of the last two minutes that held speech, whether talk ran into the wake word, up to four directions speech came from, and the level between words. It keeps one flag, one level and one bearing per block for at most two minutes, never audio or words, and nothing is written to disk. Each number is null until the bot can measure it.
- Capability `room_talk`. With it, `source_feed.source_sample(room=...)` adds the block to a version 2 `source_evidence` sample. A bot sends it only when its hub asks for it (`accepts` token `source_evidence_room`).

## [0.141.0] - 2027-01-01

### Changed

- `presence/room_survey.py`: talk in the room no longer ends a look-around. A bot cannot tell a television from a person, so with a screen on every look-around ended after no pictures and the room was never learned. While `heard()` is true a look now holds still up to `LISTEN_S` (2 s) longer, then goes on. A new `called()` callback ends it when the bot hears its name, with the result `"called"`; the old `"spoken"` result is gone. A look-around called away before one picture stays due.
- `run_survey` reports head moves that failed twice: the result carries `missed` and `fault`, and `describe` names the count, the reason and what to do. Before, a timed-out move was hidden behind whatever ended the look-around.

## [0.140.0] - 2027-01-01

### Changed

- `speech/turn_tones.py`: the thinking sound is now a soft two-beep ping with a fading echo (owner's pick), at peak 0.08. `render` returns one 2 second loop. `TurnTones` takes an optional `stop(sound_id)`: a bot that passes it repeats the ping from `play` until `stop`, which comes when Home speaks, listens again or the session ends. Listening itself is silent.

## [0.139.0] - 2026-12-31

### Added
- `presence/source_evidence.py` and `presence/evidence_session.py`: the people helpers that were in the Reachy repo. The bot passes its camera's focal length.

## [0.138.0] - 2026-12-31

### Fixed

- `speech/turn_tones.py` makes its tone in plain Python, so importing it no longer loads numpy. `render` returns a list of floats.

## [0.137.0] - 2026-12-31
- `presence.wake_stats`, `pulse_seams` and `link.signed_state` hold the wake counters, pulse words and signed state and pulse senders; `presence.cue_runner` holds the nod, smile, think and startle plans. Bots import them.

## [0.136.0] - 2026-12-31

### Added

- `speech/turn_tones.py`: the soft tones around a wake. A person's wake gets one thinking tone when Home starts thinking; dropped overheard speech gets none.

## [0.135.0] - 2026-12-31
- `presence.reply_shows`: mood to primitive table, reply tag stripping, a move cut to 3 s with ease-out, and whole-sentence requests for the body game and move teaching. A bot switches them on.

## [0.134.0] - 2026-12-31
- NF2/NF5: add the `mic_array` capability and `MicArray` seam. The shared source evidence sender reads beam and microphone level readings only when the bot declares the capability, and emits v2 only when a reading is available. Bots without the capability keep the v1 message unchanged.

## [0.133.0] - 2026-12-31
- Eyes: `presence.wake_blink` blinks a waking bot's eyes until its camera gives a lit, steady picture (at most 15 s). A bot switches it on.

## [0.132.0] - 2026-12-31
- Voice: `DuplexPlayer` can buffer reply audio (capability `playout_buffer`): it starts when 400 ms waits or no more arrives, waits once after a gap, and raises the target to 600 then 800 ms. A bot switches it on.

## [0.131.0] - 2026-12-31
- Touch and sound: `speech.ringing_phone` finds a phone ringing on a steady beat. A bot switches it on. Thresholds are not yet measured on a robot.

## [0.130.0] - 2026-12-31
A bot switches these on. Thresholds are not yet measured on a robot.
- `presence.motion_priority`: ranked head claims that expire; `HeadController(arbiter=...)` applies it. Without one nothing changes.
- `presence.enter_leave`: enter and leave with two distances; no reading for 10 s also leaves.
- `presence.rest_axis`: the learned "up" of a resting body.
- `presence.stall_release`: torque off a joint held far from its command, back once it is close again.

## [0.129.0] - 2026-12-30
New building blocks; a bot switches them on. Thresholds are not yet measured on a robot.
- Touch and sound: `presence.mic_scratch` (a fingernail on the shell), `presence.head_pat` (a pat from head pose error), `presence.antenna_gestures` (pushes while moving, double, hold, both).
- Knock: `KnockDetector.note_command` masks the body's own moves, and the two knocks must come from the same side.
- Motors: `presence.motor_noise` (profile and subtract servo hiss), `presence.camera_self_test` (roll the head, check the picture turns).
- Attention: the direction of a thing that bored the robot is ignored for a minute; people and pets never are.
- Games: `games.body_input.feed_body` turns head and antenna readings into quiz answers.

## [0.128.1] - 2026-12-30
- Fix: a bot's own wake scorer without a wake bar no longer crashes the conversation loop after a wake.

## [0.128.0] - 2026-12-30
- Importing the speaker lease, the safety alarm and the offline clips no longer loads numpy or scipy: they load at first use (`lazy_numpy`).

## [0.127.0] - 2026-12-30
Building blocks for a bot to switch to; nothing changes until it calls them.
- Signed-in calls to Home: `link.signed_request` renews the sign-in once on a 401 and never follows a redirect.
- Secret files: `private_file.write_private` and `keep_backup` create a `0600` file from its first byte. The pairing file now uses it.
- Route table: `link.role_ports` carries the `robot-network` table (checked against `spec`), so `HubPorts` no longer needs one from the body.
- Settings and poses: `envvars.env_str`, `env_value`, `env_flag`, and `expression.humane_move.pose_yaw_pitch`.

## [0.126.0] - 2026-12-30
- Voice: with two or more other voices heard lately, talk-over needs a louder voice. A greeting heard in a partial transcript now sends a listening nod cue.
- Mood: `MoodState.speech_speed()` gives the speaking speed for the current mood.
- Body: `body_turns.BodyFeltTurns` turns pickups, shakes and falls into at most one model turn per cooldown (`HandlingReaction(felt=...)`). Idle movements are smaller while carried (`IdlePolicy.update(carried=True)`).
- Presence: `group_manners` (glance at a newcomer, turn before addressing someone) and `antenna_signs` (poses for recording, thinking, muted, error). A bot switches these on.

## [0.125.0] - 2026-12-30
New building blocks. Nothing here is switched on by itself; each bot wires what it supports, and the thresholds are not yet measured on a robot.
- Presence: `enter_leave` (two distances, no flapping), `approach` (a face getting wider), `engagement` (a running score per person), `voice_face_tie` (which face the voice belongs to), `listener_left` (end a reply when its listener leaves).
- Body: `rest_axis` (lifts measured from the learned rest), `stall_release` (torque off a joint held far from its command).
- Expression: `sentence_gesture` (one move per spoken sentence), `idle_timing` (blink and glance timing), `smile_reflex.sized_cue` (a different size for each answered smile).
- Music: `dance_beat` starts and stops a dance from heard music, with the servo noise taken out.
- Surroundings: `MoodState.surroundings()` makes a bot sleepy in a dark room or on a low battery and livelier in noise.
- Chirps: `speech.chirps` maps events to short chirps and purrs computed at run time (capability `chirps`).
- Head quiz: `games.tilt_quiz.TiltQuiz` takes a head tilt or antenna push as the answer (capability `body_games`).

## [0.124.0] - 2026-12-30
- Voice: the detector starts fresh after long quiet, the reply's own words heard back are ignored, a side that keeps making the same sound stops drawing glances, and repeated empty wakes raise the wake bar.
- Stored mood: `companion_state.mood.MoodState` keeps a pleasure, arousal, dominance vector that halves every 3 hours and survives a restart.
- Mood decay: `expression.decay.MoodChain` steps a shown mood down to neutral (embarrassed, happy, neutral); a touch restarts the step.
- Petting mood: `MoodState.petted()` lifts the stored mood.
- Petting ladder: `presence.petting.PettingLadder` answers content, warning, then enough with a 2 minute cooldown.
- Bond: `companion_state.bond.Bond` keeps a score per person id with shrinking gains.
- Drives: `companion_state.drives.Drives` reads boredom and company, which grow while the bot is alone.
- No guilt: an offer line that blames or pleads is not spoken (`companion_state.no_guilt`); the offer gesture still shows.

## [0.123.0] - 2026-12-30
- Command channel: the reconnect delay resets only after a connection that lasted a minute, non-command frames reach an optional `reply_handler`, and remembered command ids are capped.
- Command channel: a command past its `expires_at` is not run; it is acknowledged with `result: "expired"`.
- Command channel: handlers run one at a time on their own thread, so a slow one no longer stops heartbeats. A handler may now run off the channel thread.

## [0.122.0] - 2026-12-30
- Motion governor: `take_stalled()` reports only pulled-back joints that were not following (standing or moving away for 0.2 s), so a log can say "held" without counting a motor that merely trails a move. Motion itself is unchanged.

## [0.121.0] - 2026-12-30
- Offline lines: `OutageSpeech` (silent when the brain is lost, a line only when someone talks, "back" only for someone who was told) and `SEARCH_WAVE`, a small antenna wave while reconnecting.

## [0.120.0] - 2026-12-30
- Motion governor: an actuator may set `hold_max` and `hold_rate`. A joint standing at its allowed lead earns more, up to that cap, so a position-only motor carrying a load gets the torque it needs; a release moves it at most `max_lead` plus what it learned. Nothing is learned while held. Actuators without the two fields behave as before.

## [0.119.0] - 2026-12-29

### Added

- A bot that declares `motor_temperature` reports motor temperatures on the shared health record and panel, flagged hot at the bot's own threshold. Additive: other bots are unchanged.

## [0.118.0] - 2026-12-28

### Added

- `BotIdentity.hfov_deg` declares the camera's horizontal field of view once. Geometry hello, look bearings, shared gaze and face watch use that value; bots that omit it keep the 68.75 degree default.

## [0.117.2] - 2026-12-28

- `DuplexPlayer.take_gap()` reports reply audio gaps over 50 ms and identifies whether the speaker was waiting for audio or the machine wrote queued audio late.

## [0.117.1] - 2026-12-27

### Fixed

- The Mind page shows a picture that already exists when you open it, not only the next new one.

## [0.117.0] - 2026-12-27

- `mind_tap` (the bot-side events of the Mind page, written to RAM only while watched) and `mind_stream` (`python -m maipai_bot_host.mind_stream`, run over ssh) are shared.

## [0.116.2] - 2026-12-27

- The settings page's own sidebar shows Mind too.

## [0.116.1] - 2026-12-27

- The Mind item is in the sidebar only; the phone bar keeps its items.

## [0.116.0] - 2026-12-27

- Add the optional `mind_view` capability, an in-memory shared dashboard page for live sense, think and do events, optional picture boxes, and source availability. Local viewers only; no commands or disk storage. Bot sources register through `DashboardHooks.mind_source`; see `docs/dev/mind-view.md`.

## [0.115.0] - 2026-12-27

- `presence.head_owner.PersonLock`: keep the head on the person who prompted across temporary face loss. Voice turns near the lock yaw remain allowed, search stays available until a face is found, and explicit spoken moves, face-lock moves, sound glances and look-up moves retain their existing allowance. Tests cover lock persistence, firm search refusal, allowed moves and release.

## [0.114.0] - 2026-12-26

- Add bot-neutral aim command parsing, pose and picture query helpers, and declared camera geometry for hello frames.

## 0.113.0

- Capability `urgent_cues`: `link/urgent_cues.py` is the one bot-neutral sender for urgent cues (smoke, a child with something dangerous, a fall, crying, a stranger, self-harm, injury). `Cue.to_wire()` refuses a kind outside the fixed list, a bad score or an unknown field, so a cue never carries words, pictures or sound; `send_cue`, `send_answer` and `send_adult_arrived` use any `pairing_flow.Send`. It decides nothing and keeps nothing: Home ranks, speaks the calm line and tells the adults. Needs spec 0.1.626 for a robot session to reach the routes. The robot-side detectors stay in each bot's repository.

## 0.112.2

- Privacy fix: onnxruntime no longer phones home. Measured on macOS arm64 with onnxruntime 1.30.0 from PyPI (per-process byte counts): `import onnxruntime` alone sends nothing; about 12 s after the first InferenceSession the process connects to a Microsoft telemetry address on port 443 (about 5.3 KB out, 9.6 KB in); `onnxruntime.disable_telemetry_events()` called first still connects; `ORT_DISABLE_TELEMETRY=1` set before the import sends 0 bytes. Linux was not measured. `import maipai_bot_host` now sets the variable, the new `onnx_runtime.load()` is the one way to import onnxruntime (all five bot-host imports use it), and `drift_guard` fails a bot file that imports it directly unless the allow file lists it with a reason. Tests: variable set from an unset, "0" or empty parent environment; the seam; a source scan; the guard rule.

## 0.112.1

- Behavior rows: nine split from mixed ones so a bot's hardware limit is its own row, each declared for both bots: `idle-antenna-sway`, `idle-head-micro-poses`, `battery-percent-rungs`, `power-panel-percent`, `unit-logs`, `unit-screen-capture`, `unit-camera-capture`, `touch-surface-gestures`, `timer-countdown-display`. A row is implemented only where a named test on the bot's main drives the runtime path. No code change.

## 0.112.0

- Removed `presence.placement` and the `placement` capability (added in 0.111.0, never used on a robot). A bot does not guess floor or table from face heights: what it says about its surroundings comes from what it perceives (the scene pictures), or it is not said. Hubs ignore the `placement` query on a scene picture.

## 0.111.0

- `presence.placement`: where a bot stands, as a guess with a confidence (`low`, `raised` or `unknown`), from how far above the camera faces appear. `PlacementEstimator` collects face elevations for one placement and forgets them on `lifted()`; `Placement.as_query()` puts a known record on a call that already goes to the hub and adds nothing when unknown. Capability `placement`. Tests: floor and table angles, the overlap is unknown, too few looks is unknown, a lift forgets.
- `speech.reply_window`: a spoken question opens the microphone. The hub sends `duplex_wire.reply_window(seconds)` (`{"type": "listen", "reason": "reply_expected"}`); `ReplyWindow` holds the bot in the conversation until it closes; `expects_reply(line)` judges a line said with no hub session; `may_say_unheard(line)` refuses a question from a producer nobody listens after. `ReplyWindow.expect()` plus `tick(now, speaking)` start the window when the speaker falls silent. `duplex_wire.said(text)` (also a hello field) tells the hub a line the bot said by itself, so an announce that asks is answered too. Default 15 s (the 8 s follow-up window plus 7). Capability `reply_window`.

## 0.110.5

- `motion_plan.MoveSpacing.clear(kind)`: forget the last send of one kind. A body calls it with the opposite call (motors off ends the window of motors on), so a wake right after a lift can switch the motors on instead of being refused for up to 10 s and leaving the robot limp. Two sends of one kind with no opposite call between them are still spaced.

## 0.110.4

- `presence.rest_notice.RestNotice`: a resting body notices a person who comes into view after 60 s of nobody (confirm window 1.5 s, one notice per 5 min, never on someone already there, blind spells forgotten), with the `decide_at_rest` holds. Pure; capabilities `camera` and `motion`. Tests: each hold, flicker, already there, once per five minutes.

## 0.110.3

- Behavior declarations, StackChan: `expression-suppression`, `battery-lines` and `low-battery-slowdown` are implemented (StackChan main `f8392a6e`). No code change.

## 0.110.2

- `MotionGovernor`: a joint whose command runs more than `max_lead` (plus the `lead_lag` allowance) ahead of the measured position is now clamped to that lead and its command speed is cut to the speed the motor really makes toward it, instead of being snapped onto the motor with its speed zeroed. A motor that cannot keep up, or whose reading arrives late, no longer restarts its ramp every tick (on 2026-12-25 the stop-time sleep took 25 s, and a simulated antenna with a 0.12 s late reading never arrived in 15 s). A held joint still stops the command: the command waits `max_lead` ahead with no speed. Tests: late-reading and saturated motors arrive in the motor's own time; a hand holding a saturated motor still stops the command.

## 0.110.1

- Tier 1 drafts (nl, pl, tr, sv, da, nb, cs) for the 47 catalog keys the shared Time and Network pages added (`settings.ui.tm.*`, `settings.ui.nw.*`); a bot that pinned 0.104.0 or later failed its own "every catalog key has a draft" test without them. `tests/test_i18n_tier1_complete.py` now fails here when any catalog key lacks a draft in any of the seven languages.

## 0.110.0

- `presence.notify_gesture.decide_at_rest`: the hold rule for a body whose own cue player is not running (before a first wake, between sessions). A resting body (awake, head up, no conversation open) may play Home's nod or perk with its own motors; it holds with `asleep` (a sleeping body never moves), `being handled`, `stuck or fallen`, `quiet hours`, `not resting`, `speaking`, `waking` or `too soon` (at most one gesture per `REST_GAP_S`, 20 s). `decide` is unchanged.

## 0.109.1

- `Actuator.lead_lag` is safer for a hand: only the speed the motor really moves at along the command counts (measured over 0.06 s, signed, never more than the command's), with a floor of half a lag of full acceleration for the first moment of a move. A joint a hand holds or pushes back earns no allowance beyond that floor and is rebased within `max_lead` plus `lead_lag` times the floor speed, with no memory of the speed it had before the hand arrived (0.109.0 kept that speed for `lead_lag` seconds, so a hold that began mid-move let the command run ahead by speed times lag). New tests: real first-order tracking lag never rebases (a 165 degree antenna sleep, a head nod and a head turn), and holds at several lengths, mid-move and from rest, pushes against and along the motion, all stay inside the speed and acceleration limits on release.

## 0.109.0

- `Actuator.lead_lag` (added in 0.108.0) now counts only the speed the motor really moves at (measured over 0.1 s, and never more than the command's): a motor that follows its command may trail it by that speed times `lead_lag`, a motor a hand holds moves at none and keeps only `max_lead`. In 0.108.0 the command's own speed counted, so a held actuator under a moving command could run ahead by speed times lag.

## 0.108.0

- `Actuator.lead_lag` (seconds, default 0): while the command moves, `max_lead` grows by the recent speed times this, so a motor that merely trails its command is not taken for a hand. Without it a 60 deg/s antenna move beat a 4 degree lead every tick, the command was reset to the motor each time, and a 165 degree sleep move took 26 s instead of 3. A joint that stops (hand) still holds the command back to `max_lead`.

## 0.107.1

- `speech/volume_command.py`: `FILLER_WORDS` and `level_in` are public names, so a bot can reuse the spoken filler list and the number-word reader. `_FILLER_WORDS` and `_level_in` stay as aliases for one release.

## 0.107.0

- `settings_ui.shared("minichip")` (`settings_ui/p_minichip.py`): the Mini AI chip on the Home card (`miniChipEl`, `miniChip`, the `.mchip` styles), drawn once for both bots; the only difference was the API prefix (`__API__/brain/mini-ai`).

## 0.106.0

- `settings_ui.shared("voice")` (`settings_ui/p_voice.py`): the voice list (installed, download with progress, Play) as `voiceList(o)` and the wake word maker as `wakeMakerView(page)`, lifted from the two bots' identical copies. `o.choose` turns on radio rows for a bot that lets the person pick a voice; `o.body` adds fields (the picked robot) to the Play request. No new route or seam: the routes are the shared `voices`, `voice/test`, `voices/download` and `wakeword` ones. The Voice page's rows and the speech and listening settings stay each bot's own.
- The Network page's rows (`netcheck`, `netrobots`, `netaway`) sit on the bot's own Network front page when its table has one, else on its System page (`NETP`), so a bot whose navigation is full needs no extra page.

## 0.105.0

- `time_page` and capability `time_page`: the shared Time page (docs/plans/time-page-shared.md). `sntp_probe` (the source rule, the six-server list, the SNTP test) moves here from StackChan, unchanged; `i18n_time` holds the page words and the plain sentences (English, Spanish) with both privacy disclosures; `seams.set_time_facts(read, save_source, save_zone)` is the bot's part (the zone and the source are the robot's own clock); routes `GET <api>/time?unit=`, `POST <api>/time`, `POST <api>/time/zone` and `POST <api>/time/test` (admin only; capability checked before the import; the source rule runs before the bot sees a name; one test at a time; only the offset comes back); page module `settings_ui.shared("time")` with the row `time`. A robot whose clock the host cannot change passes only `read`: the controls are not drawn.

## 0.104.0

- `network_page` and capability `network_page`: the shared Network page (docs/plans/network-page-shared.md). One document from the health document plus the bot's own extras (`seams.set_network_facts(read)`), trimmed to an allowlist with every address checked and any `tskey-` value masked; routes `GET <api>/network` and `POST <api>/network/check` (admin only, the capability checked before the module is imported); page module `settings_ui.shared("network")` with the rows `netcheck`, `netrobots` and `netaway` (status only); words in `i18n_network`. The away switch and its route come back with the first bot that can really switch the connection. Replaces StackChan's check and robots views; its Away tab and setup wizard stay StackChan's.

## 0.103.0

- `motion_policy.py` and capability `motion_policy`: one answer to "may the head move now?" for every bot. `Facts` is what the bot reads from its own sensors (`fallen_reason`, `held`, `listening`, `moving`, `in_turn`, `must_be_still_reason`, `busy_reason`, `resting`); `decide(facts, source, ...)` returns `(allowed, reason)` in one order: never move, essential return to center, the unit's movement limit, listening, a move already running, the ambient checks (a response to a person skips them), then the bot's own per-minute cap. A fact a bot lacks stays off and its step never fires. The bot keeps its own enforcement point.

## 0.102.0

- `ExpressionHooks.motion` is optional. A body that draws only on its own device (`renders_on_device=True`) and moves its head through its own driver passes no `MotionKit`; the engine then builds no worker and every worker-only call (`set_gaze`, `set_idle`, `sleep_breathe`, `set_speech_rms`, `antenna_probe`, `close`) answers a neutral value. `motion=None` without `renders_on_device` is refused with a plain error. A body with a kit behaves exactly as before.

## 0.101.0

- Capabilities `voice_volume_commands`, `voice_timers` and `earcons`, moved from the StackChan host so the definition lives once. `speech/volume_command.py`: spoken volume words ("louder", "volume to 60", "mute") into a `VolumeCommand`, and `VolumeControl` over two functions the bot supplies (`read_level`, `set_level`); the size of one step is the bot's `step=`. `initiative/voice_timers.py`: voice alarms and timers with no model (`parse_alarm_command`, `AlarmControl` over the bot's timer service: `set_timer`, `set_alarm`, `list_timers`, `cancel`). `speech/earcon_rules.py`: `EarconRules`, `refusal` (mute, sounds off, night, the urgent cue) and `ChimeGate` (allow list, least gap, daily cap). `presence/battery_lines.percent_line`: the low-battery line for a bot that reads percent, beside the volts rule.

## 0.100.1

- Behavior row `reconnect-keeps-wake-mic`: a reconnect to Home never takes the microphone before Home has answered, and the wake
  listener keeps it during an outage (found in 48 hours of a Reachy log: 31 percent listening in an hour with Home down). Reachy
  implements it in its kit and voice client; StackChan's unit keeps its own wake word and opens one socket per wake. The rule
  has no shared module yet (group D, proposed capability `reconnect_mic_hold`): `DuplexClient` never owns the microphone.
- Behavior row `outage-local-commands`: a wake while Home is away still answers time, timer, volume and stop on the bot and says the
  outage once. Reachy implements it behind its switch; StackChan does not yet (speech-to-text is Home's on a Home-brained unit).

## 0.100.0

- `behavior_guard`: `capabilities=NAME` is followed to a module-level `NAME = frozenset({...})` in the same file, so a bot that keeps its declared names in a constant no longer reads as declaring none.

## 0.99.0

- `presence.notify_gesture`: the shared answer to Home's `notify_gesture` command. `CUES` maps Home's gesture names (`arrival`, `perk`, `nod`) to a cue, and `decide()` says whether a body plays it or holds still (unknown gesture, no body, asleep, being handled, stuck or fallen, quiet hours). The body plays the cue and logs one line either way.

## 0.97.0

- `MotionGovernor`: `Actuator.max_lead` is how far the commanded position may run ahead of the measured one. Past it (a hand holds or pushes the actuator) the command is pulled back to the measured position, so it cannot whip to a far goal the moment the hand lets go. `take_rebased()` reports the gap per actuator.
- `MotionGovernor.take_limited()` reports, per actuator, the fastest speed a caller asked for and the limit that stretched it, so a bot can log every move it slowed. A clock jump already cannot shorten a move (a tick counts as at most `max_tick`); a test now says so. Tests in `test_motion_governor.py`.

- `DuplexClient` puts the bot's declared capabilities (an array of names) in its `hello`, field `capabilities`, so Home can turn on what the bot shows (Home ignores a name it does not know), such as the `reply_mood` cue. A `hello` extra passed by the caller still wins.

Every bot on this shared client, Reachy included, gains the field in its hello once it pins 0.97.0.

## 0.96.0

- `lan_advert`: the host's mDNS advertisement of the robot link (moved from StackChan `discovery_advert.py`). The bot passes its service types (the first is the label robots in the field ask for, later ones are extra) and TXT; LAN interfaces only, loopback-only hosts do not advertise, never fatal, `zeroconf` imported only when it starts. New capability `lan_advert`. `zeroconf` is not a dependency of bot-host: a bot that advertises lists it itself.

## 0.95.0

- Reply mood on the two-way voice socket (architect ruling MOOD-WIRE-A, 2026-12-25). `duplex_wire.mood_cue(mood)` builds the optional Home-to-bot message `{"type": "cue", "cue": "mood", "mood": <name>}`, sent before the sentence it colors; `parse_mood_cue` reads it. The shared client calls the new `DuplexHandler.mood(mood)` for a known name and drops an unknown one; an old bot ignores the message. New capability `reply_mood`. The mood names are `spec/vocab/reply-moods.json` (spec-v0.1.613), and a test keeps `reply_tags.MOODS` equal to it.

## 0.94.0

- `host_address`: this computer's LAN address for a robot (UDP connect to a TEST-NET address, then `ifconfig` or `ip -4 addr`; never loopback or link-local, Tailscale last), `describe(port)` for the address and `.local` name, `lan_ipv4s`, `local_host_name`, `mdns_name`. Moved from StackChan `host_address.py`; the port is now an argument, not `MAIPAI_XIAOZHI_PORT`. New capability `host_address`.
- `wire_types` gains `TURN_STREAM` (the turn-stream event types), `HEARTBEAT_REPLY` and `ENDPOINT_KINDS` (`lan`, `overlay`), so a bench stand-in or a bot that handles them no longer reads as carrying its own wire definition.

## 0.93.2

- `HubPorts` takes `auth_headers`, a callable that gives the headers (a session Cookie or a Bearer token) for the `/api/devices/me/hub-endpoints` fetch. Behind a leased-port gateway that call is not a pairing route, so without a credential it got 401 and the voice port was never found. The fetch now also sends `Origin`. Tests in `test_role_ports.py`.

## 0.93.1

- Reachy behavior declaration: `safety-alarm` partial (Reachy main 89df03c2 plays Home's alarm command through `initiative/alarm.py`: chime, recorded line, volume floor, amber eyes; no alarm pose, not yet proven on a robot).

## 0.93.0

- `link.state_frame.build_frame` takes `capabilities` (the bot's declared names, `identity.declared_capabilities()`) and sends them sorted in the state frame. Left out, the frame is unchanged and Home reads the list as unknown. Home (spec 0.1.612 `RobotState.capabilities`) writes the body block of the companion prompt from them. Two new capability names: `face_display` and `touch`.

## 0.92.0

- `name_head_run`: `--cache DIR` keeps every embedding on disk by a key (so a stopped run resumes; a rerun of a finished run takes seconds), each clip is made from a generator seeded by its key, and progress lines print to stderr every 100 clips or files.

## 0.91.0

- Capability `motors_off_held`: ONE definition of what a body does about being picked up, carried, tipped, put down or knocked
  over, in `presence/handling_reaction.py`. `HandlingReaction` rests the motors while the body is held or lying down, turns back on
  only motors it turned off, stands down when the detector takes the motors off too often, and says the carry, held, tipped,
  put-down and help lines (rate limited, no repeat until a pool is used up, never over another voice except the help line).
  `OwnMotion` tells the body's own move from a hand, `HardMove` finds a hard move in a hand, and `HandlingWatch` joins them with
  `presence/first_sign.py` and `presence/handling.py`. Moved from the first bot that ran it; the bot keeps its seam (motor calls,
  where its lines are, its flag files). Behavior row `motors-off-when-held` now names the module (group B).
- Room survey posting has one definition for every body. `presence/room_survey.py` `post_frame` and `finish_survey` take
  `cookie_line` (a whole `name=value` sign-in cookie) and `origin` (the `Origin` header Home's cross-site check reads), and no
  longer import `requests` unless no `session` is given. `link/plain_session.py` `PlainSession` is a session made of the standard
  library only (household TLS context, no redirect followed, an HTTP error status returned and not raised), for a body with no
  `requests`. Existing callers are unchanged.

## 0.90.1

- Behavior declarations after a row-by-row read of both bots at their main. Reachy: `smile-reflex` (the expression model is pinned in
  `agent/install.sh`), `care-mood` (pat counted, resting eyes show it) and `music-identify` (clip sent to Home on request) implemented;
  `lock-by-voice` not possible (no keypad to unlock with); `knock-detect` back to not-yet (the detector was removed); `link-encryption`
  partial (TLS when Home is on https). StackChan: `expression-primitives`, `child-present-hold`, `voice-search-sweep`, `wake-chime`,
  `wake-first-speech`, `ready-to-talk`, `wake-head-lift` and `listening-pose` implemented; `frozen-awake-revive` does not apply.
  `link-encryption` is retitled to name the behavior, not one bot's key exchange.

## 0.90.0

- Capability `hub_pairing`: ONE definition of the hub pairing protocol, with no transport. `link/pairing_flow.py` holds the routes, the
  code request body (label, kind, capabilities, enrollment code as a string), polling until approved or expired, the redeem (its
  `verify_identity` hook is a required argument, so a caller cannot leave the check out), the cookie line, the leased address
  check and the plain-words errors. No error or log line carries a token, the enrollment code or a response body. `link/plain_sender.py`
  is a sender made of the standard library only, for a small body with no `requests`. `HubLinkClient` now calls the flow with a
  `requests` sender; its public API and behavior are unchanged (its tests are the proof). The token store is still two things
  (`PairingStore` here, a bare token file in Reachy): recorded in the Reachy design note, not merged. A redirect is never followed
  (both senders), and `leased_url` allows plain http only to a tailnet (100.64.0.0/10) or loopback address and says what to do otherwise.

## 0.89.1

- StackChan behavior declarations: `speaker-owner` implemented (one speaker lease per unit); `motor-health-watchdog`, `link-watchdog` and `face-hold` not possible, each with its reason.

## 0.89.0

- The gateway pairs a gateway-mode robot with its one-time code (spec 0.1.611 routes). The window is closed unless `--pairing-ports` (or `MAIPAI_GATEWAY_PAIRING_PORTS`) names the robot's control port, closes for good when Home approves the poll, allows only exact method and path, only `poll_token` in a query, bodies up to 4096 bytes and 20 requests a minute per port, and logs nothing from these requests. Tests in `test_gateway_pairing.py`.

## 0.88.0

- `name_head_run`: `--noise-dir` mixes real noise into training clips and makes held-out noise test sets (`noise_alone`, and each real speech set again mixed with held-out noise); `--max-held`, `--max-noise`, `--noise-license`.

## 0.87.0

- Capability `state_report`: ONE definition of what a bot tells Home about itself. `link/state_frame.py` (moved here from a bot, same bytes: a golden test holds it) is the frame; `activity` gains `reconnecting`, `build_frame` takes `power` and `health` records handed in (a body with no seams) and `null_battery`. The records are pure functions that the seam readers call: `power_panel.reading_from(raw, now, curve, stale_s)` (a curve of `(volts, minutes)` points gives a time left and never a percentage) and `health_record.record_from(...)`, with `health_record.measurements_raw` turning a small Linux body's own numbers (`system_reading.System`) into a raw reading. `link.state.StateReporter` can send through a bot's own `put` (no HTTP package needed), signs in again on 401 or 403, and says a failure once in one plain line instead of a traceback; `send_frame` keeps the older-hub fallback.

## 0.86.1

- `link/body_api.py`: the server checks the caller's address before it reads any body, and answers 400 to a negative or non-numeric `Content-Length` (a negative length used to make the read wait for end of stream and tie up a handler thread).

## 0.86.0

- Two more capabilities moved from the Reachy agent, with their tests: `role_ports` (`link/role_ports.py`: `role_for` and `HubPorts` route each call to the port Home leased for its role, from the shared route table the body passes in) and `body_api` (`link/body_api.py`: `BodyApi` and `make_server`, the small look, clip, wake-events and health API the brain computer calls).

## 0.85.0

- Three capabilities moved from the Reachy agent, with their tests: `motor_fault` (`presence/motor_fault.py`: `MotorFault`, stop a faulted motor and ask for help once then every half hour; `RestartBackoff` for a motor loop that stopped for good), `sleep_touch` (`presence/sleep_touch.py`: a touch on a sleeping body from polled antenna positions) and `move_plan` (`motion_plan.py`: `plan_duration` to the bot's own limits, `SpeedCeiling`, `MoveSpacing`, `MoveRefused`).
- Two capabilities moved from the Reachy agent, with their tests: `quiet_sound` (`speech/quiet_action.py`: `quiet_during` plays a sound the body cannot turn down itself at `gain` x the volume and restores it) and `expression_model` (`vision/expression_model.py`: the on-bot smile model's input, score and `load`, the `classify` that `presence/smile_reflex` asks a body for).
- Two capabilities moved from the Reachy agent, with their tests: `onnx_wake` (`speech/onnx_wake.py`: the openWakeWord frame pipeline, `Detector` and `NameHead`, with the model loader injectable and onnxruntime imported only when used) and `body_cues` (`presence/cue_runner.py`: `CueRunner` plans the notice, offer, relax and glance cues; a body passes `CueLimits`).

## 0.84.0

- `CommandChannel` optional settings for a bot whose Home link differs a little, all off by default: `default_handler(kind, payload)`, `ack_fields(result)` (extra top-level ack keys instead of `state`), `ack_on_error`, `header_hook`, `ssl_context`, `heartbeat_s` (the bot's own heartbeat) and `on_auth_failure` (Home refused the sign-in with 401 or 403). Lets a bot with its own hand-written channel use this one.

## 0.83.1

- The 0.83.0 modules no longer name the bot they came from, and a test fails when commons source names a bot product on a new line (11 old lines remain; the count only goes down).

## 0.83.0

- Capability `brain_rediscovery` and `link/rediscovery.py`: a bot finds its brain computer again after the address changes, from the multicast announcement (`parse_announcement`, `Rediscovery` with lost, found and repoint events, `listen_once`). Standard library only. Moved from the Reachy agent.
- Capability `announce_speech` and `link/announce_speech.py`: say a line Home announced, waiting for a free speaker lease, urgent cutting in, never over a person. The bot supplies `fetch`, `sound` and the lease. Moved from the Reachy agent.

## 0.82.0

- `behavior_table`: generates the bot behavior parity table from the shipped definitions (`behaviors/behaviors.json`) and per-bot declarations, and `generate()` returns the text. A bot's test compares its committed `docs/design/behavior-parity.md` with it. The data ships in the wheel as `maipai_bot_host/behaviors_data`. Run `python -m maipai_bot_host.behavior_table --out FILE`.

## 0.81.0

- Name head tools: American spelling, `license` in the recipe record and the `--license` flag (was `licence`).

## 0.80.0

- `tools/name_head_data.py` and `tools/name_head_run.py`: the rest of the name head recipe. Sentences with the name in many kinds of speech, sound-alike and television-like negatives, augmentation (gain, speed, synthetic room, noise), and a runner (`python -m maipai_bot_host.tools.name_head_run --name N ...`) that makes clips with a local Kokoro voice, trains, evaluates on held-out voices, sentences and files (false accepts per hour, false rejects), exports the head and writes `recipe.json` with every source's licence.

## 0.79.0

- `tools/train_name_head.py` and `docs/name-head.md`: a host-side trainer for a name-only wake head, parameterized by the name (so Reachy and StackChan share it). `Embedder` (the listener's mel and embedding pipeline), `windows`, `label_windows`, a small numpy `train`, `export_onnx` (extra `train`), the evaluation numbers `false_accepts_per_hour`, `detected` and `false_reject_rate`, and `recipe_record` (every source needs a licence). No model is shipped here.

## 0.78.0

- `wire_types.py` registers `handled` (bot to Home) and `trace` (Home to bot), which the duplex socket already carried.
- `speech/duplex_wire.py`: the two-way voice wire defined once (`WIRE_VERSION` 1): path, audio format, the bot-to-server and server-to-bot message tables, `parse_robot_message` (drops oversize, unreadable, unknown and incomplete frames) and the message builders. `duplex.DuplexClient` takes its path and audio constants from it; nothing changes for bots.
- `speech/duplex_server.py`: a local server that speaks the same wire as Home's `/api/voice/duplex`, for a bot whose brain is its own AI (no Home). Seams: a per-connection transcriber factory (`UtteranceTranscriber` over `transcribe(audio) -> text`, or any `push(block) -> events`), `reply(text, history, context)` as text chunks, `speak(text)` as PCM frames; optional `take_turns`, `robot_command`, `unheard_line`, sleep names. Turn-taking, barge-in, stop words and fillers, merge of a cut remark, `handled`, take-turns mode and sleep follow Home. Left to Home: people evidence, memory, companions, gates, overheard turns, tracing. Network-facing and guarded: loopback by default, a random secret per start (`server.cookie`; no-secret only with `insecure_no_cookie=True` on loopback), no browser `Origin` and no foreign `Host`, one 64 KiB frame, two sessions, idle and stale connections closed, plain sync seams run in worker threads, logs carry error types only. Optional: imported only when own-AI is on. The contract test runs the real `DuplexClient` against it.

## 0.77.1

- `behavior_guard`: an import inside a bot's hardware layer (`bodies/`, `hal/`) now counts as implementing the capability. 0.77.0 wrongly reported StackChan's six capabilities as declared but unimplemented.

## 0.77.0

- `behavior_guard` (run `python -m maipai_bot_host.behavior_guard <bot code dir> --debt docs/design/behavior-debt.txt [--seams F] [--capabilities F]` from a bot's `check.sh`) and `wire_types.py`. Fails a bot that sends or handles a Home message type commons does not define, has a behavior module with no commons import and no seam declaration, or implements a commons capability without declaring it (or the reverse). Known offenders live in the bot's debt file, which can only shrink.

## 0.76.0

- Five capabilities, each defined here with the seam a bot implements: `speaker_lease` (`speech/speaker_lease.py`: safety beats Home speech beats cues, a carry line cuts in; the bot supplies the audio sink), `wake_bearing` (`presence/wake_bearing.py`: where the wake word came from; seam `read_doa()`, `head_yaw()`, with the retry in `sample`), `humane_motion` (`expression/humane_move.py`: head leads, body follows, eased curves; seam `goto(head, body, ease)`; the head's one owner is `presence/head_owner.py`), `idle_gaze` (`presence/idle_gaze.py`; seam `look`) and `ambient_light` (`presence/ambient_light.py`: brightness from the camera exposure; seam `read_exposure()`). `seam_contracts.py` has a `check_*` for each, for a bot to run against its own implementation. Moved from the Reachy agent.

## 0.75.0

- Capability `wake_first` and `speech/wake_first.py`: the one gate in a bot's speech path (owner rule, 2026-12-24). `speak(say, asleep=, wake=, tucked=)` wakes a sleeping bot and confirms it before any alert or announce, answers `refused:wake_failed` when the wake fails and `refused:busy` when the speaker is taken, and never moves a carried or fallen bot. Moved from the Reachy agent; a bot supplies the three seams.

## 0.74.0

- `presence/soft_word.py`, the implementation of `wake_soft_word` (and the new spec wording: say its name in a sentence, Home judges whether it was meant for the robot). `SoftWord` (on or off, sensitivity low, medium or high from `robot.wake.soft_word_sensitivity`, a cooldown), the `NameSpotter.feed(block)` seam (on the bot, or on the host computer for a bot whose unit cannot run it), a `SoftWake` that carries the overheard clip and `woke: "soft_word"`, and `Engagement` (Home answering or asking keeps the robot awake; a `relax` cue or six quiet seconds is a drop and the bot goes back to sleep with no sound).
## 0.73.0

- Capability `speaker_evidence_feed` and `presence/source_feed.py`: the one definition of what a bot tells Home about a voice. `direction_message`, `evidence_message` and `source_sample` (the `source_evidence` v1 shape, with the own-voice and replay rules), the `send_clip` and `send_evidence` command names, `ClipCapture` (clip on request, capped at 8 s and 6 a conversation, never written to disk), and the `VoiceBearing` and `FaceBearing` seams a bot implements. Moved from the Reachy agent; the bot-specific geometry (microphone array angle, head yaw, camera field of view) stays the bot's own.

## 0.72.0

- Capability `overheard` and `presence/overheard_wire.py`: the one definition of what a bot overheard before its wake. `OverheardClip`, the `OverheardSource.take()` seam a bot implements, `messages()` and `send()` (the `overheard` message and its audio, padded or cut to the exact length Home counts), and `OverheardSettings` (`robot.overheard.*`, on until Home says off, window 1 to 10 s). Moved from the Reachy agent; the keeper's file hand-off stays the bot's own.

## 0.71.0

- `speech/duplex.DuplexClient` takes hooks for a body with its own leases and watchers: `base_source` (Home's voice address afresh on every connect), `on_unreachable` (refresh the lease), `off_hint` (the bot's own next step when Home has duplex off), `run(..., tasks=[...], on_first_block=...)` (extra watchers beside the session; the first to finish ends the run). `on_open` and every `DuplexHandler` method may now be async. Without the hooks nothing changes.

## 0.70.0

- `presence/first_sign.py`: `FirstSign`, the first sign of a hand on the body: a few readings in a row that the body's own move cannot make (a steady pull off one g, or a turn with the body still and no sound playing). Moved from the Reachy agent's handling watch; any IMU reading with `accelerometer` and `gyroscope` fits.

## 0.69.0

- `expression/curves.py`: the move curves from the Reachy agent. `min_jerk`, `glide` and `glide_speed` (ramp, cruise, ramp), `glide_seconds(degrees, peak, accel)` (the shortest glide under the bot's limits) and `carried` and `carried_speed` (set off at a given speed). For any bot with the `motion` capability.

## 0.68.0

- `speech/recorded_set.sync` takes two optional hooks so a bot that keeps its own clip ids and file names can use it: `entries(clips)` returns the lines to install as `{id, file, clip}` (or a string that becomes the result and installs nothing, such as an "incomplete" message), and `voice(clips)` adds a `voice` entry to the installed manifest. Unchanged files are reused for such a bot too. Without the hooks nothing changes.

## 0.67.0

- `link/watchdog.py`: `LinkWatchdog`, the staged network recovery. It pings the gateway and the brain computer, logs each check, runs the bot's reconnect command when the gateway stays gone for `fail_s`, then its fallback command, with a cooldown and a dry run. The commands are the bot's seam (`reconnect_argv`, `fallback_argv`). New capability `link_watchdog`.

## 0.66.0

- `speech/duplex.py`: the two-way voice client every bot shares. `DuplexClient` signs in, opens Home's `/api/voice/duplex` socket, says hello, streams the microphone and reports how much of a reply played; the body supplies a `DuplexHandler` (reply audio, flush, state, transcripts, commands, cues). `DuplexPlayer` tracks reply generations and the played position; `DuplexOff` means Home has duplex off (use the turn-by-turn path). New capability `duplex_voice`.

## 0.65.0

- `speech/self_voice.py`: `SelfVoiceGuard` tells the bot's own voice, or a replay of it, from a person. `played` takes each block sent to the speaker, `heard` each processed microphone block, and `heard` is True while the stretch matches. New capability `self_voice_guard`.

## 0.64.0

- `speech/offline_rules.py`: canned clips for the moments the brain is down. `ClipRules.observe` answers once per tick with (clip id, eyes look) pairs; `load_pack(directory)` maps the manifest's clip ids to wav paths; `variants` and `pick_line` choose among extra recordings.
- `presence/face_hold.py`: a face the robot has found keeps the head. `FaceHold` holds the last real face for `HOLD_LOST_S`, refuses turns over `HOLD_NEAR_DEG` while held, and clears on purpose.
- `speech/volume_setting.py`: the owner's speaker volume. `clamp_level` snaps to steps of 5 from 20 to 100 (None for non-numbers), `store(path, level, key="AGENT_VOLUME")` writes the key into the settings file keeping every other line.
- `presence/battery_lines.py`: what the robot says by itself when Home is away: a low battery. `Battery(warn_volts=..., urgent_volts=...)` holds the voltage before saying each level once, and plugging in clears it.

## 0.63.0

- `presence.stare_wake_runner`: look to wake for a body whose face detector gives eyes and a nose. `look_of` turns a face into the gate's look, `StareSettings` remembers `robot.wake.stare` (off unless Home says on), and `StareWakeRunner` wakes the body once per held look.

## 0.62.0

- `care_mood`: a conversation counts as care. `Rule.care_from_talk` (setting `robot.mood.care_from_talk`, on by default) and `state(last_care=)` puts `pet`, `talk` or `none` into the mood record. Needs spec 0.1.600.

## 0.61.4

The pulse thread has a plain name on the health page: `robot-pulse` is "the robot pulse to Home" in `part_labels.PARTS`.

## 0.61.3

The shared pulse sender waits after a send that failed: 30 seconds when the hub is away, ten minutes when the hub has no pulse route yet (an older Home answers 404 or 403). Before, it tried again every two seconds. A last gasp never waits.

## 0.61.2

The shared pulse is `maipai_bot_host.pulse` (it was `link/pulse.py` in 0.61.0 and 0.61.1, which no bot used yet), the name the design note gives it.

## 0.61.1

Speech heard before a look can start the turn. New `presence/overheard.py`: `OverheardRing(capacity_s=12.0)` keeps marks (`push(chunk_id, start_s, end_s, voiced, bearing_rad, media)`, `expire(now_s)`, `clear()`, `dropped()` for the audio a body can free), and `choose(look_started_s, face_bearing_rad, window_s=4.0, max_clip_s=10.0, bearing_tolerance_rad, quiet, speaker_matches_face)` returns `Overheard(chunk_ids, started_ms_ago, ended_ms_ago)` or `None`. Pure policy: the body keeps the audio. Additive.

## 0.61.0

Every bot tells its hub how it is with one small record. New `link/pulse.py` (spec `RobotPulse`, spec-v0.1.598): a bot fills seams for power, posture, activity, place, link, health and motion conditions, and the module sends a full record on connect and on a change, a keepalive of `seq` and `ts` every 30 seconds (60 while the battery is low), and a last gasp before the bot goes down. A seam that cannot tell leaves its field out. New capability `pulse`.

## 0.60.0

Two more presence pieces move in from the first bot that ran them. `presence/room_survey.py`: the room survey for Home's place memory (`glance_plan`, now with a `limit_deg` for a body with a narrow neck, `run_survey`, `Trigger` for "after a carry that settled" and "now and then while idle", and `post_frame` / `finish_survey` for Home's two survey routes). `presence/smile_reflex.py`: `SmileReflex` (a held smile, at most once a minute) and `SmileSettings` (`robot.perception.attributes` with the camera setting continual). A body supplies its own moves, camera and expression model; no expression model is pinned yet.

## 0.59.0

The lines Home records for a robot in its companion's voice move in from the first bot that fetched them. New `speech/recorded_set.py`: `sync(get, home_dir, wanted=None)` fetches Home's list (`/api/devices/me/assets/clip-bundle`) and each changed sound, checks every size and checksum, and swaps the folder in whole (`updated`, `same`, `none` or `failed: why`); `fetcher(base_url, cookie)` signs in as the robot; `RecordedSet(home_dir)` picks a line of a class (`unreachable`, `reconnect`, ...), never the same one twice running, and plays it through a bot's playback. The older zip bundle path in `link/assets.py` is unchanged.

## 0.58.0

Home's silent body cues reach every bot the same way. New `presence/body_cues.py`: the three cue words (`notice`, `offer`, `relax`), `parse(message)` for Home's `{"type": "cue"}` message with its optional `bearing_rad`, and `CueGate` (never two cues inside 3 s; `relax` only ends a held offer). `speech/turn_client.py` now hands a cue on the turn stream to the body as `TurnEvent.body_cue`; before, the line was dropped, so a bot that talks to Home over the turn stream never saw a cue. A screen-only word such as `thinking` is still dropped. Each body makes the move its own way.

## 0.57.1

The drift guard no longer counts a bot's own `cli.py` at the top of its package as a copy of the shared `cli.py` (the shared host modes, added in 0.54.0). Every bot has its own command line there, so both bots failed their gate on 0.54.0 and later.

## 0.57.0

The robot gateway accepts Home `session` cookies as well as bearer credentials, forwards only the session cookie pair, enforces same-host Origin when supplied, and uses Home's Host for upstream HTTP and WebSocket requests. Additive.

Two presence runners move in from the first bot that ran them, so every bot uses one copy. `presence/shared_look_runner.py`: `SharedLookRunner` feeds `SharedLook` from a body's face detector and asks the body for one glance (`cues.start`), `FaceReads` reads faces beside the motion loop on a picture cut to 480 wide, `FollowGazeSettings` remembers `robot.follow_gaze`, `robot.vision` and the quiet hours Home sent. `presence/hand_feed.py`: `HandFeed` sends one frame to Home's `/api/devices/me/hands` four times a second and feeds `HandGestureDetector`; `post_hands` is the call. New capability names `shared_look` and `hand_gestures`. Additive.

## 0.56.0

Two presence runners move in from the first bot that ran them, so every bot uses one copy. `presence/shared_look_runner.py`: `SharedLookRunner` feeds `SharedLook` from a body's face detector and asks the body for one glance (`cues.start`), `FaceReads` reads faces beside the motion loop on a picture cut to 480 wide, `FollowGazeSettings` remembers `robot.follow_gaze`, `robot.vision` and the quiet hours Home sent. `presence/hand_feed.py`: `HandFeed` sends one frame to Home's `/api/devices/me/hands` four times a second and feeds `HandGestureDetector`; `post_hands` is the call. New capability names `shared_look` and `hand_gestures`. Additive.

## 0.55.0

The gateway forwards syntactically valid bearer tokens to Home and stamps each upstream HTTP and WebSocket request with its bound device id. Optional deprecated `--device-token` retains exact-match validation when supplied. Home authorization failures count against per-source limits. Additive.

## 0.54.0

Adds `maipai-bot-host run --gateway` for leased role ports. The gateway loads the shared robot route vocabulary from spec, limits each listener to its roles and device, accepts only private, tailnet and loopback sources, and forwards authenticated HTTP and WebSocket traffic to Home on loopback.

## 0.53.0

`care_mood`: the care mood rule, the same on every bot. `Rule.from_settings` reads the three `robot.mood.*` settings Home pushes (default: sad after 7 days with no care, never below the plain face before that); `state` returns the `RobotState` mood record with its reason, which Home hands to the companion to explain. New capability `care_mood`. Additive; a body counts its own care and shows the face.

## 0.52.0

`motion_governor`: standing motion conditions. `MotionGovernor.set_condition(name, scale=None)` turns a named condition on until `clear_condition(name)`; `conditions()` lists what is on. Each one multiplies every actuator and `Coupled` speed limit by its scale, the lowest of several wins, and a scale of 0 makes `step()` hold every actuator where it is. The names are one shared list, `motion_governor.CONDITIONS`, with a default scale each: `low_battery` 0.5, `critical_battery` 0, `held` 0, `fallen` 0, `leaning` 0.4, `hot` 0.5, `quiet_hours` 0.6. A bot may pass its own scale; a name outside the list is refused. Additive.

## 0.51.0

`turn_clock.TurnClock`: what every bot does while it waits for Home's first words. A thinking motion at 2 s and 8 s (sooner when Home reports busy or overloaded), a quiet end at 25 s, and a record of each wait with no words. Additive; a body supplies the motion.

## 0.50.0

Look to wake (`stare`) is on by default.

## bot-host-v0.48.0: the look-to-wake gate (2026-12-21)

`presence.stare_wake.StareWake` turns one `Look` per frame (head yaw and pitch, face size, eyes open) into a single wake after a held look. Additive; a body supplies the camera.

## 0.49.0

- A greeting with no hub: with the hub unreachable, a face after ten minutes with none gets a look up and one "Hello." Off unless the host passes a stored greeting mode; never in quiet hours.
- The offline clip bundle is rendered and stamped, in the one clip voice.

## bot-host-v0.44.0: the face detector keeps the two mouth corners (HUM-96, 2026-12-20)

`Face` gains optional `right_mouth` and `left_mouth`, so a host using this detector can run `head_pose`. Additive.

## bot-host-v0.43.0: shared wake methods (2026-12-20)

Adds the shared wake method list, capability-gated settings, `seams.set_wake_store`, `<api prefix>/wake` and an opt-in settings module.

## bot-host-v0.42.0: the body's low-battery voltages (2026-12-20)

The power reading passes through optional `warn_volts` and `urgent_volts`, so Home can warn from the body's own curve. Additive.

## bot-host-v0.41.0: shared robot health record and estimated battery time (2026-12-20)

Adds `health_record`, health source and voltage curve seams, `/api/resources`, and a capability-gated Home health panel. Voltage-only battery readings can show rough marked estimates. Temperature thresholds are shared with Linux health checks.

## bot-host-v0.40.0: someone facing the robot gets a turn of the head and one small nod or tilt (HUM-96, 2026-12-20)

With `robot.gaze_interest` on, a face held toward the robot for 0.7 s (head direction from `head_pose`, not eye tracking) outranks every other gaze target. It earns one nod or tilt per look, at most one per 90 s, never while speaking, asleep, in quiet hours, held or fallen. The robot glances away and returns. Numbers are unmeasured.

## bot-host-v0.39.0: one power section for every bot (2026-12-20)

New capability `power`, `seams.set_power_source`, `power_panel` and `GET /api/power`: plugged in, on battery, low or unknown, and a percentage only when the bot measures one. The Home page draws the panel for a bot that declares `power`. `health_panel` now means health only. Additive.

## bot-host-v0.38.1: Look boxes read as [x, y, width, height]; the Stack's playing and engagement are used (HUM-95, 2026-12-20)

`LookFeed` had read boxes as corners; the Stack sends `[x, y, width, height]`, so bearings were off for wide objects. Fixed with a test. A screen object with `playing` and `engagement` (spec 0.1.577) is held by that reading. Additive.

## bot-host-v0.38.0: Look objects, sound and shared look feed the interest gaze (HUM-95d, 2026-12-20)

New `presence.look_feed.LookFeed` and `GazeInterest.note_look`, `note_sound`: the Stack's `LookResult.objects` (label, box) become pets, screens, lights, paintings, family photos and moving things at a world bearing; objects with no box are dropped. A sound bearing or a shared look counts only when something detected is within 20 degrees, and then points at that thing, never at the empty direction. Whether a screen is playing is not in the Look result: the caller passes it. Additive.

## bot-host-v0.37.0: interest-driven gaze (HUM-95, 2026-12-20)

New `presence.gaze_interest`: `GazeChooser` picks what a bot looks at from things the vision part detected and recently saw (people, pets, moving things, screens, lights, sounds, family photos and paintings), holds each for a human dwell, tires of it and comes back later. A bearing with nothing detected is never a target; with nothing worth a look it answers `rest` or, rarely, `scan`. Off unless the `robot.gaze_interest` setting is on. Additive.

`Attention` takes an optional `interest=GazeInterest(...)` (`presence.gaze_attend`): when its setting is on, faces become person candidates, hosts hand in other detected things with `note_object`, a held look is performed with `GazeController.look_at`/`hold`, and the loss ladder's look-around runs only when the chooser says `scan`. With the setting off or no `interest`, nothing changes.

`GazeInterest.apply_settings(values)` reads `robot.gaze_interest` from a `settings_changed` frame, so a host only passes the frame through.

## bot-host-v0.35.0: one attention scorer (2026-12-17)

New `presence.interest`: `InterestScorer` picks what a bot looks at from people, pets, screens and sounds, with the five modes of `spec/vocab/attention-modes.json`. Sameness fades, change raises interest, being spoken to wins at once. Additive; a bot that does not import it is unchanged.

## bot-host-v0.34.2: the keyword spotter loads again (2026-12-17)

The committed keyword files used tokens the pinned model does not have, so the spotter failed to load at all (seen on a Reachy Mini). The three files are now rendered from the model's own `bpe.model`. No API change.

## bot-host-v0.34.1: a half-open hub link is noticed (2026-12-16)

`CommandChannel` drops a socket that has said nothing for 45 s (three of the hub's 15 s heartbeats), so the offline ladder starts instead of the robot staying "connected" forever after a Wi-Fi stall. Additive.

## bot-host-v0.34.0: one motion governor for every bot (2026-12-16)

New `motion_governor` module (standard library only). A bot sets one maximum speed and acceleration that every actuator gets by itself (arms, legs, hands, mouth, head, body, antennas, wheels, and any unlisted one), overrides single actuators lower or higher in one list, and sends every command through `MotionGovernor.step`. A temporary exception is a named `Profile` with when it applies and the longest it may last; it ends by itself. `Coupled` limits what several actuators do together, such as a head turned by six motors. `take_peaks` reports the top speed commanded, for proof on hardware. Additive; a bot that does not import it is unchanged.

## bot-host-v0.32.3: the AI page can show the brain a bot really runs (2026-12-16)

A bot sets `BRAIN_NOW=async()=>({path, label})` in its settings script. The AI page then marks `path` (`setup`, `home`, `own` or `stock`) "In use now", or no path when it is empty, and shows `label` (for example "Now running: MaiPai Spark") above the list. Without it nothing changes. Additive; StackChan needs no change.

## bot-host-v0.33.3: Health shows only errors since the last restart (2026-12-16)

Log lines from before the robot's last restart are left out.

## bot-host-v0.33.2: log errors change the Health headline (2026-12-16)

With errors or warnings in the logs, Health no longer says everything is running.

## bot-host-v0.33.1: robot health on the shared panel (2026-12-16)

- Health shows robot checks (temperature, power, disk, memory, services) and recent errors and warnings from logs, when a bot registers a reader with `seams.set_robot_health`. New `linux_health` module for Linux robots. With nothing watched it no longer says everything is running.

## bot-host-v0.32.2: one left column in every dashboard language (2026-12-15)

In a dashboard language other than English the settings page drew its left column, search field and phone bar twice (the language pack redraws the chrome, then the first draw ran again). `shell()` now removes an earlier chrome first. A test checks it.

## bot-host-v0.32.1: the settings engine no longer declares `UNIT` (2026-12-15)

0.32.0 declared a top-level `UNIT` in the settings script, which stopped a bot page that has its own `UNIT` (StackChan) with "Identifier 'UNIT' has already been declared". The helper is now `pickedUnit()`. A test fails if the engine script declares `UNIT` again.

## bot-host-v0.32.0: a robot picker for bots with several robots (2026-12-15)

`shell_style.unit_picker_html(units)` is the block a bot with several robots passes to `seams.set_left_top`: a select above the search field on every page. One robot or none draws nothing, so a one-robot bot never shows it. The choice is kept in `sessionStorage['unit']` and announced as a `unitchange` event; a wrapped page reloads, the settings page draws again, and a bot's settings script reads the robot with `pickedUnit()`. The bot-template carries the drift guard line in `check.sh` and the rule line in `AGENTS.md`.

## bot-host-v0.31.0: the drift guard (2026-12-15)

`python -m maipai_bot_host.drift_guard <bot package dir> [--allow file]` fails when a bot module has the path of a shared module or the role of a shared dashboard or settings module (`dashboard*`, `settings_ui*`, `shell_style*`, `home_page*`, `brain_page*`, `settings_server*`) and is not on the bot's allow file with a written reason. `tests/test_drift_guard.py` also renders one page for two bot identities and compares the left column, nav and search markup. Rule: `docs/dev/shared-dashboard-code.md`.

## bot-host-v0.30.0: a bot block above the search field on every page (2026-12-15)

New seam `seams.left_top_html` (set with `seams.set_left_top(fn)`): a function returning markup, drawn at the top of the one left column above the search field by `dashboard_shell.apply` and by the settings page boot (the settings engine's `HOOKS.leftTop` default clones it). A bot with several robots puts its robot picker there; a bot with one robot returns an empty string and nothing is drawn.

## bot-host-v0.29.1: the language picker keeps its own look on wrapped pages (2026-12-15)

The wrapped-page button rule no longer restyles the picker as an accent button, and the left-column search says "Search" on every page.

## bot-host-v0.29.0: one left column on every page (2026-12-15)

The left column is the same markup on a wrapped page (`dashboard_shell.apply`) as on the settings page: brand, the search field with the Cmd-K hint under it, the items, then the language picker and the sponsor line at the foot (`shell_style.sidebar_html`). The picker shows on a wrapped page when the bot's settings table lists the `dashlang` module, as it does on the settings page; its styles moved to `shell_style.LANG_CSS`. On a phone the search sits above the content as before and the left column stays hidden. A wrapped page now carries one small script (`shell_style.CHROME_JS`: the Cmd-K shortcut and the picker).

## bot-host-v0.28.2: seven items fit the phone bar (2026-12-15)

A phone nav item is at least 46 px wide (was 56), so a bot with seven sidebar items fits a 375 px screen.

## bot-host-v0.28.1: bot pages stay in the settings sidebar (2026-12-15)

The settings page sidebar now keeps every nav item that is a bot page (`/health`, `/control`), not only settings sections that have a front page, so the sidebar is the same on every page.

## bot-host-v0.28.0: one address per navigation item (2026-12-15)

Every sidebar item is its own address: Home is `/`, a settings section is `/settings/<id>` (the settings page now routes by path, not `#`; an old `#id` address is rewritten once). The brand mark goes to `/`. A page that is a nav item lights itself; a page with no item (Health, Brain) lights the item it sits under and shows one back link to it (`dashboard_shell.crumb_html`). The settings page has the sidebar and the search box in its first HTML. A bot nav written as `/settings#<id>` is read as the real address, so no bot has to change. `/` on a bot with no Home page now redirects to `/settings/home`. Decision note: `docs/dev/dashboard-navigation.md`.

## bot-host-v0.27.0: the run loop uses the handling report (2026-12-15)

`ConversationLoop` now reads `presence.handling.HandlingMonitor` in place of the bare motion state machine, so every robot on the shared loop gets the same fall, posture and fast-movement handling. A fallen body stops tracking and attention, is held still, goes limp through `HeadActuator.disable()` and comes back with `enable()` once it is upright; it calls for help once per fall (clip `line.help`, which is not bundled yet, so the same text goes through the hub voice). Carried bodies keep the existing lift hold and look. A body upside down, on its side or moving fast also commands no motion. New optional constructor argument `head_rpy` (a callable returning roll, pitch, yaw in radians, or None) for a robot whose IMU sits in a moving head. `ConversationLoop._motion` is gone; read `_report.holding`. Thresholds are the unmeasured defaults of 0.26.0.

## bot-host-v0.26.0: fallen, upside down, moving fast and the motors (2026-12-14)

New `maipai_bot_host.presence.handling`: `HandlingMonitor().update(reading, now_s, head_rpy=None)` returns the motion state (resting, lifted, carried, put down, tipped, freefall), the posture (upright, either side, face down, on its back, upside down), whether it is moving fast, whether it fell, whether the motors should be on, and when to ask for help. It builds on `presence.motion_state`, unchanged. A robot whose sensor is in a moving head passes its head roll, pitch and yaw, so its own head moves do not read as a lift. Thresholds are design defaults, not yet measured on a robot. No new dependency.

## bot-host-v0.25.2: the Home card while it loads (2026-12-14)

Until `/api/home` first answers, the card says "Looking for your robot…" and shows no status dot or step count. It was blank before.

## bot-host-v0.25.1: the Home page check mark (2026-12-14)

A done step on the shared Home page drew a garbled character (a JavaScript octal escape). It now draws a check mark.

## bot-host-v0.25.0: a shared Home page (2026-12-14)

New `maipai_bot_host.home_page.page(picture_html)`: a robot card (the bot's picture, name, online state, status lines, shortcut buttons) over a "Get started" list that goes away when every step is done. The bot serves the data at `GET /api/home` as `{name, online, status, actions: [{label, href}], steps: [{label, href, done}], help?}`; only links inside the dashboard are drawn. It wraps with `dashboard_shell.apply` like any other page. StackChan's own Home page is unchanged. No new dependency.

## bot-host-v0.24.0: the expression engine, YuNet, selftest, dashboard server and body table move here (2026-12-10)

`expression.engine.ExpressionEngine`, `vision.yunet`, `selftest` (`__init__`, `__main__`), `dashboard` (`__init__`, `__main__`, `server`) and a new `bodies.registry` move from the two bot repos; they name no bot. Each difference between the bots is a seam. New `seams.set_expression_hooks(profile_id, ExpressionHooks)` with `expression.hooks.ExpressionHooks` (`motion` a `MotionKit` of the bot's worker factory, layer enum, target type, `entry_blend_seconds` and `build_steps`; optional `renderer_factory`, `renders_on_device`, `expression_device`, `render_turn_state`, `breathes_asleep`): the engine drives the bot's motion worker through the kit, draws on the expression device when the body's face is the expression, and `render_turn_state` and `sleep_breathe` follow the hooks; a body with no hooks gets one `NotSupported` that says what to register. New `seams.set_dashboard_hooks(DashboardHooks)` (`static_dir`, `settings_prefixes`, `nav_links`, `get_route`, `post_route`, `make_extras`, `make_settings`, `body_factory`) and `DashboardServer(client, profile, host, port, state_hz, settings, extras)`; the settings route prefix comes from `identity.api_prefix`, the POST size cap from `local_guard.limit_for` (the bot's `seams.settings_body_limit`), the launcher from `DashboardHooks.body_factory` and `identity.package`. New `seams.set_selftest_checks(source)` and `selftest.checks()` (empty by default); `selftest.__main__.main(prog=None)` names the command `python -m <identity.package>.selftest`. `vision.yunet` log lines start with the bot's display name from the identity (a log line, not behavior); its logger is `maipai_bot_host.vision.yunet`. New `bodies.registry` (`BodyEntry(id, words, hosted=False)`, `register_bodies(entries, *, default)`, `selected`): the table is the bot's. Not moved: the motion worker, the renderers and the settings backend (they name a body). `MOVED.txt` lists the exact hook values each bot registers. No new dependency.

## bot-host-v0.23.0: the shared settings backend (2026-12-10)

New `maipai_bot_host.settings_backend`: `SettingsBackendBase`, the routes both bots serve on the settings page, as a base class. `route_get` and `route_post` look the address up in two class-level tables, `routes_get` and `routes_post` (address -> method name, or a function taking the backend first); a bot's subclass extends or overrides them (`routes_get = {**SettingsBackendBase.routes_get, "/unit/": "_unit_get"}`). A key is an address under the identity's `api_prefix`; a leading `~` is the exact address (`~/health`, `~/settings`); a key ending in `/` matches everything below it (longest wins); an address no key matches returns `None`. Moved: the settings state (`state`, with `state_extras` for a bot's extra fields), the page glue (`render_page`), the phone link and QR, brand pictures, the Brain page and its buttons (test, apply, install, update, stop, remove) and the Home chip, health (page and document, with the service state), the wake word maker, the interpreter, web search, smarter understanding (with its download), recent chats, chat memory (with Forget everything), the language coach, the voice list and voice test, service keep-running, `token_access`, the JSON helpers and the language handling of a refusal. What a bot supplies comes in through `BackendDeps` (`load_config`, `load_config_at`, `config_path`, `voice_picker_factory`, `health`, `host_version`, `assets_dir`, `brain_setup`, `switch_prefix_refusal`); no field is a bot import. Where the bots differed the base takes the superset: a brain apply that asks for consent answers 200 (a question, not an error); the Reachy-only refusal of any address under a package switch sits behind `switch_prefix_refusal`. `StreamingRoute` lives here. Nothing heavy loads at import. No new dependency. `MOVED.txt` lists the mapping, the exact `BackendDeps` each bot fills, what each bot's `SettingsBackend` becomes, what stays in the bots and the tests.

## bot-host-v0.22.3: TIER_ITEMS is a plain dict again (2026-12-10)

`brain_setup.catalog.TIER_ITEMS` is the dict it was in 0.18.0, so `monkeypatch.setitem` works and undoes cleanly; `tier_item(id)` also honors an Item replaced on the module (`monkeypatch.setattr(catalog, "SPEECH_TO_TEXT_BASE", ...)`). 0.22.2's mapping left an override behind when a test undid its patches.

## bot-host-v0.22.2: TIER_ITEMS accepts assignment (2026-12-10)

`brain_setup.catalog.TIER_ITEMS` is a mutable mapping again: `monkeypatch.setitem` works as it did when it was a dict, and a module-level replacement of an Item (`monkeypatch.setattr`) still reaches `plan`.

## bot-host-v0.22.1: TIER_ITEMS is a real mapping (2026-12-10)

`brain_setup.catalog.TIER_ITEMS` (added as a lookup in 0.21.1) now supports `get`, `items`, `values` and `len` like the dict it replaced; the bots' install tests call `.get`.

## bot-host-v0.22.0: the settings page engine (2026-12-10)

New subpackage `maipai_bot_host.settings_ui`: StackChan's Mac/iOS-style settings page, made bot-neutral. `kit` holds the page frame, the style tokens and the script kit (`h`, `api`, `save`, `toast`, `T`, `uid`, `ask`); `wizard` holds the dialogs (`sheet`, `sheet.field`, `confirmBox`, `wizard`, `lockedRow`, `lockFor` with the table `DEPS`); `shell` holds the engine: the left navigation from `identity.nav`, the search field with the `SET` row registry, front pages built from the `FRONT` table, detail pages through `DETAIL['page/name']`, `ROUTES` old-route resolution (`resolveRoute` in the page, `shell.resolve_route` in Python, one text), hidden pages, wrapped server pages and the row kit (`rowEl`, `swRow`, `slRow`, `sgRow`, `vrow`, `grp`, `moreFold`); every bot-specific behavior is a hook in `HOOKS`, `CTX` or `XLOAD`. The page table is the frozen dataclass `settings_ui.table.SettingsTable` (`front`, `routes`, `hidden_pages`, `wrapped`, `page_modules`, `extra_css`, `extra_js`, `paths`, `get_started`), registered with the new `seams.set_settings_table(table_or_callable)`; `settings_ui.render_page(lang)` assembles the page and fills `__LANG__`, `__API__` (the identity's `api_prefix`), `__NAV__`, `__HIDDEN__`, `__FRONT__`, `__ROUTES__`, `__WRAPPED__`, `__GSTART__`, `__PATHS__`, `__BRAND__`, `__STOCK__` and the page tokens in one pass. A front page is skipped when the table lacks it; a table page the navigation lacks is hidden. Shared page modules a bot opts into with `settings_ui.shared(...)`: `system` (the shared locks `pkgHow`, `pkgLock`, `brainGo`), `dashlang`, `web_search`, `interpreter`, `language_coach`, `brainwiz`, `aipaths` (with the AI rows `brain`, `model`, `speech`; the stock brain's name and sentence come from `BotIdentity.stock_brain`) and the existing `qr`. `settings_ui.budget.check_budget(table, js, english=None)` returns the word-budget problems (rows per page, words, label and help length, rows must show a value, jargon) for the bots' `dashboard-words-check` scripts. `dashboard_shell` reads `SettingsTable.wrapped` before its own `ACTIVE` map. No new dependency; `MOVED.txt` lists the fields, what each bot keeps and what Reachy must port.

## bot-host-v0.21.1: tier items stay replaceable (2026-12-10)

`brain_setup.catalog.plan` reads the speech items through the module names again, so `monkeypatch.setattr(catalog, "SPEECH_TO_TEXT_BASE", ...)` takes effect (0.18.0 froze them in a dict at import and broke the bots' install tests).

## bot-host-v0.21.0: the saved route word is `stock` (2026-12-10)

Owner ruling: Stock everywhere, no lasting alias. `robot.toml` now keeps `brain_route = "stock" | "custom"`. `brain_route.read()` returns `stock` for `stock` and also for an old `hosted` or `cloud` (mapped, never written); the new `brain_route.migrate_saved_route(config_path) -> bool` rewrites an old `hosted` or `cloud` to `stock` through `modes.set_values` (nothing else in the file changes; a file already `stock` or `custom`, a missing file or an unreadable one: no change, no error) and `config.load_config` calls it before the bot's model reads the file, so the rewrite happens once on load and the bots delete their own cloud-to-hosted migration. `ROUTES` is `("stock", "custom")`; `VOICE_LINE` is keyed `stock`/`custom`. The firmware still speaks `hosted` (event `brain_route {route}`, tool `self.brain.set_route`): the new `brain_route.WIRE = {"stock": "hosted", "custom": "custom"}` and `FROM_WIRE` are the only place that word is written, used in `on_event` (incoming `hosted` saves `stock`) and where `set_route` is sent; a test greps the source for any other write. Renames, no aliases: `brain_route.leave_hosted` -> `leave_stock`, `BrainSetup.on_leave_hosted` -> `on_leave_stock`. `BrainSetup.apply` takes the mode `stock` only: the mode word `hosted` is gone (it returns the "Pick stock, home, own or local" error). `BrainSetup.current()`: `route` reads `stock`; `stock_proven` is new next to `hosted_proven`, which stays for current pages with the same value. `HOSTED_PROVEN` keeps its name (the bots set it) and means "the stock route is proven". `MOVED.txt` lists what each bot changes.

## bot-host-v0.20.0: the host services, run loop and small near-identical modules move here (2026-12-10)

`host_release`, `host_update`, `service_cmd`, `service_handover`, `health`, `logging_setup`, `qr`, `voice_picker`, `brain_page`, `run_loop`, `measure.stats`, `measure.budget` and `presence.thermal` move from the two bot repos; they name no bot and import no `maipai_body`. Differences come from the identity and seams. `BotIdentity` gains optional `repo`, `service_label` (default `com.maipai.<command>`), `service_unit` (`<command>.service`), `service_task` (`MaiPai <display name>`), `dist_name` (`maipai-<command>`) and `package` (`maipai_body`). `seams` gains `data_dir_fn`, `sensor_settle_s` (default 30.0), `service_env_extra`, `service_env_pass` and `health_pair_wording`, each with a setter. `health.build_health` takes an optional `away`; `logging_setup.configure_logging(hosted=None)` keeps StackChan's hosted flag and its "no robot is connected" filter accepts both texts; `run_loop` types the expression engine loosely and the face detector as `FaceDetectorLike`. Logger names for `run_loop` and `presence.thermal` are now `maipai_bot_host.*`. New dependency: `segno` (qr); `psutil` for one dev test. `MOVED.txt` lists the exact identity and seam values each bot declares and the tests each bot deletes; `tests/test_host_services_bots.py` holds each bot's exact messages.

## bot-host-v0.19.0: consent record for a stock brain that uses a cloud service (2026-12-10)

When `StockBrain.uses_cloud_service` is true, choosing Stock needs the person's consent to the notice, recorded in the bot's `robot.toml` under `[stock]`: `consent_at` (ISO 8601 UTC) and `notice_version`. New in `brain_kinds`: `NOTICE_VERSION` (1; raise it when the notice text changes and everyone is asked again), `needs_consent(config_path)`, `record_consent(config_path, now=None)` and `consent_state(config_path)` (`required`, `given`, `notice`, `notice_version`). `BrainSetup.apply("stock", ...)` (and its alias `"hosted"`) without consent returns `{"ok": False, "needs_consent": True, "notice", "notice_version"}` and changes nothing; with `confirm_notice: true` it records consent, then switches. The planned-route refusal (`HOSTED_PROVEN` false) still comes first, so nobody is asked about a route that cannot work. `BrainSetup.current()` adds `stock_consent`. With the flag false, or no stock brain, nothing is asked and no `[stock]` table is written; the three base kinds are unchanged. The shared package has no settings page, so each bot's page shows the notice and a Confirm step (README).

## bot-host-v0.18.0: the Mini AI tiers in one data file (2026-12-10)

The four Mini tiers (tiny, small, medium, large) move out of `brain_setup/catalog.py` into `brain_setup/tiers.json`, package data the wheel carries (listed in `pyproject.toml`). Per tier: `id`, `label`, `model_item`, `model_name`, `speech_items` (speech to text, text to speech), `stt_folder`, `sizes` (model, stt and tts bytes), `memory_mb`, `recommend_from_memory_mb` and, for Large, `first_token_limit_s`; the top level holds `speech_memory_mb`. The file names each download by an id in the new `catalog.TIER_ITEMS`; the URL, SHA-256 and size stay on the `Item`, and the loader refuses a size that differs. `catalog` reads the file at import (`load_tiers`, `parse_tiers`; a malformed file raises a `ValueError` naming `brain_setup/tiers.json` and the key). New `catalog.TIERS`, `TIERS_RAW`, `TIER_LABELS`; `updates.TIER_LABELS` now reads them. Every existing public name (`MODELS`, `MODEL_NAMES`, `MODEL_MEMORY_MB`, `STT_FOLDERS`, `VISIBLE_CHOICES`, `SPEECH_MEMORY_MB`, `plan`, `needs`, `recommended_choice`) keeps its value and behavior; the legacy choices stay in Python. Memory stays in megabytes. `tests/test_tiers_file.py` holds the contract.

## bot-host-v0.17.0: the identical core packages move here (2026-12-10)

`link`, `vision`, `robot`, `initiative`, `indicator`, `presence`, plus `expression` (gaze, idle, primitives, suppression, renderer registry, scripted source), `selftest` (core, client, `__main__`), `dashboard.telemetry`, `tailnet_address`, `tailnet_devices`, `service_threads` and `speaker_fusion` move from the two bot repos (72 modules and 38 test files); `MOVED.txt` lists each old and new name, the seams and what stayed. New seam `seams.set_packaged_robot_assets(path)` (a bot whose wheel carries `robot-assets.json` sets it before importing `link.assets`). `link.lifecycle.LinkLifecycle(label=None)` now defaults to the bot's display name from the identity (it was a fixed bot name). `vision.recognize` takes a `FaceDetectorLike` protocol instead of importing the detector, `vision.embed` loads `onnxruntime` only when a session is built, `link` exports load on first use, and `selftest.__main__.main` takes a `prog` name. Logger names are now `maipai_bot_host.<package>.<module>`. Left in the bots: `vision.detect` (SDK import), `presence.thermal` (needs `measure.budget`), the expression engine, motion worker and renderer (they name a body), `dashboard.server` and the bot-only modules. No new dependency.

## bot-host-v0.16.0: the brain kind `stock` (2026-12-10)

New optional `BotIdentity.stock_brain` (a frozen `StockBrain`: `label`, `description`, `uses_cloud_service`, `needs_account`; an empty label or description raises). With it, the new `maipai_bot_host.brain_kinds` lists `stock` after Home, Own and Local Mini (`kinds()`: id, label, description, notice, account_line, outside_address); with `None` the kind is absent and nothing changes for that bot. `uses_cloud_service` true gives the "Conversations leave the home" notice and counts `stock` as an outside-address path (`egress_kinds()`); false gives no notice and no egress. `needs_account` true adds the account line. `BrainSetup.current()` returns `kinds` and `stock_selected`, and `apply("stock", ...)` runs the existing hosted route unchanged (a bot with no stock brain gets a plain error). The three existing kinds and `brain_route` are untouched. A bot repo renders the card from `kinds()`; the shared package holds no settings page table.

## bot-host-v0.15.0: the package contract (2026-12-10)

`maipai_bot_host.packages` (`PackageSpec`, `PackageRegistry`, the module-level `registry`, `reset_for_tests()`) gives each bot one way to register and load its optional feature packages: a package is imported only when the bot's config switches it on (`load` returns `None` and imports nothing when off), and a failed import raises an error naming the package. `maipai_bot_host.packages_contract` (`check_package`, `assert_contract`) lets a bot check its packages from one test: name and module path, docstring, `__all__`, no thread or socket at import, no import of the bot's body package or a Home package, no bot name in code identifiers, and not imported by `import maipai_bot_host`. The packages stay in each bot repo; only the contract is shared.

## bot-host-v0.14.0: more capability names (2026-12-10)

`capabilities.KNOWN` adds `canned_clips`, `egress_guard`, `health_panel`, `persistent_journal` and `resource_guard`. A bot may declare any of them (or leave them out to opt out) before it implements them, and shared pages hide the feature with `when_supported`. The package contract is 0.15.0.

## bot-host-v0.13.0: capabilities (2026-12-10)

New `maipai_bot_host.capabilities` and optional `BotIdentity.capabilities` (a frozenset of names in `capabilities.KNOWN`: camera, child_gate, motion, own_brain, speaker_id, wake_word). `supports(name)` answers for the configured bot (none declared: false; an unknown name raises), `when_supported(name, html, otherwise="")` lets a shared page hide a feature a bot lacks, and `identity.configure` refuses a misspelled declaration. A bot adds a name when it gains the skill; a new name is added to `KNOWN` here first. Version 0.13.0 skips 0.11.0 and 0.12.0, which belong to the settings server and package contract work. With it, bot-template gains the "Commons first" rule and the duplication check.

## bot-host-v0.11.0: settings server, keys, local guard, QR helper (2026-12-10)

`maipai_bot_host.settings_server` (`SettingsServer`, `make_server`, the `SettingsBackendLike` protocol), `local_guard` (loopback and Host checks, `SettingsAuth`, `MAX_JSON_BODY`, `limit_for`), `settings_keys` and `settings_ui_p_qr` (`js()`, with `__API__` filled from `BotIdentity.api_prefix` on every call) move into the shared host. Three new seams: `settings_backend_factory` (the bot's page logic; or pass a backend to `SettingsServer` directly), `settings_body_limit(path) -> int | None` (a larger POST cap for a path; `None` keeps 1 MB) and `settings_prepare_body(path, body, client_ip)` (the bot adds server-made fields after any client `_source` is dropped). The token command in error text is `<command> settings-token` from the identity. A token login passes `SettingsServer.token_access` (argument, else the backend's `token_access`, else `True`) to the backend as `admin`. No bot name appears in these modules. Each bot keeps `settings_ui_nav.py` and its page modules.

## bot-host-v0.10.1: a bot can set its own dashboard nav (2026-12-09)

New optional `BotIdentity.nav`: a tuple of `(id, label, path, icon path)` items. Empty or `None` keeps the shared six. `shell_style.nav()` returns the current set and is read on every call by `sidebar_html`, `bottom_html` and `dashboard_shell` (`tabs()`, `nav_labels()`, and the `TABS` and `labels` attributes, now computed on access). A page key whose mapped item is not in the bot's nav falls back to the first item with the same id, else `home`; `dashboard_shell.resolve_active` never raises.

## bot-host-v0.10.0: the dashboard shell and style (2026-12-09)

Phase 4, slice 1. `maipai_bot_host.shell_style` (the six-item `NAV`, `CSS`, `WRAPPED_CSS`, `sidebar_html`, `search_html`, `bottom_html`, `SPONSOR_LINE`) and `maipai_bot_host.dashboard_shell` (`apply`, `TABS`, `ACTIVE`, `labels`, `CSS`) move into the shared host, so one layout fix reaches every bot. Two optional `BotIdentity` fields, read on every call: `brand_icon` (default `/assets/brand/maipai-icon-light.png`; an optional `{theme}` becomes `light` or `dark`) and `brand_title` (default `MaiPai`, the name beside the mark). One new light seam, `seams.set_footer(css, html_fn)`, gives each bot its own page footer (its legal notice); the default is none. Nothing imports a bot package. A host with no identity configured gets the defaults.

## bot-host-v0.9.1: light seams, one TurnEvent (2026-12-08)

`maipai_bot_host.seams`: the five answers a bot gives the shared speech code (asset pins, spec directory, command phrases, setting keys, repo root) live in one module that imports nothing heavy, so a bot fills them without loading numpy or requests; the old `configure_*` functions still work and write there. `speech.turn_client` re-exports `brain.events.TurnEvent` instead of defining a second one.

## bot-host-v0.9.0: the speech package (2026-12-08)

Slice 6: `maipai_bot_host.speech` (34 modules and the data files `kws_*.txt`, `offline_clips.json`, `clip_voice.json`), moved from the StackChan host, plus `maipai_bot_host.cue` (`Cue`, `Phase`, `map_cue_to_primitive`) and `maipai_bot_host.spec_pin`. Five seams a bot fills in once, from its package `__init__`: `model_assets.configure_pin_source` (where asset pins come from), `spec_pin.configure` (how the bot finds the spec directory; `MAIPAI_SPEC_DIR` always wins), `speech.kws.configure_command_phrases` (the fixed command phrases, read on first use), `speech.delivery_mode.configure_keys` (the bot's setting-key module, read on first use) and `speech.local_speech.configure_repo_root` (audio captures are refused inside it). The audio-debug default folder is `~/<command>-models/hostdata-lab/audio-debug`. New dependencies: `scipy`, `websockets`. Logger names are now `maipai_bot_host.speech.*`. No bot name appears in the package.

## bot-host-v0.8.1: the bot command token in the shared words (2026-12-08)

The lowercase `stackchan` in shared words (the hotspot name `stackchan-XXXX`, `stackchan flash`) is now `@@command@@`, so each bot shows its own command. Four English sentence keys changed with it (the Wi-Fi hotspot sentences and the two flash-hint lines); the shown words for a bot whose command is `stackchan` are unchanged. The ceiling test now counts the name in any case.

## bot-host-v0.8.0: no bot names in the shared words (2026-12-08)

The three sentence keys that named the first bot are now `Let's set up your @@bot@@`, `Switch on your @@bot@@ and wait a moment.` and `This USB device is not a @@bot@@.` (a caller passes the token key; the shown words are unchanged). Doc titles use the token. The words true only for the StackChan unit (`update.wrong_chip`, its picture caption, its cloud sentence) left commons for that repo's overlay (`i18n.register_overlay`). The ceiling test is 0 and may not rise.

## bot-host-v0.7.0: bot-name token and overlay API (2026-12-08)

Two additive steps so a second robot stops showing "StackChan" on its pages. (1) Words that are true for any robot now write `@@bot@@` (the bot's display name) and `@@command@@` (its command) instead of the first bot's name; `i18n.t`, `i18n.catalog` and the tier 1 readers fill them from `identity.current()` on every call (no identity: "your robot", "robot"; `identity.fill_tokens` does the work). The English sentence keys are unchanged. (2) `i18n.register_overlay(lang, words)`: a bot repo adds or overrides words for one language; overlay words win, an English overlay fills gaps for other languages, `ALL_LANGUAGES` is unchanged. Debt left: 101 occurrences of "StackChan" (was 147), all true only for the StackChan unit (flashing, the ESP32-S3 release check, its hotspot name, its looks, its cloud, its doc titles) or English sentence keys; the ceiling test holds 101. Removing the remaining StackChan-only keys is the next step: they move to the StackChan repo.

## bot-host-v0.6.0: shared configuration and voice brain (2026-12-08)

Moves the brain, brain setup and route framework into the shared host package. The body supplies identity, state reporting, assets and speech adapters. Adds shared configuration models and a reader that validates the bot's complete robot.toml composition without owning its unit keys.

## bot-host-v0.5.0: reply variants, reply tags, speaker evidence, model assets (2026-12-08)

Slice 4 step 2, the leaf modules the voice brain needs: `reply_variants`, `reply_tags`, `speaker_evidence`, `model_assets`, moved from the StackChan host. No bot names, no bot imports. Also `BotIdentity.product_name` and `persona_text`.

## bot-host-v0.4.0: bot identity and the host lifecycle basics (2026-12-08)

`maipai_bot_host.identity` (`BotIdentity`, `configure`, `current`): a bot names itself once (command, API prefix, settings port variable, its own watched-part rows) and shared code reads it instead of writing a bot name. Moved from the StackChan host (stackchan 532bf611; earlier history is in that repo): `supervisor`, `part_labels` (advice text takes the bot's command), `child_gate`, `chaos`.

## bot-host-v0.3.0: the language framework (2026-12-08)

`maipai_bot_host.i18n` (`t`, `catalog`, `normalize`, the merged catalogs), the word tables `i18n_*.py`, the tier 1 and fill word files (`i18n_tier1/`, `i18n_fill/`), `dashboard_languages` and `spelling_aliases`, moved from the StackChan host with their history. Self-contained: no import of any bot. The line-by-line history of these files before the move is on the branch `history/bot-host-i18n` (166 commits from the StackChan repo, path-renamed); the landing tool cannot replay it into `main`. Debt: 147 strings still name the first bot; a test holds that number as a ceiling that may only shrink, and the fix is a bot-name token filled in by each bot.

## bot-host-v0.2.0: the hal seam (2026-12-08)

`maipai_bot_host.hal` (seam, envelope, errors), moved from the StackChan host with its history. Imports are now `from maipai_bot_host.hal.seam import ...`. Adds numpy and pydantic as dependencies. Known gap: the seam's axes and `HeadPose`/`AntennaPositions` are shaped for head-and-antenna bodies; a body with legs or no head needs the seam generalized before its repo uses it.

## bot-host-v0.1.0: packaging (2026-12-08)

First tag. An installable Python package with a real build system, a version test and the no-bot-import test. No framework code yet.
