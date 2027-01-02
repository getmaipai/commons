// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/discretion-audience-state.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**Runtime state, never stored: who is in earshot at the moment of speaking, each with a class. Built by Home from the scene model; the robot only forwards the evidence. A face or voice unlocks nothing (I12). Unknown is the least trusted class. A screen in playback is not a listener.*/
export const AudienceState = z
  .object({
    at: z.string().datetime({ offset: true }),
    surface: z
      .enum(["chat", "voice", "robot", "notification", "digest", "people_page"])
      .optional(),
    /**Set only when the person authenticated on their own device or session. Recognition by face or voice never sets it.*/
    signed_in_person: z
      .union([
        z
          .string()
          .regex(new RegExp("^person-[a-z0-9]{6,}$"))
          .describe(
            "Set only when the person authenticated on their own device or session. Recognition by face or voice never sets it.",
          ),
        z
          .null()
          .describe(
            "Set only when the person authenticated on their own device or session. Recognition by face or voice never sets it.",
          ),
      ])
      .describe(
        "Set only when the person authenticated on their own device or session. Recognition by face or voice never sets it.",
      )
      .optional(),
    listeners: z.array(
      z
        .object({
          /**household_*: an enrolled household member at confirmed. guest: an observed person however familiar, or anyone at tentative. unknown: no identity, an unattributed voice in the last 120 s, anyone on a call or a screen in call_suspected.*/
          class: z
            .enum([
              "household_adult",
              "household_teen",
              "household_child",
              "guest",
              "unknown",
            ])
            .describe(
              "household_*: an enrolled household member at confirmed. guest: an observed person however familiar, or anyone at tentative. unknown: no identity, an unattributed voice in the last 120 s, anyone on a call or a screen in call_suspected.",
            ),
          person: z.union([z.string(), z.null()]).optional(),
        })
        .strict(),
    ),
  })
  .strict()
  .describe(
    "Runtime state, never stored: who is in earshot at the moment of speaking, each with a class. Built by Home from the scene model; the robot only forwards the evidence. A face or voice unlocks nothing (I12). Unknown is the least trusted class. A screen in playback is not a listener.",
  );
export type AudienceState = z.infer<typeof AudienceState>;
