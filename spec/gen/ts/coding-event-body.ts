// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/coding-event-body.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**PHASE2-STREAM. The typed `kind` and `detail` pair of a streamed CodingEvent, one variant per stream kind. A consumer parses `{kind, detail}` of a CodingEvent with this to get the fields of its kind; the audit kinds are not in it. Maps almost one to one onto the Agent Client Protocol updates, but names no agent or model. Free text (deltas, tool output) is credential-redacted by Home before it is stored.*/
export const CodingEventBody = z
  .any()
  .superRefine((x, ctx) => {
    const schemas = [
      z
        .object({
          kind: z.literal("text_delta"),
          detail: z
            .object({
              text: z.string(),
              channel: z.enum(["answer", "reasoning"]).default("answer"),
            })
            .strict(),
        })
        .strict(),
      z
        .object({
          kind: z.literal("tool_start"),
          detail: z
            .object({
              tool_call_id: z.string().min(1).max(200),
              name: z.string().min(1).max(200),
              title: z.string().max(300).optional(),
              input: z.record(z.string(), z.any()).optional(),
              /**Set when a native helper ran the tool.*/
              helper_id: z
                .string()
                .min(1)
                .max(200)
                .describe("Set when a native helper ran the tool.")
                .optional(),
            })
            .strict(),
        })
        .strict(),
      z
        .object({
          kind: z.literal("tool_end"),
          detail: z
            .object({
              tool_call_id: z.string().min(1).max(200),
              status: z.enum(["ok", "error", "cancelled"]),
              output: z.string().optional(),
              exit_code: z.number().int().optional(),
              duration_ms: z.number().int().gte(0).optional(),
              title: z.string().max(300).optional(),
            })
            .strict(),
        })
        .strict(),
      z
        .object({
          kind: z.literal("approval_ask"),
          detail: z
            .object({
              request_id: z.string().min(1).max(200),
              tool_call_id: z.string().min(1).max(200).optional(),
              what: z.string().min(1).max(1000),
              options: z
                .array(
                  z
                    .object({
                      id: z.string().min(1).max(80),
                      label: z.string().min(1).max(120),
                    })
                    .strict(),
                )
                .min(1),
              /**The chosen option id, set on the event that records the answer.*/
              answer: z
                .string()
                .max(80)
                .describe(
                  "The chosen option id, set on the event that records the answer.",
                )
                .optional(),
            })
            .strict(),
        })
        .strict(),
      z
        .object({
          kind: z.literal("question"),
          detail: z
            .object({
              request_id: z.string().min(1).max(200),
              prompt: z.string().min(1).max(2000),
              options: z.array(z.string().min(1).max(200)).optional(),
              answer: z.string().max(2000).optional(),
            })
            .strict(),
        })
        .strict(),
      z
        .object({
          kind: z.literal("plan_update"),
          detail: z
            .object({
              entries: z.array(
                z
                  .object({
                    text: z.string().min(1).max(500),
                    status: z.enum(["pending", "in_progress", "completed"]),
                  })
                  .strict(),
              ),
            })
            .strict(),
        })
        .strict(),
      z
        .object({
          kind: z.literal("usage"),
          detail: z
            .object({
              input_tokens: z.number().int().gte(0),
              output_tokens: z.number().int().gte(0),
              cached_tokens: z.number().int().gte(0).optional(),
              /**Pay-per-token workers only; absent for a subscription or local worker.*/
              cost_usd: z
                .number()
                .gte(0)
                .describe(
                  "Pay-per-token workers only; absent for a subscription or local worker.",
                )
                .optional(),
              /**Optional limit windows the worker reports; absent or empty when it reports none, and the meter then hides.*/
              limits: z
                .array(
                  z
                    .object({
                      /**For example five_hour or seven_day.*/
                      window: z
                        .string()
                        .min(1)
                        .max(40)
                        .describe("For example five_hour or seven_day."),
                      used_percent: z.number().gte(0).lte(100),
                      resets_at: z
                        .string()
                        .datetime({ offset: true })
                        .optional(),
                    })
                    .strict(),
                )
                .describe(
                  "Optional limit windows the worker reports; absent or empty when it reports none, and the meter then hides.",
                )
                .optional(),
            })
            .strict(),
        })
        .strict(),
      z
        .object({
          kind: z.literal("state"),
          detail: z
            .object({
              /**The same states as CodingSession.state.*/
              state: z
                .enum([
                  "queued",
                  "starting",
                  "working",
                  "needs_you",
                  "idle",
                  "paused",
                  "done",
                  "failed",
                  "archived",
                  "blocked",
                ])
                .describe("The same states as CodingSession.state."),
              reason: z.string().max(300).optional(),
            })
            .strict(),
        })
        .strict(),
      z
        .object({
          kind: z.literal("helper_start"),
          detail: z
            .object({
              helper_id: z.string().min(1).max(200),
              name: z.string().min(1).max(200),
              task: z.string().max(2000).optional(),
              /**Set when the helper is also a sub-session.*/
              child_session_id: z
                .string()
                .regex(new RegExp("^csess-[a-z0-9]{6,}$"))
                .describe("Set when the helper is also a sub-session.")
                .optional(),
            })
            .strict(),
        })
        .strict(),
      z
        .object({
          kind: z.literal("helper_end"),
          detail: z
            .object({
              helper_id: z.string().min(1).max(200),
              status: z.enum(["done", "failed", "cancelled"]),
              summary: z.string().max(2000).optional(),
            })
            .strict(),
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
    "PHASE2-STREAM. The typed `kind` and `detail` pair of a streamed CodingEvent, one variant per stream kind. A consumer parses `{kind, detail}` of a CodingEvent with this to get the fields of its kind; the audit kinds are not in it. Maps almost one to one onto the Agent Client Protocol updates, but names no agent or model. Free text (deltas, tool output) is credential-redacted by Home before it is stored.",
  );
export type CodingEventBody = z.infer<typeof CodingEventBody>;
