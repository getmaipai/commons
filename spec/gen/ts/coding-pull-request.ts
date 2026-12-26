// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/coding-pull-request.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**CODE-PR-01 (Home docs/design/code-pr-ci-loop-2026-12-25.md section 3.1). The one place a coding chat's pull request on the person's own git host lives: the pull request number and link, its state, the head commit, and the summary of its checks as the host reports them. Person scope, owner only, like the session it belongs to. A session with a worktree stores it against the worktree; an older hosted-repo session stores it against the session. `checks` is the same shape as `CodingSession.pull_request.checks`. No token or secret is ever in this record; the connection holds it.*/
export const CodingPullRequest = z
  .object({
    id: z.string().regex(new RegExp("^cpr-[a-z0-9]{6,}$")),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    session_id: z.string().regex(new RegExp("^csess-[a-z0-9]{6,}$")).optional(),
    /**The coding worktree the branch lives in, when the session has one.*/
    worktree_id: z
      .string()
      .regex(new RegExp("^cwt-[a-z0-9]{6,}$"))
      .describe(
        "The coding worktree the branch lives in, when the session has one.",
      )
      .optional(),
    connection_id: z.string().regex(new RegExp("^gitc-[a-z0-9]{6,}$")),
    host_kind: z.enum(["github", "gitea"]),
    number: z.number().int().gte(1),
    url: z.string().url(),
    draft: z.boolean(),
    state: z.enum(["open", "merged", "closed"]),
    head_sha: z.string().regex(new RegExp("^[0-9a-f]{7,64}$")),
    checks: z
      .object({
        state: z.enum(["none", "pending", "passing", "failing", "unknown"]),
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
      .strict(),
    fix_attempts: z.number().int().gte(0),
    created_at: z.string().datetime({ offset: true }),
    provenance: z.string().min(1),
    /**Hybrid logical clock: wall_ms:counter:node.*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock: wall_ms:counter:node."),
  })
  .strict()
  .describe(
    "CODE-PR-01 (Home docs/design/code-pr-ci-loop-2026-12-25.md section 3.1). The one place a coding chat's pull request on the person's own git host lives: the pull request number and link, its state, the head commit, and the summary of its checks as the host reports them. Person scope, owner only, like the session it belongs to. A session with a worktree stores it against the worktree; an older hosted-repo session stores it against the session. `checks` is the same shape as `CodingSession.pull_request.checks`. No token or secret is ever in this record; the connection holds it.",
  );
export type CodingPullRequest = z.infer<typeof CodingPullRequest>;
