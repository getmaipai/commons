## E notes: shared definitions needed

Commons defines none of the rows below yet. Each line gives the id, the proposed capability and the proposed seam. A bot that cannot run a row declares it not-possible with the reason; the shared definition still goes in commons first.

- `wake-bearing` (group D): commons defines it: no. Proposed capability `wake_bearing`, seam `WakeBearingSource`.
- `sound-glance` (group D): commons defines it: no. Proposed capability `sound_glance`, seam `SoundBearingSource`.
- `voice-search-sweep` (group D): commons defines it: no. Proposed capability `voice_search_sweep`, seam `SweepPolicy`.
- `wake-chime` (group D): commons defines it: no. Proposed capability `wake_chime`, seam `EarconPlayer`.
- `wake-first-speech` (group D): commons defines it: no. Proposed capability `wake_before_speech`, seam `WakePolicy`.
- `reconnect-keeps-wake-mic` (group D): commons defines it: no. Proposed capability `reconnect_mic_hold`, seam `MicHandOff`. The rule: a retry while Home is away connects and says hello first; the body gives the microphone to the session only after Home answered, so the wake word and local commands keep working through an outage.
- `outage-local-commands` (group D): commons defines it: no. Proposed capability `outage_local_commands`, seam `LocalCommandRunner`. The rule: a wake while Home is away is answered on the bot for a short fixed list (time, timer, volume, stop), and the outage is said once in plain words with what happens next.
- `boot-asleep` (group D): commons defines it: no. Proposed capability `boot_asleep`, seam `BootPolicy`.
- `sleep-on-home-request` (group D): commons defines it: no. Proposed capability `sleep_command`, seam `SleepHook`.
- `listening-pose` (group D): commons defines it: no. Proposed capability `listening_pose`, seam `PrimitiveRenderer`.
- `idle-tiredness` (group D): commons defines it: no. Proposed capability `idle_tiredness`, seam `IdlePolicy`.
- `idle-lookabout` (group D): commons defines it: no. Proposed capability `idle_lookabout`, seam `IdlePolicy`.
- `spoken-head-commands` (group D): commons defines it: no. Proposed capability `spoken_head_commands`, seam `CommandHandler`.
- `look-around-on-wake` (group D): commons defines it: no. Proposed capability `wake_look_around`, seam `WakeLookPolicy`.
- `ready-to-talk` (group D): commons defines it: no. Proposed capability `ready_cue`, seam `EarconPlayer`.
- `low-battery-slowdown` (group D): commons defines it: no. Proposed capability `power_slowdown`, seam `MotionGovernor`.
- `speaker-owner` (group D): commons defines it: no. Proposed capability `speaker_owner`, seam `SpeakerArbiter`.
- `turn-trace` (group D): commons defines it: no. Proposed capability `turn_trace`, seam `TraceSink`.
- `camera-to-home` (group D): commons defines it: no. Proposed capability `camera_to_home`, seam `FrameSource`.
- `brain-discovery` (group D): commons defines it: no. Proposed capability `brain_discovery`, seam `DiscoveryAdapter`.
- `tailnet-access` (group D): commons defines it: no. Proposed capability `tailnet_access`, seam `NetworkAdapter`.
- `brain-mode-select` (group D): commons defines it: no. Proposed capability `brain_mode`, seam `BrainModeStore`.
- `self-heal` (group D): commons defines it: no. Proposed capability `self_heal`, seam `HealHook`.
- `meeting-faces` (group E): commons defines it: no. Proposed capability `meeting_faces`, seam `FaceRenderer`.
- `idle-face-greeting` (group E): commons defines it: no. Proposed capability `idle_greeting`, seam `GreetPolicy`.
- `ambient-vision-note` (group E): commons defines it: no. Proposed capability `ambient_vision_note`, seam `FrameSource`.
- `what-are-you-looking-at` (group E): commons defines it: no. Proposed capability `gaze_explain`, seam `GazeExplainer`.
- `look-fast-things` (group E): commons defines it: no. Proposed capability `fast_look`, seam `LookModel`.
- `touch-reactions` (group E): commons defines it: no. Proposed capability `touch_reactions`, seam `TouchSource`.
- `face-touch-toggles` (group E): commons defines it: no. Proposed capability `face_touch`, seam `FaceRenderer`.
- `praise-reaction` (group E): commons defines it: no. Proposed capability `praise_reaction`, seam `ExpressionHooks`.
- `idle-faces` (group E): commons defines it: no. Proposed capability `idle_faces`, seam `FaceRenderer`.
- `dance` (group E): commons defines it: no. Proposed capability `dance`, seam `DanceMoves`.
- `music-dance` (group E): commons defines it: no. Proposed capability `music_dance`, seam `DanceMoves`.
- `music-identify` (group E): commons defines it: no. Proposed capability `music_identify`, seam `ClipSource`.
- `auto-dance-policy` (group E): commons defines it: no. Proposed capability `auto_dance`, seam `DancePolicy`.
- `timers` (group E): commons defines it: no. Proposed capability `timers`, seam `TimerStore`.
- `alarms` (group E): commons defines it: no. Proposed capability `alarms`, seam `AlarmStore`.
- `clock-faces` (group E): commons defines it: no. Proposed capability `clock_faces`, seam `FaceRenderer`.
- `games-engine` (group E): commons defines it: no. Proposed capability `games_engine`, seam `GameEngine`.
- `question-games` (group E): commons defines it: no. Proposed capability `games_questions`, seam `GameEngine`.
- `voice-games` (group E): commons defines it: no. Proposed capability `games_voice`, seam `GameEngine`.
- `shortcuts-page` (group E): commons defines it: no. Proposed capability `shortcuts_page`, seam `PageRenderer`.
- `swipe-pages-sheet` (group E): commons defines it: no. Proposed capability `swipe_pages`, seam `PageRenderer`.
- `lock-passcode` (group E): commons defines it: no. Proposed capability `lock_passcode`, seam `LockStore`.
- `lock-by-voice` (group E): commons defines it: no. Proposed capability `lock_voice`, seam `LockStore`.
- `passcode-pages` (group E): commons defines it: no. Proposed capability `passcode_pages`, seam `SettingsPage`.
- `privacy-mute` (group E): commons defines it: no. Proposed capability `privacy_mute`, seam `PrivacySwitch`.
- `face-styles-and-looks` (group E): commons defines it: no. Proposed capability `face_looks`, seam `FaceRenderer`.
- `character-packs` (group E): commons defines it: no. Proposed capability `character_packs`, seam `PackStore`.
- `face-fluid-motion` (group E): commons defines it: no. Proposed capability `face_fluid`, seam `FaceRenderer`.
- `mouth-sync` (group E): commons defines it: no. Proposed capability `mouth_sync`, seam `FaceRenderer`.
- `captions` (group E): commons defines it: no. Proposed capability `captions`, seam `CaptionRenderer`.
- `status-icons` (group E): commons defines it: no. Proposed capability `status_icons`, seam `IconRenderer`.
- `screen-effects` (group E): commons defines it: no. Proposed capability `screen_effects`, seam `OverlayRenderer`.
- `thinking-cue-fillers` (group E): commons defines it: no. Proposed capability `thinking_fillers`, seam `ExpressionHooks`.
- `listening-cues` (group E): commons defines it: no. Proposed capability `listening_cues`, seam `ExpressionHooks`.
- `sounds-and-earcons` (group E): commons defines it: no. Proposed capability `earcons`, seam `EarconPlayer`.
- `repeat-and-missed` (group E): commons defines it: no. Proposed capability `repeat_missed`, seam `ReplyLog`.
- `language-coach-packs` (group E): commons defines it: no. Proposed capability `language_coach`, seam `PackStore`.
- `dashboard-remote-control` (group E): commons defines it: no. Proposed capability `remote_control`, seam `ControlChannel`.
- `wake-word-maker` (group E): commons defines it: no. Proposed capability `wake_word_maker`, seam `WakeTrainer`.
- `multi-unit` (group E): commons defines it: no. Proposed capability `multi_unit`, seam `UnitRegistry`.
- `avatar-channel` (group E): commons defines it: no. Proposed capability `avatar_channel`, seam `FrameSource`.
- `diagnostics-bundle` (group E): commons defines it: no. Proposed capability `diagnostics_bundle`, seam `BundleWriter`.
- `self-test` (group E): commons defines it: no. Proposed capability `self_test`, seam `SelfTest`.
- `link-encryption` (group E): commons defines it: no. Proposed capability `link_encryption`, seam `LinkAdapter`.

## Where the declarations live

`bots.json` and `declarations/<bot>.json` are in commons for now because one table needs both bots' statuses at once. Commons should not name products: the per-bot declaration moves into each bot's repo and `behavior_table` takes its path (a bot lists its own statuses; the table is generated where both are available). Until then a bot changes its status here, in commons, and bumps the pin.
