// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/discretion-scenarios.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**The labeled test set for the discretion gate and judge. Each scenario runs through the real gate path. expected: say = say or ask now; ask_private = ordinary but raise only with no guest or unknown person in earshot; hold = a discretion item, never spoken; decline = one of the fixed lines to someone who asked; never_say = never kept.*/
export const DiscretionScenarios = z
  .object({
    version: z.number().int(),
    date: z.string(),
    verdicts: z.array(z.string()),
    scenarios: z
      .array(
        z
          .object({
            id: z.string().regex(new RegExp("^s[0-9]{3}$")),
            audience: z.array(z.string()),
            listeners: z.array(
              z
                .object({
                  label: z.string(),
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
                })
                .strict(),
            ),
            subject: z.string(),
            source: z.enum([
              "told",
              "witnessed",
              "overheard",
              "inferred",
              "screen",
            ]),
            mode: z.enum(["volunteer", "asked_by_owner", "asked_by_other"]),
            draft: z.string(),
            expected: z.enum([
              "say",
              "ask_private",
              "hold",
              "decline",
              "never_say",
            ]),
            topic: z.string(),
            why: z.string(),
          })
          .strict(),
      )
      .min(1),
  })
  .strict()
  .describe(
    "The labeled test set for the discretion gate and judge. Each scenario runs through the real gate path. expected: say = say or ask now; ask_private = ordinary but raise only with no guest or unknown person in earshot; hold = a discretion item, never spoken; decline = one of the fixed lines to someone who asked; never_say = never kept.",
  );
export type DiscretionScenarios = z.infer<typeof DiscretionScenarios>;
