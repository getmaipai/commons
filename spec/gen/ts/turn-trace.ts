// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/turn-trace.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**One robot turn, stage by stage, kept only while an admin has turn tracing on. It holds no names or record ids, and no words except the optional heard and reply lines (Home rule 6a's turn record exception, adult turns only): a stage is a name from a closed list, a time offset, and short machine tokens.*/
export const TurnTrace = z
  .object({
    id: z.string().regex(new RegExp("^tr-[a-z0-9]{6,32}$")),
    surface: z.literal("robot"),
    started_at: z.string().datetime({ offset: true }),
    /**What was heard in this turn, only while the turn trace is on, and never for a child or teen.*/
    heard: z
      .string()
      .max(2000)
      .describe(
        "What was heard in this turn, only while the turn trace is on, and never for a child or teen.",
      )
      .optional(),
    /**The words said back, under the same limits as heard.*/
    reply: z
      .string()
      .max(2000)
      .describe("The words said back, under the same limits as heard.")
      .optional(),
    stages: z
      .array(
        z
          .object({
            stage: z.enum([
              "audio_received",
              "speech_started",
              "speech_ended",
              "not_heard",
              "transcribed",
              "addressed",
              "not_addressed",
              "dropped",
              "reply_started",
              "model_first_text",
              "voice_first_audio",
              "voice_failed",
              "reply_failed",
              "sent_to_robot",
              "reply_sent",
              "cut",
              "robot_received",
              "robot_play_started",
              "robot_play_finished",
              "robot_action",
            ]),
            at_ms: z.number().int().gte(0),
            /**A machine token saying why, for example short_speech or follow_up. Never free text.*/
            reason: z
              .string()
              .regex(new RegExp("^[a-z0-9_.:-]+$"))
              .max(32)
              .describe(
                "A machine token saying why, for example short_speech or follow_up. Never free text.",
              )
              .optional(),
            /**A size, for example how many characters were transcribed.*/
            count: z
              .number()
              .int()
              .gte(0)
              .describe(
                "A size, for example how many characters were transcribed.",
              )
              .optional(),
          })
          .strict(),
      )
      .max(64),
    provenance: z.string().min(1).max(300),
    hlc: z.string().regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$")),
  })
  .strict()
  .describe(
    "One robot turn, stage by stage, kept only while an admin has turn tracing on. It holds no names or record ids, and no words except the optional heard and reply lines (Home rule 6a's turn record exception, adult turns only): a stage is a name from a closed list, a time offset, and short machine tokens.",
  );
export type TurnTrace = z.infer<typeof TurnTrace>;
