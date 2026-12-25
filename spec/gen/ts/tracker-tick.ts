// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/tracker-tick.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**Who ticked a tracker row cell, and when. Append-only history: a tick is never edited or deleted, and an untick is another TrackerTick with the cleared value (false for a checkbox). The current value of a cell is the tick with the latest clock.hlc. person_id is the signed-in person on the hub's session, never a value the request body supplies; the hub sets it. Carries the standard id, provenance and clock stamp from first boot.*/
export const TrackerTick = z
  .object({
    /**Stable id, never reused.*/
    id: z
      .string()
      .regex(new RegExp("^tick-[a-z0-9]{6,}$"))
      .describe("Stable id, never reused."),
    /**The tracker row the cell belongs to.*/
    row_id: z.string().min(1).describe("The tracker row the cell belongs to."),
    /**The tracker column the cell belongs to.*/
    column_id: z
      .string()
      .min(1)
      .describe("The tracker column the cell belongs to."),
    /**What the cell holds after this tick: true or false for a checkbox, a number for a count, short text for a choice. Never null; clearing a cell is a tick with false, 0 or an empty string.*/
    value: z
      .union([
        z
          .boolean()
          .describe(
            "What the cell holds after this tick: true or false for a checkbox, a number for a count, short text for a choice. Never null; clearing a cell is a tick with false, 0 or an empty string.",
          ),
        z
          .number()
          .describe(
            "What the cell holds after this tick: true or false for a checkbox, a number for a count, short text for a choice. Never null; clearing a cell is a tick with false, 0 or an empty string.",
          ),
        z
          .string()
          .max(200)
          .describe(
            "What the cell holds after this tick: true or false for a checkbox, a number for a count, short text for a choice. Never null; clearing a cell is a tick with false, 0 or an empty string.",
          ),
      ])
      .describe(
        "What the cell holds after this tick: true or false for a checkbox, a number for a count, short text for a choice. Never null; clearing a cell is a tick with false, 0 or an empty string.",
      ),
    /**Who ticked it. Set by the hub from the session.*/
    person_id: z
      .string()
      .regex(new RegExp("^person-[a-z0-9]{6,}$"))
      .describe("Who ticked it. Set by the hub from the session."),
    provenance: z
      .object({
        source_kind: z.enum(["session", "imported", "automation"]),
        engine: z.string().min(1),
      })
      .strict(),
    clock: z
      .object({
        created_at: z.string().datetime({ offset: true }),
        updated_at: z.string().datetime({ offset: true }),
        /**Hybrid logical clock: wall_ms:counter:node.*/
        hlc: z
          .string()
          .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
          .describe("Hybrid logical clock: wall_ms:counter:node."),
      })
      .strict(),
  })
  .strict()
  .describe(
    "Who ticked a tracker row cell, and when. Append-only history: a tick is never edited or deleted, and an untick is another TrackerTick with the cleared value (false for a checkbox). The current value of a cell is the tick with the latest clock.hlc. person_id is the signed-in person on the hub's session, never a value the request body supplies; the hub sets it. Carries the standard id, provenance and clock stamp from first boot.",
  );
export type TrackerTick = z.infer<typeof TrackerTick>;
