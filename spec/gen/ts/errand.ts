// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/errand.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**ERRAND-01 (Home). One goal an adult hands to the hub, worked on in small steps, stopping to ask when it needs a choice. Person scope. It looks things up and asks; it never buys or changes anything.*/
export const Errand = z
  .object({
    id: z.string().regex(new RegExp("^errand-[a-z0-9]{6,}$")),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    goal: z.string().min(1).max(500),
    status: z.enum([
      "working",
      "waiting",
      "paused",
      "done",
      "stopped",
      "failed",
    ]),
    /**The next step to run.*/
    step: z
      .enum(["look", "compare", "ask", "finish"])
      .describe("The next step to run."),
    choices: z
      .array(
        z
          .object({
            title: z.string().min(1).max(160),
            detail: z.string().max(400).optional(),
            url: z.string().url().max(2048),
          })
          .strict(),
      )
      .max(3),
    question: z.union([z.string().max(300), z.null()]).optional(),
    /**The chosen page. Opening it buys nothing.*/
    link: z
      .union([
        z
          .string()
          .url()
          .max(2048)
          .describe("The chosen page. Opening it buys nothing."),
        z.null().describe("The chosen page. Opening it buys nothing."),
      ])
      .describe("The chosen page. Opening it buys nothing.")
      .optional(),
    error: z.union([z.string().max(300), z.null()]).optional(),
    budget: z
      .object({
        steps_max: z.number().int().gte(1),
        model_calls_max: z.number().int().gte(1),
        deadline: z.string().datetime({ offset: true }),
      })
      .strict(),
    used: z
      .object({
        steps: z.number().int().gte(0),
        model_calls: z.number().int().gte(0),
      })
      .strict(),
    created_at: z.string().datetime({ offset: true }),
    updated_at: z.string().datetime({ offset: true }),
    deleted_at: z
      .union([z.string().datetime({ offset: true }), z.null()])
      .optional(),
    provenance: z.string().min(1),
    /**Hybrid logical clock: wall_ms:counter:node.*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock: wall_ms:counter:node."),
  })
  .strict()
  .describe(
    "ERRAND-01 (Home). One goal an adult hands to the hub, worked on in small steps, stopping to ask when it needs a choice. Person scope. It looks things up and asks; it never buys or changes anything.",
  );
export type Errand = z.infer<typeof Errand>;
