// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/recognition-request.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**One ask to the recognition service: which picture, from which source, for whom and how much to check. Design: home docs/design/recognition-service-2026-12-22.md. The shape never carries pixels: inline bytes travel beside it (a multipart part or the in-process call's buffer), or Home fetches the picture from a frame or a Frigate event reference.*/
export const RecognitionRequest = z
  .object({
    /**The PerceptionSource the picture came from.*/
    source_id: z
      .string()
      .regex(new RegExp("^source-[a-z0-9-]+$"))
      .describe("The PerceptionSource the picture came from."),
    /**Where the picture is.*/
    media: z
      .any()
      .superRefine((x, ctx) => {
        const schemas = [
          z
            .object({
              /**The JPEG travels beside this record.*/
              kind: z
                .literal("inline")
                .describe("The JPEG travels beside this record."),
            })
            .strict(),
          z
            .object({
              kind: z.literal("frame"),
              /**Home takes one picture from the source at or after this time.*/
              at: z
                .string()
                .datetime({ offset: true })
                .describe(
                  "Home takes one picture from the source at or after this time.",
                ),
            })
            .strict(),
          z
            .object({
              kind: z.literal("frigate_event"),
              /**The Frigate event id; Home fetches one picture for it.*/
              event_id: z
                .string()
                .regex(new RegExp("^[A-Za-z0-9._-]{1,80}$"))
                .describe(
                  "The Frigate event id; Home fetches one picture for it.",
                ),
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
      .describe("Where the picture is."),
    context: z
      .object({
        /**Who is asking: a chat turn, a robot, the camera ingest or an outside agent.*/
        surface: z
          .enum(["chat", "robot", "camera", "agent"])
          .describe(
            "Who is asking: a chat turn, a robot, the camera ingest or an outside agent.",
          ),
        /**The person asking, when one is. Their band gates what the result may name.*/
        asker_id: z
          .union([
            z
              .string()
              .describe(
                "The person asking, when one is. Their band gates what the result may name.",
              ),
            z
              .null()
              .describe(
                "The person asking, when one is. Their band gates what the result may name.",
              ),
          ])
          .describe(
            "The person asking, when one is. Their band gates what the result may name.",
          )
          .default(null),
        /**Which checks to run. Empty or missing means all the source may run.*/
        want: z
          .array(
            z.enum([
              "objects",
              "people",
              "faces",
              "vehicles",
              "plates",
              "carriers",
              "packages",
              "narration",
              "find",
            ]),
          )
          .refine(
            (arr) => arr.every((item, i) => arr.indexOf(item) == i),
            "All items must be unique!",
          )
          .describe(
            "Which checks to run. Empty or missing means all the source may run.",
          )
          .optional(),
        /**Stop climbing the ladder after this long and answer with what is known.*/
        deadline_ms: z
          .number()
          .int()
          .gte(100)
          .lte(60000)
          .describe(
            "Stop climbing the ladder after this long and answer with what is known.",
          )
          .default(2500),
        /**True only when a person said to remember something from this picture (rule I8). False for every unasked picture.*/
        learn: z
          .boolean()
          .describe(
            "True only when a person said to remember something from this picture (rule I8). False for every unasked picture.",
          ),
      })
      .strict(),
    /**What the source already knows. Home trusts a hint as tier 0 and does not run that check again.*/
    hints: z
      .object({
        /**The source's own object label (Frigate's `person`, `car`).*/
        label: z
          .string()
          .max(40)
          .describe(
            "The source's own object label (Frigate's `person`, `car`).",
          )
          .optional(),
        /**The source's zone names the object is in.*/
        zones: z
          .array(z.string().max(60))
          .describe("The source's zone names the object is in.")
          .optional(),
        /**The source's own sub label, if any.*/
        sub_label: z
          .union([
            z.string().max(80).describe("The source's own sub label, if any."),
            z.null().describe("The source's own sub label, if any."),
          ])
          .describe("The source's own sub label, if any.")
          .default(null),
        score: z.number().gte(0).lte(1).optional(),
        plate: z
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
          .strict()
          .optional(),
      })
      .strict()
      .describe(
        "What the source already knows. Home trusts a hint as tier 0 and does not run that check again.",
      )
      .optional(),
    find: z
      .object({
        queries: z.array(z.string().min(1).max(80)).min(1).max(8),
        rivals: z.array(z.string().min(1).max(80)).min(0).max(8).optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .describe(
    "One ask to the recognition service: which picture, from which source, for whom and how much to check. Design: home docs/design/recognition-service-2026-12-22.md. The shape never carries pixels: inline bytes travel beside it (a multipart part or the in-process call's buffer), or Home fetches the picture from a frame or a Frigate event reference.",
  );
export type RecognitionRequest = z.infer<typeof RecognitionRequest>;
