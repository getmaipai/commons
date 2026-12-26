// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/coding-event.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**CODE-SPEC-01 (Home docs/design/local-coding-2026-10-17.md section 4.2). One line of a Code session's audit trail: what the agent did. Person scope, owner only, exportable with the session. `secret_found` carries the path and line, never the value. Household logs never carry this record; they hold typed events with no person, text, path or id. PHASE2-STREAM: the same record also carries the live stream of a session driven through an agent adapter: text_delta, tool_start, tool_end, approval_ask, question, plan_update, usage, state, helper_start, helper_end. Their typed `detail` is `coding-event-body.schema.json`; `turn_id` and `seq` order them inside a turn. Additive: the audit kinds and their open `detail` are unchanged.*/
export const CodingEvent = z
  .object({
    id: z.string().regex(new RegExp("^cevt-[a-z0-9]{6,}$")),
    session_id: z.string().regex(new RegExp("^csess-[a-z0-9]{6,}$")),
    at: z.string().datetime({ offset: true }),
    kind: z.enum([
      "command",
      "file_write",
      "host_allowed",
      "host_blocked",
      "approval",
      "push",
      "pull_request",
      "secret_found",
      "checkpoint_restored",
      "stopped",
      "folder_import",
      "folder_import_refused",
      "folder_apply",
      "folder_apply_refused",
      "text_delta",
      "tool_start",
      "tool_end",
      "approval_ask",
      "question",
      "plan_update",
      "usage",
      "state",
      "helper_start",
      "helper_end",
      "pull_request_updated",
      "checks_failed",
      "checks_passed",
    ]),
    /**The turn the event belongs to. Optional; audit kinds omit it.*/
    turn_id: z
      .string()
      .min(1)
      .max(80)
      .describe("The turn the event belongs to. Optional; audit kinds omit it.")
      .optional(),
    /**Order of the event inside its session stream. Optional; audit kinds omit it.*/
    seq: z
      .number()
      .int()
      .gte(0)
      .describe(
        "Order of the event inside its session stream. Optional; audit kinds omit it.",
      )
      .optional(),
    /**The fields for the kind. command: command, exit_code, duration_ms. file_write: path. host_allowed and host_blocked: host. approval: what, answer. push: branch. pull_request: url. secret_found: path, line. checkpoint_restored: checkpoint_id. stopped: reason. folder_import: relative, files, bytes, skipped, scan. folder_import_refused: reason. folder_apply: files, added, deleted. folder_apply_refused: reason. pull_request_updated, checks_failed and checks_passed: an optional url, and nothing else (no repository, branch or check name).*/
    detail: z
      .record(z.string(), z.any())
      .describe(
        "The fields for the kind. command: command, exit_code, duration_ms. file_write: path. host_allowed and host_blocked: host. approval: what, answer. push: branch. pull_request: url. secret_found: path, line. checkpoint_restored: checkpoint_id. stopped: reason. folder_import: relative, files, bytes, skipped, scan. folder_import_refused: reason. folder_apply: files, added, deleted. folder_apply_refused: reason. pull_request_updated, checks_failed and checks_passed: an optional url, and nothing else (no repository, branch or check name).",
      ),
    provenance: z.string().min(1),
    /**Hybrid logical clock: wall_ms:counter:node.*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock: wall_ms:counter:node."),
  })
  .strict()
  .describe(
    "CODE-SPEC-01 (Home docs/design/local-coding-2026-10-17.md section 4.2). One line of a Code session's audit trail: what the agent did. Person scope, owner only, exportable with the session. `secret_found` carries the path and line, never the value. Household logs never carry this record; they hold typed events with no person, text, path or id. PHASE2-STREAM: the same record also carries the live stream of a session driven through an agent adapter: text_delta, tool_start, tool_end, approval_ask, question, plan_update, usage, state, helper_start, helper_end. Their typed `detail` is `coding-event-body.schema.json`; `turn_id` and `seq` order them inside a turn. Additive: the audit kinds and their open `detail` are unchanged.",
  );
export type CodingEvent = z.infer<typeof CodingEvent>;
