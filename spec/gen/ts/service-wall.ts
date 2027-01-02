// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/service-wall.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

export const ServiceWall = z
  .object({
    id: z.string().regex(new RegExp("^wall-[a-z0-9]{6,}$")),
    service_id: z.string().min(1),
    exit_id: z.string().min(1),
    signal: z.enum([
      "http_429",
      "captcha",
      "bot_check",
      "sign_in_wall",
      "http_403_fresh_address",
      "three_failures_in_a_row",
    ]),
    since: z.string().datetime({ offset: true }),
    until: z.string().datetime({ offset: true }),
    created_at: z.string().datetime({ offset: true }),
    hlc: z.string().regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$")),
    provenance: z.string().min(1),
    share_used: z.number().gte(0).lte(1).optional(),
    health: z.number().gte(0).lte(1).optional(),
  })
  .strict();
export type ServiceWall = z.infer<typeof ServiceWall>;
