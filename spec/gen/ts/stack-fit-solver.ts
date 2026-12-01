// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/stack-fit-solver.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**Response of POST /stack/v1/fit-solver/preview: what runs where for the ticked features, with every external card attached (full) and with them removed (guaranteed). Docs: stack/docs/plans/fit-solver-2026-11-30.md.*/
export const StackFitSolver = z
  .object({
    /**The features the plan was made for.*/
    features: z
      .array(z.string())
      .describe("The features the plan was made for."),
    /**What keeps running with every external card unplugged.*/
    guaranteed: z
      .object({
        /**False when a critical feature has no place even on its smallest model.*/
        ok: z
          .boolean()
          .describe(
            "False when a critical feature has no place even on its smallest model.",
          ),
        placements: z.array(
          z
            .object({
              feature: z.string(),
              role: z.string(),
              model: z.string(),
              label: z.string(),
              device_id: z.string(),
              bytes: z.number().gte(0),
              state: z.enum(["resident", "onDemand"]),
              /**What the person asked for under Run on; auto when nothing.*/
              run_on: z
                .string()
                .describe(
                  "What the person asked for under Run on; auto when nothing.",
                )
                .optional(),
            })
            .strict(),
        ),
        unavailable: z.array(
          z.object({ feature: z.string(), reason: z.string() }).strict(),
        ),
        shortfalls: z.array(
          z
            .object({
              feature: z.string(),
              needed_bytes: z.number().gte(0),
              best_free_bytes: z.number().gte(0),
              reason: z.string(),
            })
            .strict(),
        ),
        devices: z.array(
          z
            .object({
              id: z.string(),
              name: z.string(),
              kind: z.enum(["internal", "external", "cpu"]),
              usable_bytes: z.number().gte(0),
              reserve_bytes: z.number().gte(0),
              free_bytes: z.number(),
              segments: z.array(
                z
                  .object({
                    feature: z.string(),
                    label: z.string(),
                    bytes: z.number().gte(0),
                    state: z.enum(["resident", "onDemand"]),
                    /**The model file's own size when known; the rest of bytes is context and buffers.*/
                    weights_bytes: z
                      .union([
                        z
                          .number()
                          .gte(0)
                          .describe(
                            "The model file's own size when known; the rest of bytes is context and buffers.",
                          ),
                        z
                          .null()
                          .describe(
                            "The model file's own size when known; the rest of bytes is context and buffers.",
                          ),
                      ])
                      .describe(
                        "The model file's own size when known; the rest of bytes is context and buffers.",
                      ),
                    /**True when bytes is a measured running peak, false when estimated.*/
                    measured: z
                      .boolean()
                      .describe(
                        "True when bytes is a measured running peak, false when estimated.",
                      ),
                  })
                  .strict(),
              ),
            })
            .strict(),
        ),
        totals: z
          .object({
            usable_bytes: z.number().gte(0),
            used_bytes: z.number().gte(0),
            reserved_bytes: z.number().gte(0),
            free_bytes: z.number(),
          })
          .strict(),
      })
      .strict()
      .describe("What keeps running with every external card unplugged."),
    /**What runs with everything plugged in.*/
    full: z
      .object({
        /**False when a critical feature has no place even on its smallest model.*/
        ok: z
          .boolean()
          .describe(
            "False when a critical feature has no place even on its smallest model.",
          ),
        placements: z.array(
          z
            .object({
              feature: z.string(),
              role: z.string(),
              model: z.string(),
              label: z.string(),
              device_id: z.string(),
              bytes: z.number().gte(0),
              state: z.enum(["resident", "onDemand"]),
              /**What the person asked for under Run on; auto when nothing.*/
              run_on: z
                .string()
                .describe(
                  "What the person asked for under Run on; auto when nothing.",
                )
                .optional(),
            })
            .strict(),
        ),
        unavailable: z.array(
          z.object({ feature: z.string(), reason: z.string() }).strict(),
        ),
        shortfalls: z.array(
          z
            .object({
              feature: z.string(),
              needed_bytes: z.number().gte(0),
              best_free_bytes: z.number().gte(0),
              reason: z.string(),
            })
            .strict(),
        ),
        devices: z.array(
          z
            .object({
              id: z.string(),
              name: z.string(),
              kind: z.enum(["internal", "external", "cpu"]),
              usable_bytes: z.number().gte(0),
              reserve_bytes: z.number().gte(0),
              free_bytes: z.number(),
              segments: z.array(
                z
                  .object({
                    feature: z.string(),
                    label: z.string(),
                    bytes: z.number().gte(0),
                    state: z.enum(["resident", "onDemand"]),
                    /**The model file's own size when known; the rest of bytes is context and buffers.*/
                    weights_bytes: z
                      .union([
                        z
                          .number()
                          .gte(0)
                          .describe(
                            "The model file's own size when known; the rest of bytes is context and buffers.",
                          ),
                        z
                          .null()
                          .describe(
                            "The model file's own size when known; the rest of bytes is context and buffers.",
                          ),
                      ])
                      .describe(
                        "The model file's own size when known; the rest of bytes is context and buffers.",
                      ),
                    /**True when bytes is a measured running peak, false when estimated.*/
                    measured: z
                      .boolean()
                      .describe(
                        "True when bytes is a measured running peak, false when estimated.",
                      ),
                  })
                  .strict(),
              ),
            })
            .strict(),
        ),
        totals: z
          .object({
            usable_bytes: z.number().gte(0),
            used_bytes: z.number().gte(0),
            reserved_bytes: z.number().gte(0),
            free_bytes: z.number(),
          })
          .strict(),
      })
      .strict()
      .describe("What runs with everything plugged in."),
    reasons: z.array(z.string()),
    devices_seen: z.array(
      z
        .object({
          id: z.string(),
          name: z.string(),
          kind: z.string(),
          volatile: z.boolean(),
        })
        .strict(),
    ),
    /**Each feature's Run on choice, the choices this computer offers, and why a choice could not be kept. Docs: stack/docs/plans/run-on-pin-2026-12-01.md.*/
    run_on: z
      .array(
        z
          .object({
            feature: z.string(),
            role: z.string(),
            label: z.string(),
            /**auto, internal, external, cpu, or device:<id> for one named card.*/
            value: z
              .string()
              .describe(
                "auto, internal, external, cpu, or device:<id> for one named card.",
              ),
            /**Automatic first.*/
            options: z
              .array(
                z
                  .object({
                    /**auto, internal, external, cpu, or device:<id> for one named card.*/
                    value: z
                      .string()
                      .describe(
                        "auto, internal, external, cpu, or device:<id> for one named card.",
                      ),
                    label: z.string(),
                  })
                  .strict(),
              )
              .describe("Automatic first."),
            /**Set when the choice could not be kept.*/
            unmet: z
              .union([
                z.null(),
                z
                  .object({
                    got_device_id: z.union([z.string(), z.null()]),
                    reason: z.string(),
                  })
                  .strict(),
              ])
              .describe("Set when the choice could not be kept."),
            acknowledged: z.boolean(),
            /**A critical feature pinned external stops when the card is unplugged.*/
            critical: z
              .boolean()
              .describe(
                "A critical feature pinned external stops when the card is unplugged.",
              ),
          })
          .strict(),
      )
      .describe(
        "Each feature's Run on choice, the choices this computer offers, and why a choice could not be kept. Docs: stack/docs/plans/run-on-pin-2026-12-01.md.",
      )
      .optional(),
  })
  .strict()
  .describe(
    "Response of POST /stack/v1/fit-solver/preview: what runs where for the ticked features, with every external card attached (full) and with them removed (guaranteed). Docs: stack/docs/plans/fit-solver-2026-11-30.md.",
  );
export type StackFitSolver = z.infer<typeof StackFitSolver>;
