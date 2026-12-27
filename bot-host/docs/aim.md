# Aim and find pictures

Home sends an `aim` command only to a bot whose hello carries `geometry` and declares the `motion` capability. The command frame is `{"type":"command","name":"aim","command_id":"aim","aim_id":"…","yaw_deg":0,"pitch_deg":0,"max_deg_per_s":30,"hold_s":30}`. Yaw and pitch are absolute in the bot's own frame. Pitch is positive down. `yaw_deg` and `pitch_deg` may be omitted to leave that axis in place. The host clamps angles to declared limits, speed to 5 through its declared maximum, and hold time to 0 through 1800 seconds.

The answer is exactly one picture POST to `/api/devices/me/vision` with `purpose=find`, `aim_id` and the reached pose. If the bot cannot safely aim because it is held or lying, it sends `blocked=held` or `blocked=lying` with an empty body. Every other picture includes its pose too.

The hello `geometry` object declares `hfov_deg`, `vfov_deg`, `yaw_min_deg`, `yaw_max_deg`, `pitch_min_deg` and `pitch_max_deg`. These describe the field of view and absolute aim limits; pitch is positive down.
