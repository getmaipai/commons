// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/discretion-log-entry.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**One line of a person's own signed-in discretion log, readable by that person only. kind: held = a held item and the judge's reasoning; withheld = a moment the gate declined to say it; alert_sent = an urgent alert went to others (kind and who only); leak = something that should have been held may have been heard.*/
export const DiscretionLogEntry = z
  .object({
    id: z.string().min(1),
    kind: z.enum(["held", "withheld", "alert_sent", "leak"]),
    owner: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    at: z.string().datetime({ offset: true }),
    memory_id: z.union([z.string(), z.null()]).optional(),
    surface: z.union([z.string(), z.null()]).optional(),
    listener_classes: z.array(z.string()).optional(),
    reasoning: z.union([z.string(), z.null()]).optional(),
    fades_at: z
      .union([z.string().datetime({ offset: true }), z.null()])
      .optional(),
    alert_kind: z
      .union([z.literal("self_harm"), z.literal("injury"), z.literal(null)])
      .optional(),
  })
  .strict()
  .describe(
    "One line of a person's own signed-in discretion log, readable by that person only. kind: held = a held item and the judge's reasoning; withheld = a moment the gate declined to say it; alert_sent = an urgent alert went to others (kind and who only); leak = something that should have been held may have been heard.",
  );
export type DiscretionLogEntry = z.infer<typeof DiscretionLogEntry>;
