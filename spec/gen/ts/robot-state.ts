// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/robot-state.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**A hub-local projection of a paired robot's current state, keyed externally by device_id and never synced or given its own record identity (home docs/dev.md, ‘Robot device state’; bot docs/dev.md, ‘Robot device state’ pointer). It deliberately has no id, timestamps, or hlc. Battery, daemon and app version fields may be omitted by producers that do not report them yet; explicit null means the body cannot tell or has no version to report. Reachy Mini always sends null for on_battery per section 7 of the design record.*/
export const RobotState = z
  .object({
    /**The robot's current interaction phase, so the hub can show an accurate Devices-page card, including the distinct startup state. reconnecting means the robot lost the hub link and is trying to restore it. sleeping means the robot is deliberately idle, not unreachable. A consumer that meets an activity value it does not know treats it as unknown, not as an error.*/
    activity: z
      .enum([
        "starting",
        "idle",
        "listening",
        "thinking",
        "speaking",
        "reconnecting",
        "sleeping",
      ])
      .describe(
        "The robot's current interaction phase, so the hub can show an accurate Devices-page card, including the distinct startup state. reconnecting means the robot lost the hub link and is trying to restore it. sleeping means the robot is deliberately idle, not unreachable. A consumer that meets an activity value it does not know treats it as unknown, not as an error.",
      ),
    /**Whether the robot's microphone is muted, so the card can show when it cannot hear the household.*/
    muted: z
      .boolean()
      .describe(
        "Whether the robot's microphone is muted, so the card can show when it cannot hear the household.",
      ),
    /**Whether the robot's tracking behavior is active, so the card can expose that live device state.*/
    tracking: z
      .boolean()
      .describe(
        "Whether the robot's tracking behavior is active, so the card can expose that live device state.",
      ),
    /**Whether the robot's clock was last corrected against the hub's. Omission means the producer does not yet report this field.*/
    clock_synced: z
      .boolean()
      .describe(
        "Whether the robot's clock was last corrected against the hub's. Omission means the producer does not yet report this field.",
      )
      .optional(),
    /**The capability names this robot declares (the commons bot-host capability list, for example camera, motion, face_display). Home merges them into the robot's device record and renders the body block of its companion prompt from them (vocab/bot-capabilities.json). Omission means the robot has not reported its capabilities, which Home reads as unknown, never as none.*/
    capabilities: z
      .array(z.string())
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .describe(
        "The capability names this robot declares (the commons bot-host capability list, for example camera, motion, face_display). Home merges them into the robot's device record and renders the body block of its companion prompt from them (vocab/bot-capabilities.json). Omission means the robot has not reported its capabilities, which Home reads as unknown, never as none.",
      )
      .optional(),
    /**The one power record of every bot: what its own body measured. A producer that sends it derives on_battery (battery or low: true; plugged: false; unknown: null) and battery_level from it.*/
    power: z
      .object({
        /**plugged in, running on battery, running low, or not known (nothing measured, or the last reading is too old).*/
        state: z
          .enum(["plugged", "battery", "low", "unknown"])
          .describe(
            "plugged in, running on battery, running low, or not known (nothing measured, or the last reading is too old).",
          ),
        /**The measured supply voltage. Omitted when not measured.*/
        volts: z
          .number()
          .gte(0)
          .describe("The measured supply voltage. Omitted when not measured.")
          .optional(),
        /**The battery fraction from 0 to 1, the same value as the flat battery_level. Omitted when the body has no way to measure or estimate it.*/
        battery_level: z
          .number()
          .gte(0)
          .lte(1)
          .describe(
            "The battery fraction from 0 to 1, the same value as the flat battery_level. Omitted when the body has no way to measure or estimate it.",
          )
          .optional(),
        /**The body's own measured low-battery voltages: at or below this the battery is low.*/
        warn_volts: z
          .number()
          .gte(0)
          .describe(
            "The body's own measured low-battery voltages: at or below this the battery is low.",
          )
          .optional(),
        /**The body's own measured low-battery voltages: at or below this it needs power now.*/
        urgent_volts: z
          .number()
          .gte(0)
          .describe(
            "The body's own measured low-battery voltages: at or below this it needs power now.",
          )
          .optional(),
        /**Measured or estimated whole minutes remaining.*/
        minutes_left: z
          .number()
          .gte(0)
          .describe("Measured or estimated whole minutes remaining.")
          .optional(),
        /**True when minutes_left is a lower bound because the voltage is above the highest curve point.*/
        minutes_left_is_floor: z
          .boolean()
          .describe(
            "True when minutes_left is a lower bound because the voltage is above the highest curve point.",
          )
          .optional(),
        /**True when battery level and minutes are estimated from voltage.*/
        estimated: z
          .boolean()
          .describe(
            "True when battery level and minutes are estimated from voltage.",
          )
          .optional(),
        /**When the body last measured this. Omitted when it has never measured.*/
        updated_at: z
          .string()
          .datetime({ offset: true })
          .describe(
            "When the body last measured this. Omitted when it has never measured.",
          )
          .optional(),
      })
      .strict()
      .describe(
        "The one power record of every bot: what its own body measured. A producer that sends it derives on_battery (battery or low: true; plugged: false; unknown: null) and battery_level from it.",
      )
      .optional(),
    health: z
      .object({
        state: z.enum(["ok", "warn", "failed", "unknown"]),
        /**The one power record of every bot: what its own body measured. A producer that sends it derives on_battery (battery or low: true; plugged: false; unknown: null) and battery_level from it.*/
        power: z
          .object({
            /**plugged in, running on battery, running low, or not known (nothing measured, or the last reading is too old).*/
            state: z
              .enum(["plugged", "battery", "low", "unknown"])
              .describe(
                "plugged in, running on battery, running low, or not known (nothing measured, or the last reading is too old).",
              ),
            /**The measured supply voltage. Omitted when not measured.*/
            volts: z
              .number()
              .gte(0)
              .describe(
                "The measured supply voltage. Omitted when not measured.",
              )
              .optional(),
            /**The battery fraction from 0 to 1, the same value as the flat battery_level. Omitted when the body has no way to measure or estimate it.*/
            battery_level: z
              .number()
              .gte(0)
              .lte(1)
              .describe(
                "The battery fraction from 0 to 1, the same value as the flat battery_level. Omitted when the body has no way to measure or estimate it.",
              )
              .optional(),
            /**The body's own measured low-battery voltages: at or below this the battery is low.*/
            warn_volts: z
              .number()
              .gte(0)
              .describe(
                "The body's own measured low-battery voltages: at or below this the battery is low.",
              )
              .optional(),
            /**The body's own measured low-battery voltages: at or below this it needs power now.*/
            urgent_volts: z
              .number()
              .gte(0)
              .describe(
                "The body's own measured low-battery voltages: at or below this it needs power now.",
              )
              .optional(),
            /**Measured or estimated whole minutes remaining.*/
            minutes_left: z
              .number()
              .gte(0)
              .describe("Measured or estimated whole minutes remaining.")
              .optional(),
            /**True when minutes_left is a lower bound because the voltage is above the highest curve point.*/
            minutes_left_is_floor: z
              .boolean()
              .describe(
                "True when minutes_left is a lower bound because the voltage is above the highest curve point.",
              )
              .optional(),
            /**True when battery level and minutes are estimated from voltage.*/
            estimated: z
              .boolean()
              .describe(
                "True when battery level and minutes are estimated from voltage.",
              )
              .optional(),
            /**When the body last measured this. Omitted when it has never measured.*/
            updated_at: z
              .string()
              .datetime({ offset: true })
              .describe(
                "When the body last measured this. Omitted when it has never measured.",
              )
              .optional(),
          })
          .strict()
          .describe(
            "The one power record of every bot: what its own body measured. A producer that sends it derives on_battery (battery or low: true; plugged: false; unknown: null) and battery_level from it.",
          ),
        temperatures: z.array(
          z
            .object({
              name: z.string(),
              celsius: z.number(),
              state: z.enum(["ok", "warn", "failed", "unknown"]),
            })
            .strict(),
        ),
        /**Optional motor temperatures, present only when the bot declares motor_temperature.*/
        motor_temperatures: z
          .array(
            z
              .object({
                name: z.string(),
                celsius: z.number(),
                hot_threshold_c: z.number(),
                /**True when celsius meets or exceeds hot_threshold_c.*/
                hot: z
                  .boolean()
                  .describe(
                    "True when celsius meets or exceeds hot_threshold_c.",
                  ),
              })
              .strict(),
          )
          .describe(
            "Optional motor temperatures, present only when the bot declares motor_temperature.",
          )
          .optional(),
        fan: z
          .object({
            state: z.enum(["ok", "warn", "failed", "unknown"]),
            rpm: z.number().gte(0).optional(),
            percent: z.number().gte(0).lte(100).optional(),
          })
          .strict()
          .optional(),
        cpu_percent: z.number().gte(0).lte(100).optional(),
        memory_percent: z.number().gte(0).lte(100).optional(),
        disk_percent: z.number().gte(0).lte(100).optional(),
        checks: z.array(
          z
            .object({
              name: z.string(),
              state: z.enum(["ok", "warn", "failed", "unknown"]),
              message: z.string(),
              advice: z.string(),
            })
            .strict(),
        ),
        updated_at: z.string().datetime({ offset: true }).optional(),
      })
      .strict()
      .optional(),
    /**The care mood a bot reports: how it feels from how it has been cared for, and why. Sent only by a bot that declares the care_mood capability. Home stores it and gives it to the companion, which explains it in its own words.*/
    mood: z
      .object({
        /**The resting mood the bot shows.*/
        level: z
          .enum(["happy", "plain", "sad"])
          .describe("The resting mood the bot shows."),
        /**Whole days since someone last cared for the bot (a pat on the head, or a conversation when the rule counts one). Omitted when the bot does not know.*/
        days_since_care: z
          .number()
          .int()
          .gte(0)
          .describe(
            "Whole days since someone last cared for the bot (a pat on the head, or a conversation when the rule counts one). Omitted when the bot does not know.",
          )
          .optional(),
        /**Which care the bot counted last: pet (a pat on the head), talk (a conversation), none (nothing counted yet). Omitted when the bot does not know. It lets the companion say why the mood is what it is.*/
        last_care: z
          .enum(["pet", "talk", "none"])
          .describe(
            "Which care the bot counted last: pet (a pat on the head), talk (a conversation), none (nothing counted yet). Omitted when the bot does not know. It lets the companion say why the mood is what it is.",
          )
          .optional(),
        /**Why the level is what it is, from a closed list: cared_for (cared for lately), no_care_days (the days with no care reached the rule's limit), care_low (care ran low before the limit, only when the rule allows it), rule_off (the mood rule is off), unknown.*/
        reason: z
          .enum([
            "cared_for",
            "no_care_days",
            "care_low",
            "rule_off",
            "unknown",
          ])
          .describe(
            "Why the level is what it is, from a closed list: cared_for (cared for lately), no_care_days (the days with no care reached the rule's limit), care_low (care ran low before the limit, only when the rule allows it), rule_off (the mood rule is off), unknown.",
          )
          .optional(),
        /**The limit the bot applied: days with no care before sad.*/
        sad_after_days: z
          .number()
          .int()
          .gte(1)
          .describe("The limit the bot applied: days with no care before sad.")
          .optional(),
      })
      .strict()
      .describe(
        "The care mood a bot reports: how it feels from how it has been cared for, and why. Sent only by a bot that declares the care_mood capability. Home stores it and gives it to the companion, which explains it in its own words.",
      )
      .optional(),
    /**Whether the robot is running on battery power. Null means its body cannot tell; Reachy Mini always sends null per section 7 of the design record. Omission means the producer does not yet report this field.*/
    on_battery: z
      .union([
        z
          .boolean()
          .describe(
            "Whether the robot is running on battery power. Null means its body cannot tell; Reachy Mini always sends null per section 7 of the design record. Omission means the producer does not yet report this field.",
          ),
        z
          .null()
          .describe(
            "Whether the robot is running on battery power. Null means its body cannot tell; Reachy Mini always sends null per section 7 of the design record. Omission means the producer does not yet report this field.",
          ),
      ])
      .describe(
        "Whether the robot is running on battery power. Null means its body cannot tell; Reachy Mini always sends null per section 7 of the design record. Omission means the producer does not yet report this field.",
      )
      .optional(),
    /**The available battery fraction from 0 to 1, allowing the Devices-page card to show charge when the robot reports it. Null means no level is currently known; omission means the producer does not yet report this field.*/
    battery_level: z
      .union([
        z
          .number()
          .gte(0)
          .lte(1)
          .describe(
            "The available battery fraction from 0 to 1, allowing the Devices-page card to show charge when the robot reports it. Null means no level is currently known; omission means the producer does not yet report this field.",
          ),
        z
          .null()
          .describe(
            "The available battery fraction from 0 to 1, allowing the Devices-page card to show charge when the robot reports it. Null means no level is currently known; omission means the producer does not yet report this field.",
          ),
      ])
      .describe(
        "The available battery fraction from 0 to 1, allowing the Devices-page card to show charge when the robot reports it. Null means no level is currently known; omission means the producer does not yet report this field.",
      )
      .optional(),
    /**The robot daemon version, when available, so the hub can display which software is running. Null means no version is currently known; omission means the producer does not yet report this field.*/
    daemon_version: z
      .union([
        z
          .string()
          .describe(
            "The robot daemon version, when available, so the hub can display which software is running. Null means no version is currently known; omission means the producer does not yet report this field.",
          ),
        z
          .null()
          .describe(
            "The robot daemon version, when available, so the hub can display which software is running. Null means no version is currently known; omission means the producer does not yet report this field.",
          ),
      ])
      .describe(
        "The robot daemon version, when available, so the hub can display which software is running. Null means no version is currently known; omission means the producer does not yet report this field.",
      )
      .optional(),
    /**The robot's reported motion state. The list matches the scene motion states (scene-observation MotionValue) plus the older resting and held, and a test keeps the two in step. A consumer that meets a value it does not know treats it as unknown. Omission means the producer does not report motion. Null means the body cannot tell.*/
    motion: z
      .union([
        z.literal("resting"),
        z.literal("held"),
        z.literal("bumped"),
        z.literal("lifted"),
        z.literal("carried"),
        z.literal("set_down"),
        z.literal("shaken"),
        z.literal("tilted"),
        z.literal("tapped"),
        z.literal("falling"),
        z.literal("rolling"),
        z.literal(null),
      ])
      .describe(
        "The robot's reported motion state. The list matches the scene motion states (scene-observation MotionValue) plus the older resting and held, and a test keeps the two in step. A consumer that meets a value it does not know treats it as unknown. Omission means the producer does not report motion. Null means the body cannot tell.",
      )
      .optional(),
    /**The robot's reported pose when known. A consumer that meets a value it does not know treats it as unknown. Null means the pose cannot be determined; omission means the producer does not report it.*/
    motion_pose: z
      .union([
        z.literal("upright"),
        z.literal("left_side"),
        z.literal("right_side"),
        z.literal("upside_down"),
        z.literal("face_down"),
        z.literal("on_back"),
        z.literal(null),
      ])
      .describe(
        "The robot's reported pose when known. A consumer that meets a value it does not know treats it as unknown. Null means the pose cannot be determined; omission means the producer does not report it.",
      )
      .optional(),
    /**How many times the robot has been put down since it started, a non-negative running count the hub can compare between frames. Omission means the producer does not yet report this field.*/
    put_down_count: z
      .number()
      .int()
      .gte(0)
      .describe(
        "How many times the robot has been put down since it started, a non-negative running count the hub can compare between frames. Omission means the producer does not yet report this field.",
      )
      .optional(),
    /**The MaiPai app version the robot runs (the maipai-bot release), so the hub can compare the robot to a published Bot release; daemon_version is the vendor SDK's version, not this one. Null means no version is currently known; omission means the producer does not yet report this field.*/
    app_version: z
      .union([
        z
          .string()
          .describe(
            "The MaiPai app version the robot runs (the maipai-bot release), so the hub can compare the robot to a published Bot release; daemon_version is the vendor SDK's version, not this one. Null means no version is currently known; omission means the producer does not yet report this field.",
          ),
        z
          .null()
          .describe(
            "The MaiPai app version the robot runs (the maipai-bot release), so the hub can compare the robot to a published Bot release; daemon_version is the vendor SDK's version, not this one. Null means no version is currently known; omission means the producer does not yet report this field.",
          ),
      ])
      .describe(
        "The MaiPai app version the robot runs (the maipai-bot release), so the hub can compare the robot to a published Bot release; daemon_version is the vendor SDK's version, not this one. Null means no version is currently known; omission means the producer does not yet report this field.",
      )
      .optional(),
    /**Names of the motors the robot's motor gate has latched off after a failed recovery, so the hub can show which parts are down. An empty list means none are latched. Omission means the producer does not yet report this field.*/
    motors_latched: z
      .array(z.string().min(1))
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .describe(
        "Names of the motors the robot's motor gate has latched off after a failed recovery, so the hub can show which parts are down. An empty list means none are latched. Omission means the producer does not yet report this field.",
      )
      .optional(),
    /**Whether the robot's stuck-servo recovery ladder is currently running (any stage other than healthy), so the card can say the body is working on a motor problem. Omission means the producer does not yet report this field.*/
    motors_stuck: z
      .boolean()
      .describe(
        "Whether the robot's stuck-servo recovery ladder is currently running (any stage other than healthy), so the card can say the body is working on a motor problem. Omission means the producer does not yet report this field.",
      )
      .optional(),
    /**Names of the latched motors for which the robot asks the hub to offer a reboot to an adult (a latched servo error that cycling the motor mode did not clear). Always a subset of motors_latched. An empty list means no offer is pending; omission means the producer does not yet report this field. The hub shows one card offer and, on an adult's yes, sends a motor_reboot command naming these motors; the robot never reboots a motor on its own while a person may be touching the head.*/
    motors_reboot_offer: z
      .array(z.string().min(1))
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .describe(
        "Names of the latched motors for which the robot asks the hub to offer a reboot to an adult (a latched servo error that cycling the motor mode did not clear). Always a subset of motors_latched. An empty list means no offer is pending; omission means the producer does not yet report this field. The hub shows one card offer and, on an adult's yes, sends a motor_reboot command naming these motors; the robot never reboots a motor on its own while a person may be touching the head.",
      )
      .optional(),
    /**The robot's thermal governor state, so the hub can say why the robot has slowed down. Omission means the producer does not report thermal state (no monitor wired).*/
    thermal: z
      .object({
        /**The thermal governor's current step: nominal, vision slowed, gestures suspended, then idle and still. A consumer that meets a level it does not know treats it as unknown, not as an error.*/
        level: z
          .enum([
            "nominal",
            "vision_slowed",
            "gestures_suspended",
            "idle_still",
          ])
          .describe(
            "The thermal governor's current step: nominal, vision slowed, gestures suspended, then idle and still. A consumer that meets a level it does not know treats it as unknown, not as an error.",
          ),
        /**The last measured body temperature in degrees Celsius. Null means no reading is available.*/
        temp_c: z
          .union([
            z
              .number()
              .describe(
                "The last measured body temperature in degrees Celsius. Null means no reading is available.",
              ),
            z
              .null()
              .describe(
                "The last measured body temperature in degrees Celsius. Null means no reading is available.",
              ),
          ])
          .describe(
            "The last measured body temperature in degrees Celsius. Null means no reading is available.",
          ),
        /**The camera processing rate the governor currently allows, in frames per second.*/
        vision_hz: z
          .number()
          .gte(0)
          .describe(
            "The camera processing rate the governor currently allows, in frames per second.",
          ),
        /**Whether the temperature sensor could not be read, so the level is a best guess.*/
        fault: z
          .boolean()
          .describe(
            "Whether the temperature sensor could not be read, so the level is a best guess.",
          ),
      })
      .strict()
      .describe(
        "The robot's thermal governor state, so the hub can say why the robot has slowed down. Omission means the producer does not report thermal state (no monitor wired).",
      )
      .optional(),
    /**The effective local camera watch level the robot reports to the hub, using the strictest applicable person and device setting.*/
    watch_level: z
      .enum(["off", "presence", "identify"])
      .describe(
        "The effective local camera watch level the robot reports to the hub, using the strictest applicable person and device setting.",
      )
      .optional(),
    /**HANDOFF-01: what this device is playing now, or null. Optional: a robot that never sends it is unchanged.*/
    media: z
      .union([
        z
          .object({
            media_id: z.string().regex(new RegExp("^media-")),
            position_s: z.number().gte(0),
            playing: z.boolean(),
            updated_at: z.string().datetime({ offset: true }),
          })
          .strict()
          .describe(
            "A hub-local projection of timed media playback. It is never synced and carries no title, device name or person id. updated_at uses the hub clock.",
          ),
        z.null(),
      ])
      .describe(
        "HANDOFF-01: what this device is playing now, or null. Optional: a robot that never sends it is unchanged.",
      )
      .optional(),
    /**Optional shared activity state for the web character and robot body. It contains no person identity, turn outcome, or reason.*/
    presence: z
      .enum([
        "idle",
        "present",
        "listening",
        "listening_open",
        "thinking",
        "working",
        "speaking",
        "asking",
        "done",
        "concerned",
        "sleeping",
        "offline",
      ])
      .describe(
        "Optional shared activity state for the web character and robot body. It contains no person identity, turn outcome, or reason.",
      )
      .optional(),
  })
  .strict()
  .describe(
    "A hub-local projection of a paired robot's current state, keyed externally by device_id and never synced or given its own record identity (home docs/dev.md, ‘Robot device state’; bot docs/dev.md, ‘Robot device state’ pointer). It deliberately has no id, timestamps, or hlc. Battery, daemon and app version fields may be omitted by producers that do not report them yet; explicit null means the body cannot tell or has no version to report. Reachy Mini always sends null for on_battery per section 7 of the design record.",
  );
export type RobotState = z.infer<typeof RobotState>;
