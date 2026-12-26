// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/coding-usage.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**PHASE2-ACCOUNTS. One usage report from a Code agent for one turn: who spent it, in which session and worker, on which model, how many tokens, and what it cost. Person scope, owner only. `parent_session_id` rolls a helper or sub-session's use up to its parent. Numbers and short labels only: no text, path or key. `cost_usd` is null for a subscription or local worker.*/
export const CodingUsage = z
  .object({
    id: z.string().regex(new RegExp("^cuse-[a-z0-9]{6,}$")),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    session_id: z.string().regex(new RegExp("^csess-[a-z0-9]{6,}$")),
    parent_session_id: z
      .union([z.string().regex(new RegExp("^csess-[a-z0-9]{6,}$")), z.null()])
      .optional(),
    worker: z.enum(["local", "claude-code", "codex", "claude-api"]),
    /**The account the use is billed to, for example claude_code, codex, claude_api, openai_api or local.*/
    agent: z
      .string()
      .regex(new RegExp("^[a-z0-9_]+$"))
      .min(1)
      .max(40)
      .describe(
        "The account the use is billed to, for example claude_code, codex, claude_api, openai_api or local.",
      ),
    model: z
      .string()
      .regex(new RegExp("^[A-Za-z0-9][A-Za-z0-9._:/-]*$"))
      .min(1)
      .max(200),
    input_tokens: z.number().int().gte(0),
    output_tokens: z.number().int().gte(0),
    cached_tokens: z.number().int().gte(0).default(0),
    cost_usd: z.union([z.number().gte(0), z.null()]).optional(),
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
    "PHASE2-ACCOUNTS. One usage report from a Code agent for one turn: who spent it, in which session and worker, on which model, how many tokens, and what it cost. Person scope, owner only. `parent_session_id` rolls a helper or sub-session's use up to its parent. Numbers and short labels only: no text, path or key. `cost_usd` is null for a subscription or local worker.",
  );
export type CodingUsage = z.infer<typeof CodingUsage>;
