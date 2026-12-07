// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/provider-preset.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**ACCT-SPEC-01. A known mail or calendar provider's connection defaults so setup can prefill hosts, verbs and quirks. No field holds a secret; the app password or refresh token stays a write-only secret held by Home.*/
export const ProviderPreset = z
  .object({
    id: z.string().regex(new RegExp("^[a-z0-9][a-z0-9-]{1,40}$")),
    name: z.string(),
    sign_in: z.enum(["app_password", "oauth_google", "oauth_microsoft"]),
    hosts: z
      .object({
        imap: z
          .object({
            host: z.string().min(1),
            port: z.number().int().gte(1).lte(65535),
            tls: z.enum(["implicit", "starttls"]),
          })
          .strict()
          .optional(),
        smtp: z
          .object({
            host: z.string().min(1),
            port: z.number().int().gte(1).lte(65535),
            tls: z.enum(["implicit", "starttls"]),
          })
          .strict()
          .optional(),
        caldav: z
          .object({
            host: z.string().min(1),
            port: z.number().int().gte(1).lte(65535),
            tls: z.enum(["implicit", "starttls"]),
          })
          .strict()
          .optional(),
      })
      .strict(),
    verbs: z
      .array(
        z.enum(["mail_read", "mail_send", "calendar_read", "calendar_write"]),
      )
      .min(1)
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      ),
    scopes: z.array(z.string()).optional(),
    quirks: z
      .object({
        smtp_saves_sent: z.boolean().optional(),
        app_password_only: z.boolean().optional(),
        revoked_on_password_change: z.boolean().optional(),
      })
      .strict()
      .optional(),
    steps_url: z.string().url().optional(),
  })
  .strict()
  .describe(
    "ACCT-SPEC-01. A known mail or calendar provider's connection defaults so setup can prefill hosts, verbs and quirks. No field holds a secret; the app password or refresh token stays a write-only secret held by Home.",
  );
export type ProviderPreset = z.infer<typeof ProviderPreset>;
