// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/place-view.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**One fingerprint of one view of a place, from a robot survey (docs/design/place-memory-2026-12-15.md in home). The vector stands for what the camera saw at one head angle; the picture itself is never kept (Robot vision R1, Place memory P1). Hub-local: it is deleted outright when a place or all places are forgotten, so it has no tombstone.*/
export const PlaceView = z
  .object({
    /**Stable id, never reused.*/
    id: z
      .string()
      .regex(new RegExp("^pview-[a-z0-9]{6,}$"))
      .describe("Stable id, never reused."),
    /**The place: an Entity with kind `place` and place_kind `area`.*/
    place_id: z
      .string()
      .regex(new RegExp("^ent-[a-z0-9]{6,}$"))
      .describe(
        "The place: an Entity with kind `place` and place_kind `area`.",
      ),
    /**Where the head pointed, relative to the body when the survey started.*/
    yaw_deg: z
      .number()
      .gte(-180)
      .lte(180)
      .describe(
        "Where the head pointed, relative to the body when the survey started.",
      ),
    pitch_deg: z.number().gte(-90).lte(90),
    light: z.enum(["dark", "dim", "bright"]),
    /**The fingerprint model that made this vector, e.g. 'image-tool-dinov2-base'.*/
    model_id: z
      .string()
      .min(1)
      .describe(
        "The fingerprint model that made this vector, e.g. 'image-tool-dinov2-base'.",
      ),
    /**The exact model file's checksum. A different file is a different vector space, so vectors are only compared when this matches.*/
    model_sha256: z
      .string()
      .regex(new RegExp("^[a-f0-9]{64}$"))
      .describe(
        "The exact model file's checksum. A different file is a different vector space, so vectors are only compared when this matches.",
      ),
    /**The vector's length, checked against embedding_b64 by validatePlaceView (a schema cannot read another field's length).*/
    dim: z
      .number()
      .int()
      .gte(1)
      .describe(
        "The vector's length, checked against embedding_b64 by validatePlaceView (a schema cannot read another field's length).",
      ),
    /**The vector as base64 of little-endian float32 numbers, the form the Stack's place route returns. Never a picture or a crop.*/
    embedding_b64: z
      .string()
      .regex(new RegExp("^[A-Za-z0-9+/]+={0,2}$"))
      .min(4)
      .describe(
        "The vector as base64 of little-endian float32 numbers, the form the Stack's place route returns. Never a picture or a crop.",
      ),
    /**Where this came from: a robot survey, a person's word, or a lookup Home made. Provenance, not access control.*/
    source: z
      .enum(["survey", "person", "lookup"])
      .describe(
        "Where this came from: a robot survey, a person's word, or a lookup Home made. Provenance, not access control.",
      ),
    created_at: z.string().datetime({ offset: true }),
    updated_at: z.string().datetime({ offset: true }),
    /**Hybrid logical clock: wall_ms:counter:node (7.3).*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock: wall_ms:counter:node (7.3)."),
  })
  .strict()
  .describe(
    "One fingerprint of one view of a place, from a robot survey (docs/design/place-memory-2026-12-15.md in home). The vector stands for what the camera saw at one head angle; the picture itself is never kept (Robot vision R1, Place memory P1). Hub-local: it is deleted outright when a place or all places are forgotten, so it has no tombstone.",
  );
export type PlaceView = z.infer<typeof PlaceView>;
