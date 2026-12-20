// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/face-attributes.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**HUM-50: what a face detector guesses from appearance alone, per detected face. Every attribute is a guess from how the face looks right now, never an identity, and nothing here is stored: no person id appears in this shape, and the household keeps no history of these guesses. Attributes may be null when the face is too small or too blurry to read them confidently; quality says which case this is. Labels come from vocab/face-attribute-labels.json.*/
export const FaceAttributes = z
  .object({
    /**One entry per detected face, in detection order.*/
    faces: z
      .array(
        z
          .object({
            /**[x, y, w, h] of the face in pixels, origin at the top-left of the frame.*/
            box: z
              .array(z.number().gte(0))
              .min(4)
              .max(4)
              .describe(
                "[x, y, w, h] of the face in pixels, origin at the top-left of the frame.",
              ),
            /**Face size in pixels (the shorter box side), the single number every attribute guess hangs on.*/
            face_px: z
              .number()
              .int()
              .gte(1)
              .describe(
                "Face size in pixels (the shorter box side), the single number every attribute guess hangs on.",
              ),
            /**'ok' means every attribute was readable; 'small' means the face is too few pixels across for reliable guesses; 'blurred' means motion or focus smear the features. Either weak case may carry null attributes.*/
            quality: z
              .enum(["ok", "small", "blurred"])
              .describe(
                "'ok' means every attribute was readable; 'small' means the face is too few pixels across for reliable guesses; 'blurred' means motion or focus smear the features. Either weak case may carry null attributes.",
              ),
            /**Guessed age in years with a low/high band. A guess from appearance, never an identity.*/
            age: z
              .union([
                z
                  .object({
                    /**Point estimate of age in years.*/
                    years: z
                      .number()
                      .gte(0)
                      .describe("Point estimate of age in years."),
                    /**Lower edge of the confidence band, in years.*/
                    low: z
                      .number()
                      .gte(0)
                      .describe("Lower edge of the confidence band, in years."),
                    /**Upper edge of the confidence band, in years.*/
                    high: z
                      .number()
                      .gte(0)
                      .describe("Upper edge of the confidence band, in years."),
                  })
                  .strict(),
                z.null(),
              ])
              .describe(
                "Guessed age in years with a low/high band. A guess from appearance, never an identity.",
              ),
            /**Guessed gender presentation as man or woman. A guess from appearance, never an identity.*/
            gender: z
              .union([
                z
                  .object({
                    label: z.enum(["man", "woman"]),
                    confidence: z.number().gte(0).lte(1),
                  })
                  .strict(),
                z.null(),
              ])
              .describe(
                "Guessed gender presentation as man or woman. A guess from appearance, never an identity.",
              ),
            /**Guessed skin-tone and feature cluster, one of the seven labels in vocab/face-attribute-labels.json. A guess from appearance, never an identity.*/
            race: z
              .union([
                z
                  .object({
                    /**One of the seven labels in vocab/face-attribute-labels.json.*/
                    label: z
                      .enum([
                        "white",
                        "black",
                        "east_asian",
                        "southeast_asian",
                        "indian",
                        "middle_eastern",
                        "latino",
                      ])
                      .describe(
                        "One of the seven labels in vocab/face-attribute-labels.json.",
                      ),
                    confidence: z.number().gte(0).lte(1),
                  })
                  .strict(),
                z.null(),
              ])
              .describe(
                "Guessed skin-tone and feature cluster, one of the seven labels in vocab/face-attribute-labels.json. A guess from appearance, never an identity.",
              ),
            /**Guessed facial expression with valence (-1 to 1) and arousal (-1 to 1) dials. A guess from appearance, never an identity.*/
            expression: z
              .union([
                z
                  .object({
                    /**One of the eight labels in vocab/face-attribute-labels.json.*/
                    label: z
                      .enum([
                        "neutral",
                        "smiling",
                        "surprised",
                        "sad",
                        "angry",
                        "afraid",
                        "disgusted",
                        "contempt",
                      ])
                      .describe(
                        "One of the eight labels in vocab/face-attribute-labels.json.",
                      ),
                    confidence: z.number().gte(0).lte(1),
                    /**How positive the expression reads, -1 (most negative) to 1 (most positive).*/
                    valence: z
                      .number()
                      .gte(-1)
                      .lte(1)
                      .describe(
                        "How positive the expression reads, -1 (most negative) to 1 (most positive).",
                      ),
                    /**How energetic the expression reads, -1 (calmest) to 1 (most intense).*/
                    arousal: z
                      .number()
                      .gte(-1)
                      .lte(1)
                      .describe(
                        "How energetic the expression reads, -1 (calmest) to 1 (most intense).",
                      ),
                  })
                  .strict(),
                z.null(),
              ])
              .describe(
                "Guessed facial expression with valence (-1 to 1) and arousal (-1 to 1) dials. A guess from appearance, never an identity.",
              ),
          })
          .strict(),
      )
      .describe("One entry per detected face, in detection order."),
    /**Which models produced this reading, so a host can tell two detectors apart without storing anything else.*/
    model_ids: z
      .array(z.string().min(1))
      .min(1)
      .describe(
        "Which models produced this reading, so a host can tell two detectors apart without storing anything else.",
      ),
  })
  .strict()
  .describe(
    "HUM-50: what a face detector guesses from appearance alone, per detected face. Every attribute is a guess from how the face looks right now, never an identity, and nothing here is stored: no person id appears in this shape, and the household keeps no history of these guesses. Attributes may be null when the face is too small or too blurry to read them confidently; quality says which case this is. Labels come from vocab/face-attribute-labels.json.",
  );
export type FaceAttributes = z.infer<typeof FaceAttributes>;
