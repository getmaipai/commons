// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/camera-alert-rule.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**One camera alert rule, made by an admin or by an adult for themselves (rules I15, I19). The alert engine evaluates a RecognitionResult against it and sends or holds. Off until an admin turns it on; recipients are adults an admin names; the wording is a fixed template id, never model text.*/
export const CameraAlertRule = z
  .object({
    id: z.string().regex(new RegExp("^alert-rule-[a-z0-9-]+$")),
    name: z.string().min(1).max(80),
    enabled: z.boolean(),
    /**Camera source ids. Empty means every camera an admin added.*/
    cameras: z
      .array(z.string().regex(new RegExp("^source-[a-z0-9-]+$")))
      .describe("Camera source ids. Empty means every camera an admin added."),
    match: z
      .object({
        kind: z.enum([
          "person",
          "known_person",
          "unknown_person",
          "vehicle",
          "known_plate",
          "unknown_plate",
          "package_left",
          "package_taken",
          "carrier",
          "animal",
        ]),
        /**For kind carrier: which brands. Empty means any carrier.*/
        carriers: z
          .array(
            z
              .string()
              .regex(new RegExp("^[a-z0-9_]{2,40}$"))
              .describe(
                "A carrier or brand id: amazon, ups, fedex, usps, dhl, or a brand an admin taught (lower case, underscores).",
              ),
          )
          .describe("For kind carrier: which brands. Empty means any carrier.")
          .optional(),
        /**For kind known_plate: plate memory labels. Empty means any known plate.*/
        plates: z
          .array(z.string().max(80))
          .describe(
            "For kind known_plate: plate memory labels. Empty means any known plate.",
          )
          .optional(),
      })
      .strict(),
    /**Source zone names. Empty means any zone.*/
    zones: z
      .array(z.string().max(60))
      .describe("Source zone names. Empty means any zone."),
    when: z
      .object({
        /**Local times the rule is live. Empty means all day every day. A window whose `to` is before `from` runs past midnight.*/
        windows: z
          .array(
            z
              .object({
                /**0 is Sunday.*/
                days: z
                  .array(z.number().int().gte(0).lte(6))
                  .min(1)
                  .refine(
                    (arr) => arr.every((item, i) => arr.indexOf(item) == i),
                    "All items must be unique!",
                  )
                  .describe("0 is Sunday."),
                from: z
                  .string()
                  .regex(new RegExp("^([01][0-9]|2[0-3]):[0-5][0-9]$")),
                to: z
                  .string()
                  .regex(new RegExp("^([01][0-9]|2[0-3]):[0-5][0-9]$")),
              })
              .strict(),
          )
          .describe(
            "Local times the rule is live. Empty means all day every day. A window whose `to` is before `from` runs past midnight.",
          )
          .optional(),
        home_mode: z.enum(["any", "away", "home"]).default("any"),
      })
      .strict(),
    min_confidence: z.number().gte(0).lte(1).default(0.7),
    cooldown: z
      .object({
        seconds: z.number().int().gte(0).lte(86400),
        scope: z.enum(["camera", "rule", "object", "area"]),
      })
      .strict(),
    /**Adult person ids an admin named. Never a child or teen; Home checks the band when it sends.*/
    recipients: z
      .array(z.string().min(1))
      .min(1)
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .describe(
        "Adult person ids an admin named. Never a child or teen; Home checks the band when it sends.",
      ),
    /**Outside channels (telegram, bark) carry only I19 lines: carrier, vehicle, plate label or package, never a face or a name.*/
    channels: z
      .array(z.enum(["in_app", "telegram", "bark", "robot"]))
      .min(1)
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .describe(
        "Outside channels (telegram, bark) carry only I19 lines: carrier, vehicle, plate label or package, never a face or a name.",
      ),
    /**The fixed template id. `narration` uses the result's template line.*/
    wording: z
      .string()
      .regex(new RegExp("^[a-z0-9_]{1,40}$"))
      .describe(
        "The fixed template id. `narration` uses the result's template line.",
      )
      .default("narration"),
    /**Area ids. A rule covers every camera in these areas as well as `cameras`.*/
    areas: z
      .array(z.string().max(60))
      .describe(
        "Area ids. A rule covers every camera in these areas as well as `cameras`.",
      )
      .optional(),
    /**entered: once when a moving object first enters. present: once while something is there.*/
    trigger: z
      .enum(["entered", "present"])
      .describe(
        "entered: once when a moving object first enters. present: once while something is there.",
      )
      .optional(),
    /**The adult who made this rule for themselves. Absent for a household rule an admin made.*/
    owner: z
      .string()
      .regex(new RegExp("^person-[a-z0-9-]+$"))
      .describe(
        "The adult who made this rule for themselves. Absent for a household rule an admin made.",
      )
      .optional(),
    /**How long the area must be empty before the rule can alert again.*/
    rearm_seconds: z
      .number()
      .int()
      .gte(60)
      .lte(3600)
      .describe(
        "How long the area must be empty before the rule can alert again.",
      )
      .default(600),
    /**Device ids of the bots that say this alert once.*/
    speak_on: z
      .array(z.string().max(80))
      .describe("Device ids of the bots that say this alert once.")
      .optional(),
  })
  .strict()
  .describe(
    "One camera alert rule, made by an admin or by an adult for themselves (rules I15, I19). The alert engine evaluates a RecognitionResult against it and sends or holds. Off until an admin turns it on; recipients are adults an admin names; the wording is a fixed template id, never model text.",
  );
export type CameraAlertRule = z.infer<typeof CameraAlertRule>;
