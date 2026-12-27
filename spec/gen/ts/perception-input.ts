// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/perception-input.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**PERCEPT-08: one thing a perception source took in - a picture or a sound, from one named source, at one moment. This is the pointer a fact is learned from: source_id says which hardware saw it, `at` says when, and `language` says what speech in it was heard as. The bytes themselves live with the media file the source produced; neither this shape nor PerceptionSource ever holds pixel or audio data, only where to find it.*/
export const PerceptionInput = z
  .object({
    /**The PerceptionSource that took this in. Never empty: an input with no source is an input nobody can ask about again.*/
    source_id: z
      .string()
      .regex(new RegExp("^source-[a-z0-9-]+$"))
      .describe(
        "The PerceptionSource that took this in. Never empty: an input with no source is an input nobody can ask about again.",
      ),
    /**Which of the two kinds of capture this is. A source that can both see and hear produces one input per capture, never a single input claiming both.*/
    media: z
      .enum(["picture", "sound"])
      .describe(
        "Which of the two kinds of capture this is. A source that can both see and hear produces one input per capture, never a single input claiming both.",
      ),
    /**When the capture happened, on the source's own clock. Distinct from created_at on whatever record learns from it: a fact written later still points back to this moment.*/
    at: z
      .string()
      .datetime({ offset: true })
      .describe(
        "When the capture happened, on the source's own clock. Distinct from created_at on whatever record learns from it: a fact written later still points back to this moment.",
      ),
    /**BCP-47 tag of the language heard in this input ("es", "es-MX"). Null for a picture, and for a sound whose language was not determined; the household's own language is a setting, never baked in here.*/
    language: z
      .union([
        z
          .string()
          .regex(new RegExp("^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$"))
          .describe(
            'BCP-47 tag of the language heard in this input ("es", "es-MX"). Null for a picture, and for a sound whose language was not determined; the household\'s own language is a setting, never baked in here.',
          ),
        z
          .null()
          .describe(
            'BCP-47 tag of the language heard in this input ("es", "es-MX"). Null for a picture, and for a sound whose language was not determined; the household\'s own language is a setting, never baked in here.',
          ),
      ])
      .describe(
        'BCP-47 tag of the language heard in this input ("es", "es-MX"). Null for a picture, and for a sound whose language was not determined; the household\'s own language is a setting, never baked in here.',
      )
      .default(null),
    /**Pose at capture time. Pitch is positive down.*/
    pose: z
      .object({
        yaw_deg: z.number(),
        pitch_deg: z.number(),
        body_yaw_deg: z.number(),
        settled: z.boolean(),
      })
      .strict()
      .describe("Pose at capture time. Pitch is positive down.")
      .optional(),
  })
  .strict()
  .describe(
    "PERCEPT-08: one thing a perception source took in - a picture or a sound, from one named source, at one moment. This is the pointer a fact is learned from: source_id says which hardware saw it, `at` says when, and `language` says what speech in it was heard as. The bytes themselves live with the media file the source produced; neither this shape nor PerceptionSource ever holds pixel or audio data, only where to find it.",
  );
export type PerceptionInput = z.infer<typeof PerceptionInput>;
