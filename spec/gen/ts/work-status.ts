// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/work-status.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**PREP-29 (Home docs/design/work-status-records-2026-12-30.md). Where one piece of work stands, computed by the hub from records it already owns and never stored. Nothing here names a kind of work: ref.kind is opaque to a reader. Task states are the agent's claim; a result row comes only from a fact the hub observed.*/
export const WorkStatus = z
  .object({
    ref: z
      .object({
        kind: z.string().min(1).max(40),
        id: z.string().min(1).max(200),
      })
      .strict(),
    goal: z.union([
      z
        .object({
          text: z.string().min(1).max(120),
          source: z.enum(["title", "first_message", "generated"]),
          /**One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.*/
          about: z
            .union([
              z
                .string()
                .max(200)
                .describe(
                  "One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.",
                ),
              z
                .null()
                .describe(
                  "One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.",
                ),
            ])
            .describe(
              "One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.",
            )
            .optional(),
        })
        .strict(),
      z.null(),
    ]),
    state: z.enum([
      "waiting",
      "working",
      "needs_you",
      "finished",
      "stopped",
      "problem",
      "paused",
      "quiet",
    ]),
    line: z.union([z.string().min(1).max(300), z.null()]),
    progress: z.union([
      z
        .object({
          done: z.number().int().gte(0),
          total: z.number().int().gte(0),
          stale: z.boolean(),
        })
        .strict(),
      z.null(),
    ]),
    own_progress: z.union([
      z
        .object({
          done: z.number().int().gte(0),
          total: z.number().int().gte(0),
        })
        .strict(),
      z.null(),
    ]),
    needs_you: z.array(
      z
        .object({
          id: z.string().min(1).max(200),
          line: z.string().min(1).max(300),
          ref: z
            .object({
              kind: z.string().min(1).max(40),
              id: z.string().min(1).max(200),
            })
            .strict(),
          action: z.enum(["show", "open"]),
        })
        .strict(),
    ),
    /**One page of the tasks, in order. task_counts counts them all.*/
    tasks: z
      .array(
        z
          .object({
            id: z.string().min(1).max(200),
            text: z.string().min(1).max(200),
            state: z.enum(["pending", "running", "done", "failed", "skipped"]),
            steps: z.number().int().gte(0),
            helper: z.any().superRefine((x, ctx) => {
              const schemas = [
                z
                  .object({
                    kind: z.string().min(1).max(40),
                    id: z.string().min(1).max(200),
                  })
                  .strict(),
                z.null(),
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
            }),
            /**One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.*/
            about: z
              .union([
                z
                  .string()
                  .max(200)
                  .describe(
                    "One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.",
                  ),
                z
                  .null()
                  .describe(
                    "One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.",
                  ),
              ])
              .describe(
                "One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.",
              )
              .optional(),
            group: z.union([z.string().max(80), z.null()]).optional(),
          })
          .strict(),
      )
      .describe(
        "One page of the tasks, in order. task_counts counts them all.",
      ),
    /**Every task of the record, never the loaded page. left is what is not done or skipped.*/
    task_counts: z
      .object({
        total: z.number().int().gte(0),
        done: z.number().int().gte(0),
        left: z.number().int().gte(0),
      })
      .strict()
      .describe(
        "Every task of the record, never the loaded page. left is what is not done or skipped.",
      )
      .optional(),
    /**Every group, in order of first appearance.*/
    groups: z
      .array(
        z
          .object({
            name: z.string().min(1).max(80),
            done: z.number().int().gte(0),
            total: z.number().int().gte(0),
          })
          .strict(),
      )
      .describe("Every group, in order of first appearance.")
      .optional(),
    /**Where Show more starts, or null when this page is the last.*/
    next_task_offset: z
      .union([
        z
          .number()
          .int()
          .gte(0)
          .describe(
            "Where Show more starts, or null when this page is the last.",
          ),
        z
          .null()
          .describe(
            "Where Show more starts, or null when this page is the last.",
          ),
      ])
      .describe("Where Show more starts, or null when this page is the last.")
      .optional(),
    helpers: z.array(
      z
        .object({
          ref: z
            .object({
              kind: z.string().min(1).max(40),
              id: z.string().min(1).max(200),
            })
            .strict(),
          title: z.string().min(1).max(120),
          state: z.enum([
            "waiting",
            "working",
            "needs_you",
            "finished",
            "stopped",
            "problem",
            "paused",
            "quiet",
          ]),
          line: z.union([z.string().min(1).max(300), z.null()]),
          progress: z.union([
            z
              .object({
                done: z.number().int().gte(0),
                total: z.number().int().gte(0),
                stale: z.boolean(),
              })
              .strict(),
            z.null(),
          ]),
          /**One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.*/
          about: z
            .union([
              z
                .string()
                .max(200)
                .describe(
                  "One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.",
                ),
              z
                .null()
                .describe(
                  "One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.",
                ),
            ])
            .describe(
              "One plain sentence saying what it is and why. Written when the item is made, redacted like its label. Absent: show the label alone.",
            )
            .optional(),
        })
        .strict(),
    ),
    results: z.array(
      z
        .object({
          id: z.string().min(1).max(200),
          label: z.string().min(1).max(200),
          state: z.enum(["ready", "pending", "failed", "stale"]),
          line: z.union([z.string().min(1).max(300), z.null()]),
          at: z.union([z.string().datetime({ offset: true }), z.null()]),
          open: z.union([z.string().min(1).max(2000), z.null()]),
          thumb: z.union([z.string().min(1).max(2000), z.null()]),
        })
        .strict(),
    ),
    claim_gap: z.union([z.string().min(1).max(300), z.null()]),
    provenance: z.string().min(1),
    hlc: z.string().regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$")),
  })
  .strict()
  .describe(
    "PREP-29 (Home docs/design/work-status-records-2026-12-30.md). Where one piece of work stands, computed by the hub from records it already owns and never stored. Nothing here names a kind of work: ref.kind is opaque to a reader. Task states are the agent's claim; a result row comes only from a fact the hub observed.",
  );
export type WorkStatus = z.infer<typeof WorkStatus>;
