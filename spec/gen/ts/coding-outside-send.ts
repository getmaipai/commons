// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/coding-outside-send.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**One send of a person's message to an outside coding agent: who, which session, which worker and provider, when, how many bytes and attachments. Counts only: never message text, a path, a file name or a key. Admin-visible audit of what left the home.*/
export const CodingOutsideSend = z
  .object({
    id: z.string().regex(new RegExp("^cosend-[a-z0-9]{6,}$")),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    session_id: z.string().regex(new RegExp("^csess-[a-z0-9]{6,}$")),
    worker: z.enum(["claude-code", "codex", "claude-api"]),
    provider: z.enum(["anthropic", "openai"]),
    bytes: z.number().int().gte(0),
    attachments: z.number().int().gte(0).lte(1000),
    at: z.string().datetime({ offset: true }),
    provenance: z.string().min(1),
    /**Hybrid logical clock: wall_ms:counter:node.*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock: wall_ms:counter:node."),
  })
  .strict()
  .describe(
    "One send of a person's message to an outside coding agent: who, which session, which worker and provider, when, how many bytes and attachments. Counts only: never message text, a path, a file name or a key. Admin-visible audit of what left the home.",
  );
export type CodingOutsideSend = z.infer<typeof CodingOutsideSend>;
