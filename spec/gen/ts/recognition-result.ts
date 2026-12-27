// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/recognition-result.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**What the recognition service found in one picture. Every field is filled by a check; `narration` is built from the fields by a fixed template, never written by a model, so it cannot name a person the face check did not name. Nothing here holds pixels or crops.*/
export const RecognitionResult = z
  .object({
    /**The PerceptionSource the picture came from.*/
    source_id: z
      .string()
      .regex(new RegExp("^source-[a-z0-9-]+$"))
      .describe("The PerceptionSource the picture came from."),
    /**When the result was made.*/
    at: z
      .string()
      .datetime({ offset: true })
      .describe("When the result was made."),
    objects: z.array(
      z
        .object({
          label: z.string().max(40),
          /**x1, y1, x2, y2 as fractions of the picture's width and height.*/
          box: z
            .array(z.number().gte(0).lte(1))
            .min(4)
            .max(4)
            .describe(
              "x1, y1, x2, y2 as fractions of the picture's width and height.",
            ),
          score: z.number().gte(0).lte(1),
          query: z.string().optional(),
          bearing_deg: z.number().optional(),
          elevation_deg: z.number().optional(),
          verified_by: z.enum(["detector", "vision"]).optional(),
        })
        .strict(),
    ),
    people: z.array(
      z
        .object({
          /**x1, y1, x2, y2 as fractions of the picture's width and height.*/
          box: z
            .array(z.number().gte(0).lte(1))
            .min(4)
            .max(4)
            .describe(
              "x1, y1, x2, y2 as fractions of the picture's width and height.",
            ),
          score: z.number().gte(0).lte(1),
          /**A carrier id when the person wears its uniform.*/
          uniform: z
            .union([
              z
                .string()
                .describe("A carrier id when the person wears its uniform."),
              z
                .null()
                .describe("A carrier id when the person wears its uniform."),
            ])
            .describe("A carrier id when the person wears its uniform.")
            .default(null),
          /**The household person or person met at home the face check matched. Null when unknown or when the asker may not hear a name.*/
          known: z
            .union([
              z
                .object({ person_id: z.string(), name: z.string() })
                .strict()
                .describe(
                  "The household person or person met at home the face check matched. Null when unknown or when the asker may not hear a name.",
                ),
              z
                .null()
                .describe(
                  "The household person or person met at home the face check matched. Null when unknown or when the asker may not hear a name.",
                ),
            ])
            .describe(
              "The household person or person met at home the face check matched. Null when unknown or when the asker may not hear a name.",
            )
            .default(null),
          /**True when an unnamed face print matched (rule I13).*/
          seen_before: z
            .boolean()
            .describe("True when an unnamed face print matched (rule I13).")
            .default(false),
          query: z.string().optional(),
          bearing_deg: z.number().optional(),
          elevation_deg: z.number().optional(),
          verified_by: z.enum(["detector", "vision"]).optional(),
        })
        .strict(),
    ),
    vehicles: z.array(
      z
        .object({
          type: z.enum([
            "car",
            "van",
            "truck",
            "motorcycle",
            "bicycle",
            "other",
          ]),
          /**x1, y1, x2, y2 as fractions of the picture's width and height.*/
          box: z
            .array(z.number().gte(0).lte(1))
            .min(4)
            .max(4)
            .describe(
              "x1, y1, x2, y2 as fractions of the picture's width and height.",
            )
            .optional(),
          score: z.number().gte(0).lte(1),
          carrier: z.union([z.string(), z.null()]).default(null),
          plate: z
            .any()
            .superRefine((x, ctx) => {
              const schemas = [
                z
                  .object({
                    /**The plate as read, upper case, no spaces.*/
                    text: z
                      .string()
                      .min(1)
                      .max(16)
                      .describe("The plate as read, upper case, no spaces."),
                    score: z.number().gte(0).lte(1),
                    /**The plate memory label (rule I20), or null when the plate is not remembered or the asker may not see it.*/
                    known: z
                      .union([
                        z
                          .string()
                          .describe(
                            "The plate memory label (rule I20), or null when the plate is not remembered or the asker may not see it.",
                          ),
                        z
                          .null()
                          .describe(
                            "The plate memory label (rule I20), or null when the plate is not remembered or the asker may not see it.",
                          ),
                      ])
                      .describe(
                        "The plate memory label (rule I20), or null when the plate is not remembered or the asker may not see it.",
                      )
                      .default(null),
                  })
                  .strict(),
                z.null(),
              ];
              const { errors, failed } = schemas.reduce<{
                errors: z.core.$ZodIssue[];
                failed: number;
              }>(
                ({ errors, failed }, schema) =>
                  ((result) =>
                    result.error
                      ? {
                          errors: [...errors, ...result.error.issues],
                          failed: failed + 1,
                        }
                      : { errors, failed })(schema.safeParse(x)),
                { errors: [], failed: 0 },
              );
              const passed = schemas.length - failed;
              if (passed !== 1) {
                ctx.addIssue(
                  errors.length
                    ? {
                        path: [],
                        code: "invalid_union",
                        errors: [errors],
                        message:
                          "Invalid input: Should pass single schema. Passed " +
                          passed,
                      }
                    : {
                        path: [],
                        code: "custom",
                        errors: [errors],
                        message:
                          "Invalid input: Should pass single schema. Passed " +
                          passed,
                      },
                );
              }
            })
            .default(null),
          query: z.string().optional(),
          bearing_deg: z.number().optional(),
          elevation_deg: z.number().optional(),
          verified_by: z.enum(["detector", "vision"]).optional(),
        })
        .strict(),
    ),
    packages: z.array(
      z
        .object({
          /**x1, y1, x2, y2 as fractions of the picture's width and height.*/
          box: z
            .array(z.number().gte(0).lte(1))
            .min(4)
            .max(4)
            .describe(
              "x1, y1, x2, y2 as fractions of the picture's width and height.",
            )
            .optional(),
          score: z.number().gte(0).lte(1),
          state: z.enum(["carried", "left", "taken", "seen"]),
          query: z.string().optional(),
          bearing_deg: z.number().optional(),
          elevation_deg: z.number().optional(),
          verified_by: z.enum(["detector", "vision"]).optional(),
        })
        .strict(),
    ),
    carriers: z.array(
      z
        .object({
          /**A carrier or brand id: amazon, ups, fedex, usps, dhl, or a brand an admin taught (lower case, underscores).*/
          brand: z
            .string()
            .regex(new RegExp("^[a-z0-9_]{2,40}$"))
            .describe(
              "A carrier or brand id: amazon, ups, fedex, usps, dhl, or a brand an admin taught (lower case, underscores).",
            ),
          on: z.enum(["uniform", "vehicle", "package"]),
          score: z.number().gte(0).lte(1),
          via: z.enum(["hint", "vision_question", "logo_memory"]),
          query: z.string().optional(),
          bearing_deg: z.number().optional(),
          elevation_deg: z.number().optional(),
          verified_by: z.enum(["detector", "vision"]).optional(),
        })
        .strict(),
    ),
    /**One line from the template, for example "An Amazon driver is at the front door with a package." Empty when nothing worth saying was found.*/
    narration: z
      .string()
      .max(200)
      .describe(
        'One line from the template, for example "An Amazon driver is at the front door with a package." Empty when nothing worth saying was found.',
      ),
    confidence: z.number().gte(0).lte(1),
    /**Each check that ran, in order: its tier, what it checked, the model and how long it took.*/
    tiers: z
      .array(
        z
          .object({
            tier: z.number().int().gte(0).lte(4),
            check: z.string().max(40),
            model: z.string().max(80),
            ms: z.number().int().gte(0),
          })
          .strict(),
      )
      .describe(
        "Each check that ran, in order: its tier, what it checked, the model and how long it took.",
      ),
    /**What a gate removed and why, in words ("names withheld for a child's band").*/
    withheld: z
      .array(z.string().max(120))
      .describe(
        'What a gate removed and why, in words ("names withheld for a child\'s band").',
      ),
  })
  .strict()
  .describe(
    "What the recognition service found in one picture. Every field is filled by a check; `narration` is built from the fields by a fixed template, never written by a model, so it cannot name a person the face check did not name. Nothing here holds pixels or crops.",
  );
export type RecognitionResult = z.infer<typeof RecognitionResult>;
