// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/discretion-verdict.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**The local judge's whole answer: is this a discretion item or not. It cannot speak. Under 0.7 confidence, past its budget or unavailable, the item is a discretion item. Code above the judge (list hit, a person's mark, the never-kept list) can only add discretion; the judge never removes it.*/
export const DiscretionVerdict = z
  .object({
    discretion: z.boolean(),
    /**For an ordinary item.*/
    audience: z
      .union([z.literal("household"), z.literal("anyone"), z.literal(null)])
      .describe("For an ordinary item.")
      .optional(),
    confidence: z.number().gte(0).lte(1),
    topics: z.array(z.string()),
    /**One or two sentences, written to the owner's signed-in judge log only.*/
    reasoning: z
      .string()
      .max(600)
      .describe(
        "One or two sentences, written to the owner's signed-in judge log only.",
      ),
  })
  .strict()
  .describe(
    "The local judge's whole answer: is this a discretion item or not. It cannot speak. Under 0.7 confidence, past its budget or unavailable, the item is a discretion item. Code above the judge (list hit, a person's mark, the never-kept list) can only add discretion; the judge never removes it.",
  );
export type DiscretionVerdict = z.infer<typeof DiscretionVerdict>;
