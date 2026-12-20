// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/voice-tone.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**HUM-40: a guess about how one utterance sounded, held in memory for that turn, never stored or logged. Named 'tone' because Home's voiceCues.ts already means speech delivery tags.*/
export const VoiceTone = z
  .object({
    cues: z.array(
      z
        .object({
          /**One of the closed vocabulary in spec/vocab/voice-tone.json.*/
          cue: z
            .enum(["whisper", "laugh", "raised_voice", "crying", "sigh"])
            .describe(
              "One of the closed vocabulary in spec/vocab/voice-tone.json.",
            ),
          /**Confidence that this cue was present in the utterance.*/
          score: z
            .number()
            .gte(0)
            .lte(1)
            .describe("Confidence that this cue was present in the utterance."),
        })
        .strict(),
    ),
    /**Overall vocal effort for the utterance.*/
    effort: z
      .enum(["whisper", "soft", "normal", "raised", "unknown"])
      .describe("Overall vocal effort for the utterance."),
  })
  .strict()
  .describe(
    "HUM-40: a guess about how one utterance sounded, held in memory for that turn, never stored or logged. Named 'tone' because Home's voiceCues.ts already means speech delivery tags.",
  );
export type VoiceTone = z.infer<typeof VoiceTone>;
