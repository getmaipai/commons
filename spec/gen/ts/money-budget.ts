// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/money-budget.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**One person's monthly limit for one category, kept on the hub only. No bank connection feeds it.*/
export const MoneyBudget = z
  .object({
    /**Stable id, never reused.*/
    id: z
      .string()
      .regex(new RegExp("^budget-[a-z0-9-]{6,}$"))
      .describe("Stable id, never reused."),
    /**Whose money this is. Never shared with another person.*/
    person: z
      .string()
      .regex(new RegExp("^person-[a-z0-9]{6,}$"))
      .describe("Whose money this is. Never shared with another person."),
    category: z.string().min(1).max(40),
    /**ISO 4217 code.*/
    currency: z
      .string()
      .regex(new RegExp("^[A-Z]{3}$"))
      .describe("ISO 4217 code."),
    /**The monthly limit in whole cents.*/
    monthly_cents: z
      .number()
      .int()
      .gte(1)
      .describe("The monthly limit in whole cents."),
    updated_at: z.string().datetime({ offset: true }),
    /**How the record was made, for example chat.*/
    provenance: z
      .string()
      .min(1)
      .max(40)
      .describe("How the record was made, for example chat."),
    created_at: z.string().datetime({ offset: true }),
    /**A tombstone, not a removal.*/
    deleted_at: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe("A tombstone, not a removal."),
        z.null().describe("A tombstone, not a removal."),
      ])
      .describe("A tombstone, not a removal.")
      .default(null),
    /**Hybrid logical clock.*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock."),
  })
  .strict()
  .describe(
    "One person's monthly limit for one category, kept on the hub only. No bank connection feeds it.",
  );
export type MoneyBudget = z.infer<typeof MoneyBudget>;
