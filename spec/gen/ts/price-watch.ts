// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/price-watch.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**PRICEWATCH-01 (Home). A page one person asked the hub to check for a price at or below their number. Person scope. The price is what the page states in its machine-readable marks; comparing it is arithmetic. Nothing is ever bought.*/
export const PriceWatch = z
  .object({
    id: z.string().regex(new RegExp("^pwatch-[a-z0-9]{6,}$")),
    person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
    url: z.string().url().max(2048),
    label: z.string().min(1).max(120).optional(),
    /**Tell the person when the stated price is this or less.*/
    below: z
      .number()
      .gt(0)
      .describe("Tell the person when the stated price is this or less."),
    /**What the page stated at the first check; a later different currency is a failed check, never a match.*/
    currency: z
      .union([
        z
          .string()
          .regex(new RegExp("^[A-Z]{3}$"))
          .describe(
            "What the page stated at the first check; a later different currency is a failed check, never a match.",
          ),
        z
          .null()
          .describe(
            "What the page stated at the first check; a later different currency is a failed check, never a match.",
          ),
      ])
      .describe(
        "What the page stated at the first check; a later different currency is a failed check, never a match.",
      )
      .optional(),
    /**confirming: the person has not yet accepted the first price read. stuck: three checks in a row failed.*/
    status: z
      .enum(["confirming", "watching", "reached", "stuck"])
      .describe(
        "confirming: the person has not yet accepted the first price read. stuck: three checks in a row failed.",
      ),
    failures: z.number().int().gte(0),
    observations: z
      .array(
        z
          .object({
            at: z.string().datetime({ offset: true }),
            price: z.number().gt(0).optional(),
            error: z.string().max(120).optional(),
          })
          .strict(),
      )
      .max(30),
    created_at: z.string().datetime({ offset: true }),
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
    "PRICEWATCH-01 (Home). A page one person asked the hub to check for a price at or below their number. Person scope. The price is what the page states in its machine-readable marks; comparing it is arithmetic. Nothing is ever bought.",
  );
export type PriceWatch = z.infer<typeof PriceWatch>;
