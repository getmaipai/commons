// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/discretion-topics.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**The shipped list of subjects a MaiPai robot and Home hold back (discretion design, section 4). Data the judge reads as descriptions, never matched as keywords. A hit makes an item a discretion item in code. default: discretion = held; judge = the judge decides and doubt holds; never_keep = on the fixed never-kept list, nothing stored.*/
export const DiscretionTopics = z
  .object({
    version: z.number().int().gte(1),
    date: z.string(),
    defaults: z
      .array(z.enum(["discretion", "judge", "never_keep"]))
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      ),
    topics: z
      .array(
        z
          .object({
            id: z.string().regex(new RegExp("^[a-z0-9]+(-[a-z0-9]+)*$")),
            name: z.string().min(1),
            description: z.string().min(1),
            examples: z.array(z.string()),
            near_misses: z.array(z.string()),
            default: z.enum(["discretion", "judge", "never_keep"]),
            applies_to: z
              .array(z.enum(["subject", "third_party", "minor"]))
              .min(1),
            sources: z
              .array(
                z.enum([
                  "told",
                  "witnessed",
                  "overheard",
                  "inferred",
                  "screen",
                ]),
              )
              .min(1),
            notes: z.string().optional(),
            origin: z.enum(["seed", "proposed", "admin"]),
          })
          .strict(),
      )
      .min(1),
  })
  .strict()
  .describe(
    "The shipped list of subjects a MaiPai robot and Home hold back (discretion design, section 4). Data the judge reads as descriptions, never matched as keywords. A hit makes an item a discretion item in code. default: discretion = held; judge = the judge decides and doubt holds; never_keep = on the fixed never-kept list, nothing stored.",
  );
export type DiscretionTopics = z.infer<typeof DiscretionTopics>;
