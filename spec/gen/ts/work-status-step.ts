// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/work-status-step.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**PREP-29. One step under a task of a work-status, read a page at a time. tail is redacted output; full is a ref to the longer copy where one is kept.*/
export const WorkStatusStep = z
  .object({
    id: z.string().min(1).max(200),
    label: z.string().min(1).max(200),
    state: z.enum(["running", "done", "failed", "skipped"]),
    exit: z.union([z.number().int(), z.null()]),
    duration_ms: z.union([z.number().int().gte(0), z.null()]),
    tail: z.union([z.string().max(20000), z.null()]),
    full: z.any().superRefine((x, ctx) => {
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
    }),
  })
  .strict()
  .describe(
    "PREP-29. One step under a task of a work-status, read a page at a time. tail is redacted output; full is a ref to the longer copy where one is kept.",
  );
export type WorkStatusStep = z.infer<typeof WorkStatusStep>;
