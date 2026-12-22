// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/plate-record.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**RECOG-06: one license plate the household's cameras have read, with its label and visit count (Home rule I20). The text is stored encrypted by the hub and never logged; an admin can see and forget every record; a child or teen never sees one. A plate with no label is kept at most 30 days after it was last seen. No picture, crop or face field lives on this record.*/
export const PlateRecord = z
  .object({
    /**Stable id, never reused, even after deleted_at is set.*/
    id: z
      .string()
      .regex(new RegExp("^plate-[a-z0-9]{6,}$"))
      .describe("Stable id, never reused, even after deleted_at is set."),
    /**The plate as read, normalized: capital letters and digits only, no spaces or dashes.*/
    text: z
      .string()
      .regex(new RegExp("^[A-Z0-9]{2,10}$"))
      .describe(
        "The plate as read, normalized: capital letters and digits only, no spaces or dashes.",
      ),
    /**What an admin calls this vehicle, such as Grandpa's truck. Null until someone labels it.*/
    label: z
      .union([
        z
          .string()
          .min(1)
          .max(60)
          .describe(
            "What an admin calls this vehicle, such as Grandpa's truck. Null until someone labels it.",
          ),
        z
          .null()
          .describe(
            "What an admin calls this vehicle, such as Grandpa's truck. Null until someone labels it.",
          ),
      ])
      .describe(
        "What an admin calls this vehicle, such as Grandpa's truck. Null until someone labels it.",
      )
      .optional(),
    /**The household person this vehicle belongs to, when an admin says so.*/
    owner_id: z
      .union([
        z
          .string()
          .regex(new RegExp("^person-[a-z0-9-]+$"))
          .describe(
            "The household person this vehicle belongs to, when an admin says so.",
          ),
        z
          .null()
          .describe(
            "The household person this vehicle belongs to, when an admin says so.",
          ),
      ])
      .describe(
        "The household person this vehicle belongs to, when an admin says so.",
      )
      .optional(),
    /**household: one of the household's own vehicles. visitor: a known guest. service: a delivery or trade vehicle. unknown: not yet labeled.*/
    kind: z
      .enum(["household", "visitor", "service", "unknown"])
      .describe(
        "household: one of the household's own vehicles. visitor: a known guest. service: a delivery or trade vehicle. unknown: not yet labeled.",
      ),
    first_seen: z.string().datetime({ offset: true }),
    last_seen: z.string().datetime({ offset: true }),
    /**Separate arrivals counted, not frames: one camera event is one visit.*/
    visits: z
      .number()
      .int()
      .gte(1)
      .describe(
        "Separate arrivals counted, not frames: one camera event is one visit.",
      ),
    /**Where this record came from: the source that first read it and when.*/
    provenance: z
      .object({
        /**A PerceptionSource id, such as a Frigate camera's source, or an admin's manual entry.*/
        source: z
          .string()
          .min(1)
          .describe(
            "A PerceptionSource id, such as a Frigate camera's source, or an admin's manual entry.",
          ),
        at: z.string().datetime({ offset: true }),
      })
      .strict()
      .describe(
        "Where this record came from: the source that first read it and when.",
      ),
    created_at: z.string().datetime({ offset: true }),
    updated_at: z.string().datetime({ offset: true }),
    deleted_at: z
      .union([z.string().datetime({ offset: true }), z.null()])
      .optional(),
    hlc: z.string().regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$")),
  })
  .strict()
  .describe(
    "RECOG-06: one license plate the household's cameras have read, with its label and visit count (Home rule I20). The text is stored encrypted by the hub and never logged; an admin can see and forget every record; a child or teen never sees one. A plate with no label is kept at most 30 days after it was last seen. No picture, crop or face field lives on this record.",
  );
export type PlateRecord = z.infer<typeof PlateRecord>;
