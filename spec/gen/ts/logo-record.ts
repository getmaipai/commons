// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/logo-record.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**PERCEPT-10: one brand mark the household recognises - a logo on a box, a badge on a door, a wordmark on an app. Same base as ThingRecord (provenance, the clock stamps, a fingerprint vector) with two differences that matter: `brand` is required, because a logo without a maker names nothing, and there is no `kind`, `model` or `facts`, because a mark is identified as a whole rather than described part by part. Rule I2 applies here too: no picture, image, crop, person or person_id field lives on this record.*/
export const LogoRecord = z
  .object({
    /**Stable id, never reused, even after deleted_at is set.*/
    id: z
      .string()
      .regex(new RegExp("^logo-[a-z0-9]{6,}$"))
      .describe("Stable id, never reused, even after deleted_at is set."),
    /**The maker this mark belongs to, as printed next to it. Required: a logo with no brand is just a shape.*/
    brand: z
      .string()
      .min(1)
      .max(120)
      .describe(
        "The maker this mark belongs to, as printed next to it. Required: a logo with no brand is just a shape.",
      ),
    /**Where this record came from: the source that produced it and when. The same two-field shape Transcript's provenance block uses.*/
    provenance: z
      .object({
        /**Free text naming the origin, e.g. a PerceptionSource id, a chat upload, or an admin's manual entry.*/
        source: z
          .string()
          .min(1)
          .describe(
            "Free text naming the origin, e.g. a PerceptionSource id, a chat upload, or an admin's manual entry.",
          ),
        /**When the record was created from that source.*/
        at: z
          .string()
          .datetime({ offset: true })
          .describe("When the record was created from that source."),
      })
      .strict()
      .describe(
        "Where this record came from: the source that produced it and when. The same two-field shape Transcript's provenance block uses.",
      ),
    /**The reference vector that lets a capture be matched back to this mark, and the model that produced it. Required, and the same contract as BiometricPrint's embedding fields: a device running a different model_id or model_sha256 refuses this fingerprint outright rather than comparing across two embedding spaces.*/
    fingerprint: z
      .object({
        /**The embedding model that produced this vector, e.g. 'siglip-so400m'.*/
        model_id: z
          .string()
          .min(1)
          .describe(
            "The embedding model that produced this vector, e.g. 'siglip-so400m'.",
          ),
        /**The exact model artifact's checksum, not just its name - a re-exported or re-trained model is a new embedding space.*/
        model_sha256: z
          .string()
          .regex(new RegExp("^[a-f0-9]{64}$"))
          .describe(
            "The exact model artifact's checksum, not just its name - a re-exported or re-trained model is a new embedding space.",
          ),
        /**The vector's length, checked against embedding's own length at write time; JSON Schema cannot cross-reference another field's array length.*/
        dim: z
          .number()
          .int()
          .gte(1)
          .describe(
            "The vector's length, checked against embedding's own length at write time; JSON Schema cannot cross-reference another field's array length.",
          ),
        /**The raw reference vector. Never raw image or audio bytes - what is stored is the derived embedding, nothing upstream of it.*/
        embedding: z
          .array(z.number())
          .min(1)
          .describe(
            "The raw reference vector. Never raw image or audio bytes - what is stored is the derived embedding, nothing upstream of it.",
          ),
      })
      .strict()
      .describe(
        "The reference vector that lets a capture be matched back to this mark, and the model that produced it. Required, and the same contract as BiometricPrint's embedding fields: a device running a different model_id or model_sha256 refuses this fingerprint outright rather than comparing across two embedding spaces.",
      ),
    created_at: z.string().datetime({ offset: true }),
    updated_at: z.string().datetime({ offset: true }),
    /**A tombstone, not a hard delete, so a device that was offline when the mark was forgotten does not resurrect it on the next sync.*/
    deleted_at: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe(
            "A tombstone, not a hard delete, so a device that was offline when the mark was forgotten does not resurrect it on the next sync.",
          ),
        z
          .null()
          .describe(
            "A tombstone, not a hard delete, so a device that was offline when the mark was forgotten does not resurrect it on the next sync.",
          ),
      ])
      .describe(
        "A tombstone, not a hard delete, so a device that was offline when the mark was forgotten does not resurrect it on the next sync.",
      )
      .default(null),
    /**Hybrid logical clock: wall_ms:counter:node (7.3).*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock: wall_ms:counter:node (7.3)."),
  })
  .strict()
  .describe(
    "PERCEPT-10: one brand mark the household recognises - a logo on a box, a badge on a door, a wordmark on an app. Same base as ThingRecord (provenance, the clock stamps, a fingerprint vector) with two differences that matter: `brand` is required, because a logo without a maker names nothing, and there is no `kind`, `model` or `facts`, because a mark is identified as a whole rather than described part by part. Rule I2 applies here too: no picture, image, crop, person or person_id field lives on this record.",
  );
export type LogoRecord = z.infer<typeof LogoRecord>;
