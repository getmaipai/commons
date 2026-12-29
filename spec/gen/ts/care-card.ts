// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/care-card.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**The emergency and allergy card for one person or pet entity. Every value is typed by a person, never filled from memory or a model. Hub only, stored encrypted, never logged. Private to the person (or, for a child or a pet, the adults who manage it) until `shared` is true.*/
export const CareCard = z
  .object({
    id: z.string().regex(new RegExp("^card-[a-z0-9]{6,}$")),
    /**A person or pet entity. One live card per entity.*/
    entity_id: z
      .string()
      .regex(new RegExp("^ent-[a-z0-9]{6,}$"))
      .describe("A person or pet entity. One live card per entity."),
    /**Everyone signed in to the household may read it.*/
    shared: z
      .boolean()
      .describe("Everyone signed in to the household may read it.")
      .default(false),
    /**What this person or pet is allergic to.*/
    allergies: z
      .array(z.string().min(1).max(200))
      .max(50)
      .describe("What this person or pet is allergic to.")
      .default([]),
    /**Medical conditions.*/
    conditions: z
      .array(z.string().min(1).max(200))
      .max(50)
      .describe("Medical conditions.")
      .default([]),
    /**Medicines, with the dose if wanted.*/
    medicines: z
      .array(z.string().min(1).max(200))
      .max(50)
      .describe("Medicines, with the dose if wanted.")
      .default([]),
    /**Who to call.*/
    contacts: z
      .array(
        z
          .object({
            name: z.string().min(1).max(200),
            phone: z.string().min(1).max(60),
            relation: z.union([z.string().max(100), z.null()]).default(null),
          })
          .strict(),
      )
      .max(20)
      .describe("Who to call.")
      .default([]),
    /**Doctor or vet.*/
    clinician: z
      .union([
        z
          .object({
            name: z.string().min(1).max(200),
            phone: z.union([z.string().max(60), z.null()]),
          })
          .strict()
          .describe("Doctor or vet."),
        z.null().describe("Doctor or vet."),
      ])
      .describe("Doctor or vet.")
      .default(null),
    notes: z.union([z.string().max(2000), z.null()]).default(null),
    source: z.enum(["hub", "local"]),
    created_at: z.string().datetime({ offset: true }),
    updated_at: z.string().datetime({ offset: true }),
    deleted_at: z
      .union([z.string().datetime({ offset: true }), z.null()])
      .default(null),
    hlc: z.string().regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$")),
  })
  .strict()
  .describe(
    "The emergency and allergy card for one person or pet entity. Every value is typed by a person, never filled from memory or a model. Hub only, stored encrypted, never logged. Private to the person (or, for a child or a pet, the adults who manage it) until `shared` is true.",
  );
export type CareCard = z.infer<typeof CareCard>;
