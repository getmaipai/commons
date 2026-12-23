// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/robot-pulse.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**The one small status record every bot sends its hub: in full on connect and whenever a field changes, as a keepalive (seq and ts only) otherwise. Small enums and integers only. A field the body cannot measure is left out, never guessed. It names no person and carries nothing the robot senses about the home.*/
export const RobotPulse = z
  .object({
    /**Counts up by one with every pulse since the bot's program started, so the hub can tell a missed pulse from a quiet robot.*/
    seq: z
      .number()
      .int()
      .gte(0)
      .describe(
        "Counts up by one with every pulse since the bot's program started, so the hub can tell a missed pulse from a quiet robot.",
      ),
    /**The bot's clock when it built the pulse.*/
    ts: z
      .string()
      .datetime({ offset: true })
      .describe("The bot's clock when it built the pulse."),
    /**Seconds since the bot's program started.*/
    uptime_s: z
      .number()
      .int()
      .gte(0)
      .describe("Seconds since the bot's program started.")
      .optional(),
    /**What the body measured about its own power.*/
    power: z
      .object({
        source: z.enum(["plugged", "battery"]),
        /**Battery percent, for a body that measures one.*/
        level: z
          .number()
          .int()
          .gte(0)
          .lte(100)
          .describe("Battery percent, for a body that measures one.")
          .optional(),
        /**Battery voltage in tenths of a volt, for a body that measures volts and no percent.*/
        decivolts: z
          .number()
          .int()
          .gte(0)
          .lte(1000)
          .describe(
            "Battery voltage in tenths of a volt, for a body that measures volts and no percent.",
          )
          .optional(),
        /**The body's own verdict against its own low-battery limits.*/
        flag: z
          .enum(["ok", "low", "critical"])
          .describe(
            "The body's own verdict against its own low-battery limits.",
          )
          .optional(),
      })
      .strict()
      .describe("What the body measured about its own power.")
      .optional(),
    /**How the body sits, from its own motion sensor.*/
    posture: z
      .enum(["upright", "tilted", "on_side", "held", "falling"])
      .describe("How the body sits, from its own motion sensor.")
      .optional(),
    /**What the bot is doing. A hub keeps talking and moving in memory only and stores asleep or awake.*/
    activity: z
      .enum(["asleep", "awake", "talking", "moving"])
      .describe(
        "What the bot is doing. A hub keeps talking and moving in memory only and stores asleep or awake.",
      )
      .optional(),
    /**The id of the room the bot believes it is in, from its place memory, or dock. Never coordinates, never a label. A hub keeps it in memory only and stores whether the bot is on its dock.*/
    place: z
      .string()
      .regex(new RegExp("^(dock|[a-z0-9][a-z0-9_-]{0,63})$"))
      .describe(
        "The id of the room the bot believes it is in, from its place memory, or dock. Never coordinates, never a label. A hub keeps it in memory only and stores whether the bot is on its dock.",
      )
      .optional(),
    /**The bot's network link.*/
    link: z
      .object({
        signal: z.enum(["strong", "medium", "weak"]).optional(),
        path: z.enum(["home", "away", "other"]).optional(),
      })
      .strict()
      .describe("The bot's network link.")
      .optional(),
    /**The verdict of the bot's own health checks.*/
    health: z
      .object({
        state: z.enum(["ok", "warn", "fail"]),
        failing: z
          .array(
            z
              .string()
              .regex(new RegExp("^[a-z0-9][a-z0-9_]*$"))
              .max(40)
              .describe(
                "The name of a check that is not ok, for example motors or power.",
              ),
          )
          .max(8)
          .refine(
            (arr) => arr.every((item, i) => arr.indexOf(item) == i),
            "All items must be unique!",
          )
          .optional(),
      })
      .strict()
      .describe("The verdict of the bot's own health checks.")
      .optional(),
    /**The motion conditions that are on right now, by their shared names.*/
    conditions: z
      .array(
        z
          .string()
          .regex(new RegExp("^[a-z0-9][a-z0-9_]*$"))
          .max(40)
          .describe(
            "A motion condition name, for example low_battery or held.",
          ),
      )
      .max(16)
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .describe(
        "The motion conditions that are on right now, by their shared names.",
      )
      .optional(),
    /**The bot program's version. Only on the first pulse after connect.*/
    version: z
      .string()
      .min(1)
      .max(64)
      .describe(
        "The bot program's version. Only on the first pulse after connect.",
      )
      .optional(),
    /**Why the bot last started, for example power_on, crash or update. Only on the first pulse after connect.*/
    boot_reason: z
      .string()
      .regex(new RegExp("^[a-z0-9][a-z0-9_]*$"))
      .max(32)
      .describe(
        "Why the bot last started, for example power_on, crash or update. Only on the first pulse after connect.",
      )
      .optional(),
    /**Set on the last pulse before the bot goes down on purpose or runs out of power, so the hub can say why it went quiet.*/
    last_gasp: z
      .enum(["critical_battery", "shutting_down", "updating"])
      .describe(
        "Set on the last pulse before the bot goes down on purpose or runs out of power, so the hub can say why it went quiet.",
      )
      .optional(),
  })
  .strict()
  .describe(
    "The one small status record every bot sends its hub: in full on connect and whenever a field changes, as a keepalive (seq and ts only) otherwise. Small enums and integers only. A field the body cannot measure is left out, never guessed. It names no person and carries nothing the robot senses about the home.",
  );
export type RobotPulse = z.infer<typeof RobotPulse>;
