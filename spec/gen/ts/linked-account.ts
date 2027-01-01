// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/linked-account.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**ACCT-SPEC-01. A person's link to an external account (mail, calendar, or video). The app password or refresh token is a write-only secret held by Home, never on the wire or in this record. No field may hold a secret.*/
export const LinkedAccount = z
  .object({
    id: z.string().regex(new RegExp("^acct-[a-z0-9]{6,}$")),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    provider: z.string().regex(new RegExp("^[a-z0-9][a-z0-9-]{1,40}$")),
    /**The address or login name at the provider.*/
    account: z
      .string()
      .min(1)
      .max(254)
      .describe("The address or login name at the provider."),
    label: z.string().min(1).max(60).optional(),
    auth: z.enum(["password", "oauth"]),
    verbs: z
      .array(
        z.enum([
          "mail_read",
          "mail_send",
          "calendar_read",
          "calendar_write",
          "video_read",
          "video_write",
        ]),
      )
      .min(1)
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      ),
    granted_scopes: z
      .array(z.string())
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .default([]),
    status: z.enum(["active", "failing", "expired", "revoked"]),
    expires_at: z
      .union([z.string().datetime({ offset: true }), z.null()])
      .optional(),
    last_checked_at: z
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
    "ACCT-SPEC-01. A person's link to an external account (mail, calendar, or video). The app password or refresh token is a write-only secret held by Home, never on the wire or in this record. No field may hold a secret.",
  );
export type LinkedAccount = z.infer<typeof LinkedAccount>;
