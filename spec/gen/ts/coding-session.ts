// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/coding-session.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**CODE-SPEC-01 and CODE-TIER-01 (Home docs/design/local-coding-2026-10-17.md section 4.2, code-session-tiers-2026-11-21.md section 3.1). One Code app session, person scope and owner only. `tier` is the person's stored choice and holds across turns and restarts; each turn still clamps it to what the person may run, and Home writes the corrected value back. `model_id` is provenance, never a choice: Home writes the model that answered the last turn from the Stack's reply and never maps a tier to a model. The transcript is the session's message list in the chat message-part shape and is stored like a conversation, not in this record.*/
export const CodingSession = z
  .object({
    id: z.string().regex(new RegExp("^csess-[a-z0-9]{6,}$")),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    title: z.string().min(1).max(120),
    repo: z
      .object({
        kind: z.enum(["github", "gitea", "hub_folder", "none"]),
        /**The git-connection used for github and gitea repositories.*/
        connection_id: z
          .string()
          .regex(new RegExp("^gitc-[a-z0-9]{6,}$"))
          .describe(
            "The git-connection used for github and gitea repositories.",
          )
          .optional(),
        /**owner/name on the git host.*/
        full_name: z
          .string()
          .min(1)
          .max(200)
          .describe("owner/name on the git host.")
          .optional(),
        /**Relative path inside the household folder, for hub_folder.*/
        path: z
          .string()
          .min(1)
          .max(500)
          .describe(
            "Relative path inside the household folder, for hub_folder.",
          )
          .optional(),
        base_branch: z.string().min(1).max(200),
        work_branch: z.string().min(1).max(200),
      })
      .strict(),
    environment_id: z.string().regex(new RegExp("^cenv-[a-z0-9]{6,}$")),
    mode: z.enum(["plan", "ask", "auto_edit"]),
    state: z.enum([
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
    ]),
    /**The person's stored choice. Switching writes it at once and takes effect at the next turn, never in the middle of one. Reduced is applied by the system only and is never stored here.*/
    tier: z
      .enum(["standard", "boost", "max"])
      .describe(
        "The person's stored choice. Switching writes it at once and takes effect at the next turn, never in the middle of one. Reduced is applied by the system only and is never stored here.",
      )
      .default("standard"),
    network: z
      .object({
        /**none: the sandbox reaches only the gateway. hosts: it also reaches the listed hosts through the egress proxy.*/
        policy: z
          .enum(["none", "hosts"])
          .describe(
            "none: the sandbox reaches only the gateway. hosts: it also reaches the listed hosts through the egress proxy.",
          ),
        hosts: z
          .array(
            z
              .string()
              .regex(new RegExp("^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$"))
              .min(1)
              .max(253),
          )
          .refine(
            (arr) => arr.every((item, i) => arr.indexOf(item) == i),
            "All items must be unique!",
          ),
      })
      .strict(),
    /**Household storage file ids mounted read only.*/
    mounts: z
      .array(z.string().regex(new RegExp("^file-[a-z0-9]{6,}$")))
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .describe("Household storage file ids mounted read only.")
      .optional(),
    /**Provenance written by Home from the Stack's reply: the catalog id of the model that answered the last turn. Absent before the first turn. Never a choice and never read to pick a model.*/
    model_id: z
      .string()
      .regex(new RegExp("^[A-Za-z0-9][A-Za-z0-9._:/-]*$"))
      .min(1)
      .max(200)
      .describe(
        "Provenance written by Home from the Stack's reply: the catalog id of the model that answered the last turn. Absent before the first turn. Never a choice and never read to pick a model.",
      )
      .optional(),
    usage: z
      .object({
        input_tokens: z.number().int().gte(0),
        output_tokens: z.number().int().gte(0),
      })
      .strict(),
    changes: z
      .object({
        files: z.number().int().gte(0),
        additions: z.number().int().gte(0),
        deletions: z.number().int().gte(0),
      })
      .strict(),
    pull_request: z
      .union([
        z
          .object({
            url: z.string().url(),
            number: z.number().int().gte(1),
            draft: z.boolean(),
            state: z.enum(["open", "merged", "closed"]).optional(),
            checks: z
              .object({
                state: z.enum([
                  "none",
                  "pending",
                  "passing",
                  "failing",
                  "unknown",
                ]),
                items: z
                  .array(
                    z
                      .object({
                        name: z.string().min(1).max(200),
                        state: z.enum([
                          "pending",
                          "passing",
                          "failing",
                          "skipped",
                          "unknown",
                        ]),
                        link: z.string().url().max(2000).optional(),
                      })
                      .strict(),
                  )
                  .max(30),
                checked_at: z.string().datetime({ offset: true }).optional(),
              })
              .strict()
              .optional(),
          })
          .strict(),
        z.null(),
      ])
      .optional(),
    checkpoints: z
      .array(
        z
          .object({
            id: z.string().min(1).max(80),
            at: z.string().datetime({ offset: true }),
            label: z.string().min(1).max(120),
            files: z.number().int().gte(0),
          })
          .strict(),
      )
      .optional(),
    /**PREP-29. What this session is for, in one line.*/
    goal: z
      .union([
        z
          .object({
            text: z.string().min(1).max(120),
            source: z.enum(["title", "first_message", "generated"]),
            at: z.string().datetime({ offset: true }),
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
          .strict()
          .describe("PREP-29. What this session is for, in one line."),
        z.null().describe("PREP-29. What this session is for, in one line."),
      ])
      .describe("PREP-29. What this session is for, in one line.")
      .optional(),
    /**PREP-29. The agent's plan, written only by Home. A task's state is the agent's claim.*/
    plan: z
      .union([
        z
          .object({
            rev: z.number().int().gte(1),
            updated_at: z.string().datetime({ offset: true }),
            hlc: z.string().regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$")),
            source: z.enum(["todo_tool", "acp_plan"]),
            tool_calls_since_update: z.number().int().gte(0),
            items: z
              .array(
                z
                  .object({
                    id: z.string().regex(new RegExp("^cplan-[a-z0-9]{6,}$")),
                    text: z.string().min(1).max(120),
                    state: z.enum([
                      "pending",
                      "running",
                      "done",
                      "failed",
                      "skipped",
                    ]),
                    set_by: z.enum(["agent", "hub"]),
                    started_at: z.union([
                      z.string().datetime({ offset: true }),
                      z.null(),
                    ]),
                    ended_at: z.union([
                      z.string().datetime({ offset: true }),
                      z.null(),
                    ]),
                    assignee_session_id: z.union([
                      z.string().regex(new RegExp("^csess-[a-z0-9]{6,}$")),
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
                    group: z.union([z.string().max(80), z.null()]).optional(),
                  })
                  .strict(),
              )
              .max(500),
          })
          .strict()
          .describe(
            "PREP-29. The agent's plan, written only by Home. A task's state is the agent's claim.",
          ),
        z
          .null()
          .describe(
            "PREP-29. The agent's plan, written only by Home. A task's state is the agent's claim.",
          ),
      ])
      .describe(
        "PREP-29. The agent's plan, written only by Home. A task's state is the agent's claim.",
      )
      .optional(),
    /**PREP-29. The last run of the project's own tests by the hub. at and tree say when and on what; a stamp without them is older.*/
    tests: z
      .union([
        z
          .object({
            exit: z.number().int(),
            summary: z.string().max(200),
            command: z.string().max(500),
            at: z.string().datetime({ offset: true }).optional(),
            tree: z.string().min(1).max(100).optional(),
          })
          .strict()
          .describe(
            "PREP-29. The last run of the project's own tests by the hub. at and tree say when and on what; a stamp without them is older.",
          ),
        z
          .null()
          .describe(
            "PREP-29. The last run of the project's own tests by the hub. at and tree say when and on what; a stamp without them is older.",
          ),
      ])
      .describe(
        "PREP-29. The last run of the project's own tests by the hub. at and tree say when and on what; a stamp without them is older.",
      )
      .optional(),
    created_at: z.string().datetime({ offset: true }),
    last_activity_at: z.string().datetime({ offset: true }),
    deleted_at: z
      .union([z.string().datetime({ offset: true }), z.null()])
      .optional(),
    trash_until: z
      .union([z.string().datetime({ offset: true }), z.null()])
      .optional(),
    provenance: z.string().min(1),
    /**Hybrid logical clock: wall_ms:counter:node.*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock: wall_ms:counter:node."),
    /**PHASE2-STREAM. Who does the work. Fixed for the life of the session; absent means local. Outside workers run the person's own signed-in program; the API worker uses a key the person enters, paid per token.*/
    worker: z
      .enum(["local", "claude-code", "codex", "claude-api"])
      .describe(
        "PHASE2-STREAM. Who does the work. Fixed for the life of the session; absent means local. Outside workers run the person's own signed-in program; the API worker uses a key the person enters, paid per token.",
      )
      .optional(),
    /**The model the person picked for an outside worker. Changeable between turns. Not the local `model_id`, which stays provenance only.*/
    model: z
      .string()
      .regex(new RegExp("^[A-Za-z0-9][A-Za-z0-9._:/-]*$"))
      .min(1)
      .max(200)
      .describe(
        "The model the person picked for an outside worker. Changeable between turns. Not the local `model_id`, which stays provenance only.",
      )
      .optional(),
    /**Reasoning effort the person picked for the worker. Changeable between turns.*/
    effort: z
      .enum(["low", "medium", "high", "xhigh", "max"])
      .describe(
        "Reasoning effort the person picked for the worker. Changeable between turns.",
      )
      .optional(),
    /**PHASE2-STREAM. Set on a sub-session: the session that started it. Absent or null on a top-level session. A child's state shows on the parent's card and its usage rolls up to the parent.*/
    parent: z
      .union([
        z
          .object({
            session_id: z.string().regex(new RegExp("^csess-[a-z0-9]{6,}$")),
            /**delegate: a sub-session the parent started for part of the work. helper: a worker's native sub-agent shown as a child. review: a read-only check of the parent's changes.*/
            kind: z
              .enum(["delegate", "helper", "review"])
              .describe(
                "delegate: a sub-session the parent started for part of the work. helper: a worker's native sub-agent shown as a child. review: a read-only check of the parent's changes.",
              ),
          })
          .strict()
          .describe(
            "PHASE2-STREAM. Set on a sub-session: the session that started it. Absent or null on a top-level session. A child's state shows on the parent's card and its usage rolls up to the parent.",
          ),
        z
          .null()
          .describe(
            "PHASE2-STREAM. Set on a sub-session: the session that started it. Absent or null on a top-level session. A child's state shows on the parent's card and its usage rolls up to the parent.",
          ),
      ])
      .describe(
        "PHASE2-STREAM. Set on a sub-session: the session that started it. Absent or null on a top-level session. A child's state shows on the parent's card and its usage rolls up to the parent.",
      )
      .optional(),
  })
  .strict()
  .describe(
    "CODE-SPEC-01 and CODE-TIER-01 (Home docs/design/local-coding-2026-10-17.md section 4.2, code-session-tiers-2026-11-21.md section 3.1). One Code app session, person scope and owner only. `tier` is the person's stored choice and holds across turns and restarts; each turn still clamps it to what the person may run, and Home writes the corrected value back. `model_id` is provenance, never a choice: Home writes the model that answered the last turn from the Stack's reply and never maps a tier to a model. The transcript is the session's message list in the chat message-part shape and is stored like a conversation, not in this record.",
  );
export type CodingSession = z.infer<typeof CodingSession>;
