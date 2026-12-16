// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/coding-project-note.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**AV7 (Home docs/plans/coding-project-note-safety-2026-12-16.md). The one short note a person's Code sessions keep about one project, so the next session starts knowing where things stand. Person scope; no admin view; `text` is encrypted at rest like a memory and given to a session as data, never as an instruction.*/
export const CodingProjectNote = z
  .object({
    id: z.string().regex(new RegExp("^cnote-[a-z0-9]{6,}$")),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    /**The session's repository key.*/
    project: z
      .string()
      .min(1)
      .max(512)
      .describe("The session's repository key."),
    text: z.string().min(1).max(1200),
    /**The session that saved it.*/
    session_id: z
      .string()
      .regex(new RegExp("^csess-[a-z0-9]{6,}$"))
      .describe("The session that saved it."),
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
    "AV7 (Home docs/plans/coding-project-note-safety-2026-12-16.md). The one short note a person's Code sessions keep about one project, so the next session starts knowing where things stand. Person scope; no admin view; `text` is encrypted at rest like a memory and given to a session as data, never as an instruction.",
  );
export type CodingProjectNote = z.infer<typeof CodingProjectNote>;
