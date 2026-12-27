// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/place-landmark.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**One thing in a place that helps the robot know where it is, and what it has learned about that thing (docs/design/place-memory-2026-12-15.md in home). People and the household's pets are never landmarks. Text is kept only when it is printed on the thing itself (a brand, a model, a sign), never text from a screen, paper or mail. Hub-local: deleted outright when forgotten, so it has no tombstone.*/
export const PlaceLandmark = z
  .object({
    /**Stable id, never reused.*/
    id: z
      .string()
      .regex(new RegExp("^plm-[a-z0-9]{6,}$"))
      .describe("Stable id, never reused."),
    place_id: z.string().regex(new RegExp("^ent-[a-z0-9]{6,}$")),
    /**An Entity of kind `thing`, once this landmark has a name or facts a person gave. Null until then.*/
    thing_id: z
      .union([
        z
          .string()
          .regex(new RegExp("^ent-[a-z0-9]{6,}$"))
          .describe(
            "An Entity of kind `thing`, once this landmark has a name or facts a person gave. Null until then.",
          ),
        z
          .null()
          .describe(
            "An Entity of kind `thing`, once this landmark has a name or facts a person gave. Null until then.",
          ),
      ])
      .describe(
        "An Entity of kind `thing`, once this landmark has a name or facts a person gave. Null until then.",
      )
      .default(null),
    /**A closed set. A screen is recorded so it is never read or counted as a landmark; a framed picture is a picture, never a person in the room.*/
    class: z
      .enum([
        "object",
        "text",
        "screen",
        "framed_picture",
        "mirror",
        "window",
        "pet",
      ])
      .describe(
        "A closed set. A screen is recorded so it is never read or counted as a landmark; a framed picture is a picture, never a person in the room.",
      ),
    /**What it is, in plain words ('3D printer', 'hutch').*/
    label: z
      .string()
      .min(1)
      .max(120)
      .describe("What it is, in plain words ('3D printer', 'hutch')."),
    brand: z.union([z.string().max(80), z.null()]).default(null),
    model: z.union([z.string().max(120), z.null()]).default(null),
    color: z.union([z.string().max(40), z.null()]).default(null),
    /**Words printed on the thing itself. Never text from a screen, paper, mail or a label that could name a person.*/
    text: z
      .union([
        z
          .string()
          .max(200)
          .describe(
            "Words printed on the thing itself. Never text from a screen, paper, mail or a label that could name a person.",
          ),
        z
          .null()
          .describe(
            "Words printed on the thing itself. Never text from a screen, paper, mail or a label that could name a person.",
          ),
      ])
      .describe(
        "Words printed on the thing itself. Never text from a screen, paper, mail or a label that could name a person.",
      )
      .default(null),
    /**Where it was, as a head angle from the survey start.*/
    bearing_deg: z
      .number()
      .gte(-180)
      .lte(180)
      .describe("Where it was, as a head angle from the survey start."),
    /**How far down (positive) or up the thing was from level, when the look reported it.*/
    elevation_deg: z
      .number()
      .gte(-90)
      .lte(90)
      .describe(
        "How far down (positive) or up the thing was from level, when the look reported it.",
      )
      .optional(),
    /**The perception source that saw it. A fixed camera's bearings are in that camera's own frame.*/
    source_id: z
      .string()
      .regex(new RegExp("^source-[a-z0-9-]+$"))
      .describe(
        "The perception source that saw it. A fixed camera's bearings are in that camera's own frame.",
      )
      .optional(),
    /**How often it is there when its bearing is in view. Rises when seen again, falls when missed.*/
    stability: z
      .number()
      .gte(0)
      .lte(1)
      .describe(
        "How often it is there when its bearing is in view. Rises when seen again, falls when missed.",
      ),
    /**How few other places have a thing like it. A hutch is high, a couch is low.*/
    distinctiveness: z
      .number()
      .gte(0)
      .lte(1)
      .describe(
        "How few other places have a thing like it. A hutch is high, a couch is low.",
      ),
    times_seen: z.number().int().gte(0),
    times_missed: z.number().int().gte(0),
    first_seen_at: z.string().datetime({ offset: true }),
    last_seen_at: z.string().datetime({ offset: true }),
    /**A fingerprint of this one thing, so 'this hutch' can be told from 'a hutch'. Same rules as PlaceView.*/
    fingerprint: z
      .union([
        z
          .object({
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
          })
          .strict()
          .describe(
            "A fingerprint of this one thing, so 'this hutch' can be told from 'a hutch'. Same rules as PlaceView.",
          ),
        z
          .null()
          .describe(
            "A fingerprint of this one thing, so 'this hutch' can be told from 'a hutch'. Same rules as PlaceView.",
          ),
      ])
      .describe(
        "A fingerprint of this one thing, so 'this hutch' can be told from 'a hutch'. Same rules as PlaceView.",
      )
      .default(null),
    guesses: z
      .array(
        z
          .object({
            /**Worded as a guess ('likely a Bambu P1S').*/
            statement: z
              .string()
              .min(1)
              .max(300)
              .describe("Worded as a guess ('likely a Bambu P1S')."),
            confidence: z.number().gte(0).lte(1),
            /**What the guess rests on.*/
            basis: z
              .array(
                z.enum([
                  "read_text",
                  "shape",
                  "lookup",
                  "person",
                  "repeat_sighting",
                ]),
              )
              .min(1)
              .describe("What the guess rests on."),
            /**Who may hear it. A guest never hears a guess; a child's turn never gets a guess about a person.*/
            audience: z
              .enum(["household", "admin"])
              .describe(
                "Who may hear it. A guest never hears a guess; a child's turn never gets a guess about a person.",
              ),
            source_urls: z.array(z.string().url()).max(5).default([]),
          })
          .strict(),
      )
      .max(20)
      .default([]),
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
    "One thing in a place that helps the robot know where it is, and what it has learned about that thing (docs/design/place-memory-2026-12-15.md in home). People and the household's pets are never landmarks. Text is kept only when it is printed on the thing itself (a brand, a model, a sign), never text from a screen, paper or mail. Hub-local: deleted outright when forgotten, so it has no tombstone.",
  );
export type PlaceLandmark = z.infer<typeof PlaceLandmark>;
