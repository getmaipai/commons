// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/coding-credential.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**PHASE2-ACCOUNTS. Metadata about one account a person set up for a Code agent: an API key they entered, or the sign-in of a program on their computer. Never the secret: the key is stored encrypted outside this record and a login token is kept by the program itself. `hint` is the public prefix and length only. One per person and provider.*/
export const CodingCredential = z
  .object({
    id: z.string().regex(new RegExp("^ccred-[a-z0-9]{6,}$")),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    kind: z.enum(["api-key", "cli-login"]),
    /**For example anthropic, openai, claude_code or codex.*/
    provider: z
      .string()
      .regex(new RegExp("^[a-z0-9_]+$"))
      .min(1)
      .max(40)
      .describe("For example anthropic, openai, claude_code or codex."),
    state: z.enum(["ready", "not_set_up", "not_installed", "not_checked"]),
    /**Public prefix and length of an API key, for example sk-ant-... (108). Absent for a cli-login.*/
    hint: z
      .string()
      .max(40)
      .describe(
        "Public prefix and length of an API key, for example sk-ant-... (108). Absent for a cli-login.",
      )
      .optional(),
    created_at: z.string().datetime({ offset: true }),
    updated_at: z.string().datetime({ offset: true }),
    provenance: z.string().min(1),
    /**Hybrid logical clock: wall_ms:counter:node.*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock: wall_ms:counter:node."),
  })
  .strict()
  .describe(
    "PHASE2-ACCOUNTS. Metadata about one account a person set up for a Code agent: an API key they entered, or the sign-in of a program on their computer. Never the secret: the key is stored encrypted outside this record and a login token is kept by the program itself. `hint` is the public prefix and length only. One per person and provider.",
  );
export type CodingCredential = z.infer<typeof CodingCredential>;
