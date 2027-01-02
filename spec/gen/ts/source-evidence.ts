// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/source-evidence.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**Transient bot-neutral evidence for one utterance. It contains measurements only, never audio, transcript, name, embedding or identity.*/
export const SourceEvidence = z
  .any()
  .superRefine((x, ctx) => {
    const schemas = [
      z
        .object({
          v: z.literal(1),
          t_ns: z.number().int().gte(0),
          speech: z.boolean(),
          voice_bearing_deg: z.union([z.number().gte(-180).lte(180), z.null()]),
          align_ms: z.number().gte(0).lte(60000),
          faces: z
            .array(
              z
                .object({
                  bearing_deg: z.number().gte(-180).lte(180),
                  age_ms: z.number().gte(0).lte(600000),
                })
                .strict(),
            )
            .max(16),
          head_yaw_deg: z.union([z.number().gte(-180).lte(180), z.null()]),
          looked: z.boolean(),
          self_voice: z.boolean().optional(),
          replay_suspect: z.boolean().optional(),
        })
        .strict(),
      z
        .object({
          v: z.literal(2),
          t_ns: z.number().int().gte(0),
          speech: z.boolean(),
          voice_bearing_deg: z.union([z.number().gte(-180).lte(180), z.null()]),
          align_ms: z.number().gte(0).lte(60000),
          faces: z
            .array(
              z
                .object({
                  bearing_deg: z.number().gte(-180).lte(180),
                  age_ms: z.number().gte(0).lte(600000),
                  lip_activity: z
                    .union([z.number().gte(0).lte(1), z.null()])
                    .optional(),
                  width_px: z
                    .union([z.number().int().gte(1).lte(10000), z.null()])
                    .optional(),
                })
                .strict(),
            )
            .max(16),
          head_yaw_deg: z
            .union([z.number().gte(-180).lte(180), z.null()])
            .optional(),
          looked: z.boolean(),
          self_voice: z.boolean().optional(),
          replay_suspect: z.boolean().optional(),
          bearing_spread_deg: z
            .union([z.number().gte(0).lte(180), z.null()])
            .optional(),
          beams: z
            .union([
              z
                .array(
                  z
                    .object({
                      bearing_deg: z.number().gte(-180).lte(180),
                      speech_energy: z.number().gte(0),
                      kind: z.enum(["focused", "free", "selected"]),
                    })
                    .strict(),
                )
                .max(4),
              z.null(),
            ])
            .optional(),
          mic_levels_dbfs: z
            .union([z.array(z.number().gte(-120).lte(0)).max(8), z.null()])
            .optional(),
          level_delta_db: z
            .union([z.number().gte(-120).lte(120), z.null()])
            .optional(),
          direct_reverb_ratio_db: z
            .union([z.number().gte(-120).lte(120), z.null()])
            .optional(),
          mic_coherence: z
            .union([z.number().gte(0).lte(1), z.null()])
            .optional(),
          room: z
            .union([
              z
                .object({
                  talk_share: z.union([z.number().gte(0).lte(1), z.null()]),
                  talk_through_wake: z.union([
                    z.number().int().gte(0).lte(1),
                    z.null(),
                  ]),
                  directions_deg: z.union([
                    z.array(z.number().gte(-180).lte(180)).max(4),
                    z.null(),
                  ]),
                  background_dbfs: z.union([
                    z.number().gte(-120).lte(0),
                    z.null(),
                  ]),
                })
                .strict(),
              z.null(),
            ])
            .optional(),
        })
        .strict(),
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
                "Invalid input: Should pass single schema. Passed " + passed,
            }
          : {
              path: [],
              code: "custom",
              errors: [errors],
              message:
                "Invalid input: Should pass single schema. Passed " + passed,
            },
      );
    }
  })
  .describe(
    "Transient bot-neutral evidence for one utterance. It contains measurements only, never audio, transcript, name, embedding or identity.",
  );
export type SourceEvidence = z.infer<typeof SourceEvidence>;
