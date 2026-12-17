// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/thing-record.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**PERCEPT-09: one physical thing the household knows about - an appliance, a tool, a bottle, a bike. A thing record is words and a vector: what it is called, who made it, what the household has learned about it, and the embedding that lets a camera or a voice match a live capture back to it. Rule I2: no picture, image, crop, person or person_id field lives here. The bytes stay with the media file and the faces stay with BiometricPrint; this record points at neither, so a thing can be recognised without dragging a face print or a photo along with it. `provenance` says where the record came from (which source, when), the same shape Transcript's provenance block uses.*/
export const ThingRecord = z
  .object({
    /**Stable id, never reused, even after deleted_at is set.*/
    id: z
      .string()
      .regex(new RegExp("^thing-[a-z0-9]{6,}$"))
      .describe("Stable id, never reused, even after deleted_at is set."),
    /**What sort of thing this is, in the household's own words: 'kettle', 'mountain bike', 'router'. A free label, not a closed enum - the household's vocabulary grows with its objects.*/
    kind: z
      .string()
      .min(1)
      .max(60)
      .describe(
        "What sort of thing this is, in the household's own words: 'kettle', 'mountain bike', 'router'. A free label, not a closed enum - the household's vocabulary grows with its objects.",
      ),
    /**The maker's name as printed on the thing, when it is known. Null until someone reads it off a label.*/
    brand: z
      .union([
        z
          .string()
          .max(120)
          .describe(
            "The maker's name as printed on the thing, when it is known. Null until someone reads it off a label.",
          ),
        z
          .null()
          .describe(
            "The maker's name as printed on the thing, when it is known. Null until someone reads it off a label.",
          ),
      ])
      .describe(
        "The maker's name as printed on the thing, when it is known. Null until someone reads it off a label.",
      )
      .default(null),
    /**The model or article number, when it is known. Null until someone reads it off a label.*/
    model: z
      .union([
        z
          .string()
          .max(120)
          .describe(
            "The model or article number, when it is known. Null until someone reads it off a label.",
          ),
        z
          .null()
          .describe(
            "The model or article number, when it is known. Null until someone reads it off a label.",
          ),
      ])
      .describe(
        "The model or article number, when it is known. Null until someone reads it off a label.",
      )
      .default(null),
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
    /**What the household has learned about this thing, one plain sentence per fact, each with the moment it was learned. Facts accumulate; none is replaced in place, so a wrong fact can be corrected by adding a right one and the old one stays visible.*/
    facts: z
      .array(
        z
          .object({
            text: z.string().min(1).max(500),
            learned_at: z.string().datetime({ offset: true }),
          })
          .strict(),
      )
      .describe(
        "What the household has learned about this thing, one plain sentence per fact, each with the moment it was learned. Facts accumulate; none is replaced in place, so a wrong fact can be corrected by adding a right one and the old one stays visible.",
      )
      .default([]),
    /**The reference vector that lets a capture be matched back to this thing, and the model that produced it. Same contract as BiometricPrint's embedding fields: a device running a different model_id or model_sha256 refuses this fingerprint outright rather than comparing across two embedding spaces.*/
    fingerprint: z
      .union([
        z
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
            "The reference vector that lets a capture be matched back to this thing, and the model that produced it. Same contract as BiometricPrint's embedding fields: a device running a different model_id or model_sha256 refuses this fingerprint outright rather than comparing across two embedding spaces.",
          ),
        z
          .null()
          .describe(
            "The reference vector that lets a capture be matched back to this thing, and the model that produced it. Same contract as BiometricPrint's embedding fields: a device running a different model_id or model_sha256 refuses this fingerprint outright rather than comparing across two embedding spaces.",
          ),
      ])
      .describe(
        "The reference vector that lets a capture be matched back to this thing, and the model that produced it. Same contract as BiometricPrint's embedding fields: a device running a different model_id or model_sha256 refuses this fingerprint outright rather than comparing across two embedding spaces.",
      )
      .default(null),
    created_at: z.string().datetime({ offset: true }),
    updated_at: z.string().datetime({ offset: true }),
    /**A tombstone, not a hard delete, so a device that was offline when the thing was forgotten does not resurrect it on the next sync.*/
    deleted_at: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe(
            "A tombstone, not a hard delete, so a device that was offline when the thing was forgotten does not resurrect it on the next sync.",
          ),
        z
          .null()
          .describe(
            "A tombstone, not a hard delete, so a device that was offline when the thing was forgotten does not resurrect it on the next sync.",
          ),
      ])
      .describe(
        "A tombstone, not a hard delete, so a device that was offline when the thing was forgotten does not resurrect it on the next sync.",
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
    "PERCEPT-09: one physical thing the household knows about - an appliance, a tool, a bottle, a bike. A thing record is words and a vector: what it is called, who made it, what the household has learned about it, and the embedding that lets a camera or a voice match a live capture back to it. Rule I2: no picture, image, crop, person or person_id field lives here. The bytes stay with the media file and the faces stay with BiometricPrint; this record points at neither, so a thing can be recognised without dragging a face print or a photo along with it. `provenance` says where the record came from (which source, when), the same shape Transcript's provenance block uses.",
  );
export type ThingRecord = z.infer<typeof ThingRecord>;
