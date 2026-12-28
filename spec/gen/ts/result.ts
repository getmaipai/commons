// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/result.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**What a package's handle() (or a recipe's interpreted run) returns. See platform plan 4.9.*/
export const PluginResult = z
  .object({
    reply: z
      .object({
        text: z.string(),
        speech: z.string().optional(),
        /**BCP-47 tag of the language the reply's text and speech are written in ("es", "es-MX"). Optional; absent means the household's own language. The hub speaks the reply with an installed voice for this language, and says so plainly when none is installed (getmaipai/home#58).*/
        language: z
          .string()
          .regex(new RegExp("^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$"))
          .describe(
            'BCP-47 tag of the language the reply\'s text and speech are written in ("es", "es-MX"). Optional; absent means the household\'s own language. The hub speaks the reply with an installed voice for this language, and says so plainly when none is installed (getmaipai/home#58).',
          )
          .optional(),
      })
      .strict()
      .optional(),
    data: z.any().optional(),
    synthesis_hint: z.string().optional(),
    actions: z.array(z.record(z.string(), z.any())).default([]),
    directive: z.record(z.string(), z.any()).optional(),
    confirm: z
      .object({
        prompt: z.string().optional(),
        on_confirm: z.record(z.string(), z.any()).optional(),
      })
      .strict()
      .optional(),
    /**Lets a deterministic follow-up match without a model (4.5).*/
    ask: z
      .object({
        prompt: z.string().max(300).optional(),
        expects: z.string().optional(),
        min_band: z.enum(["child", "teen", "adult"]).optional(),
        fields: z
          .array(
            z
              .object({
                name: z.string().regex(new RegExp("^[a-z][a-z0-9_]*$")),
                label: z.string().min(1).max(80),
                kind: z.enum([
                  "text",
                  "number",
                  "date_time",
                  "choice",
                  "yes_no",
                ]),
                required: z.boolean(),
                placeholder: z.string().optional(),
                min: z.number().optional(),
                max: z.number().optional(),
                max_length: z.literal(500).optional(),
                options: z
                  .array(z.string().min(1).max(80))
                  .min(2)
                  .max(8)
                  .optional(),
              })
              .strict(),
          )
          .min(1)
          .max(4)
          .optional(),
      })
      .strict()
      .superRefine((value, ctx) => {
        if (value.fields !== undefined && value.min_band === undefined) {
          ctx.addIssue({
            code: "custom",
            message: "min_band is required when fields is present",
            path: ["min_band"],
          });
        }
      })
      .describe("Lets a deterministic follow-up match without a model (4.5).")
      .optional(),
    end_conversation: z.boolean().optional(),
    article: z.record(z.string(), z.any()).optional(),
    /**GENUI-01: typed answer blocks this call returns, in display order. Optional and additive. The hub validates each one, applies the output floor, drops an invalid one, and streams the rest as `block` events. A package may only return kinds its manifest lists in `returns_blocks`.*/
    blocks: z
      .array(
        z
          .any()
          .superRefine((x, ctx) => {
            const schemas = [
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("spec_sheet"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      title: z.string(),
                      subtitle: z.string().optional(),
                      rows: z.array(
                        z
                          .object({
                            label: z.string(),
                            value: z.string(),
                            emphasis: z.boolean().optional(),
                          })
                          .strict(),
                      ),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("data_table"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      columns: z.array(
                        z
                          .object({
                            /**The key of this column's value in each row.*/
                            id: z
                              .string()
                              .min(1)
                              .describe(
                                "The key of this column's value in each row.",
                              ),
                            header: z.string(),
                            align: z.enum(["start", "end"]).optional(),
                            minWidth: z.number().gte(0).optional(),
                            sortable: z.boolean().optional(),
                            format: z
                              .any()
                              .superRefine((x, ctx) => {
                                const schemas = [
                                  z
                                    .object({ kind: z.literal("text") })
                                    .strict(),
                                  z
                                    .object({
                                      kind: z.literal("number"),
                                      decimals: z
                                        .number()
                                        .int()
                                        .gte(0)
                                        .lte(20)
                                        .optional(),
                                      compact: z.boolean().optional(),
                                      unit: z.string().optional(),
                                    })
                                    .strict(),
                                  z
                                    .object({
                                      kind: z.literal("currency"),
                                      currency: z
                                        .string()
                                        .regex(new RegExp("^[A-Z]{3}$")),
                                      decimals: z
                                        .number()
                                        .int()
                                        .gte(0)
                                        .lte(20)
                                        .optional(),
                                      compact: z.boolean().optional(),
                                    })
                                    .strict(),
                                  z
                                    .object({
                                      kind: z.literal("percent"),
                                      decimals: z
                                        .number()
                                        .int()
                                        .gte(0)
                                        .lte(20)
                                        .optional(),
                                      basis: z
                                        .enum(["fraction", "unit"])
                                        .optional(),
                                    })
                                    .strict(),
                                  z
                                    .object({
                                      kind: z.literal("delta"),
                                      decimals: z
                                        .number()
                                        .int()
                                        .gte(0)
                                        .lte(20)
                                        .optional(),
                                      unit: z.string().optional(),
                                      upIsGood: z.boolean().optional(),
                                    })
                                    .strict(),
                                  z
                                    .object({
                                      kind: z.literal("date"),
                                      style: z
                                        .enum(["date", "datetime", "relative"])
                                        .optional(),
                                    })
                                    .strict(),
                                  z
                                    .object({
                                      kind: z.literal("boolean"),
                                      trueLabel: z.string().optional(),
                                      falseLabel: z.string().optional(),
                                    })
                                    .strict(),
                                  z
                                    .object({
                                      kind: z.literal("link"),
                                      hrefKey: z.string().optional(),
                                    })
                                    .strict(),
                                  z
                                    .object({
                                      kind: z.literal("badge"),
                                      tones: z
                                        .record(
                                          z.string(),
                                          z.enum([
                                            "neutral",
                                            "success",
                                            "warning",
                                            "danger",
                                          ]),
                                        )
                                        .optional(),
                                    })
                                    .strict(),
                                  z
                                    .object({
                                      kind: z.literal("list"),
                                      max: z.number().int().gte(1).optional(),
                                    })
                                    .strict(),
                                ];
                                const { errors, failed } = schemas.reduce<{
                                  errors: z.core.$ZodIssue[];
                                  failed: number;
                                }>(
                                  ({ errors, failed }, schema) =>
                                    ((result) =>
                                      result.error
                                        ? {
                                            errors: [
                                              ...errors,
                                              ...result.error.issues,
                                            ],
                                            failed: failed + 1,
                                          }
                                        : { errors, failed })(
                                      schema.safeParse(x),
                                    ),
                                  { errors: [], failed: 0 },
                                );
                                const passed = schemas.length - failed;
                                if (passed !== 1) {
                                  ctx.addIssue(
                                    errors.length
                                      ? {
                                          path: [],
                                          code: "invalid_union",
                                          errors: [errors],
                                          message:
                                            "Invalid input: Should pass single schema. Passed " +
                                            passed,
                                        }
                                      : {
                                          path: [],
                                          code: "custom",
                                          errors: [errors],
                                          message:
                                            "Invalid input: Should pass single schema. Passed " +
                                            passed,
                                        },
                                  );
                                }
                              })
                              .optional(),
                          })
                          .strict(),
                      ),
                      rows: z.array(
                        z.record(
                          z.string(),
                          z
                            .union([
                              z
                                .string()
                                .describe(
                                  "One table cell: plain data, never markup.",
                                ),
                              z
                                .number()
                                .describe(
                                  "One table cell: plain data, never markup.",
                                ),
                              z
                                .boolean()
                                .describe(
                                  "One table cell: plain data, never markup.",
                                ),
                              z
                                .null()
                                .describe(
                                  "One table cell: plain data, never markup.",
                                ),
                            ])
                            .describe(
                              "One table cell: plain data, never markup.",
                            ),
                        ),
                      ),
                      caption: z.string().optional(),
                      sort: z
                        .union([
                          z
                            .object({
                              columnId: z.string().min(1),
                              direction: z.enum(["asc", "desc"]),
                            })
                            .strict(),
                          z.null(),
                        ])
                        .optional(),
                      /**Per-column formats by column id, for a column that carries no `format` of its own.*/
                      formats: z
                        .record(
                          z.string(),
                          z.any().superRefine((x, ctx) => {
                            const schemas = [
                              z.object({ kind: z.literal("text") }).strict(),
                              z
                                .object({
                                  kind: z.literal("number"),
                                  decimals: z
                                    .number()
                                    .int()
                                    .gte(0)
                                    .lte(20)
                                    .optional(),
                                  compact: z.boolean().optional(),
                                  unit: z.string().optional(),
                                })
                                .strict(),
                              z
                                .object({
                                  kind: z.literal("currency"),
                                  currency: z
                                    .string()
                                    .regex(new RegExp("^[A-Z]{3}$")),
                                  decimals: z
                                    .number()
                                    .int()
                                    .gte(0)
                                    .lte(20)
                                    .optional(),
                                  compact: z.boolean().optional(),
                                })
                                .strict(),
                              z
                                .object({
                                  kind: z.literal("percent"),
                                  decimals: z
                                    .number()
                                    .int()
                                    .gte(0)
                                    .lte(20)
                                    .optional(),
                                  basis: z
                                    .enum(["fraction", "unit"])
                                    .optional(),
                                })
                                .strict(),
                              z
                                .object({
                                  kind: z.literal("delta"),
                                  decimals: z
                                    .number()
                                    .int()
                                    .gte(0)
                                    .lte(20)
                                    .optional(),
                                  unit: z.string().optional(),
                                  upIsGood: z.boolean().optional(),
                                })
                                .strict(),
                              z
                                .object({
                                  kind: z.literal("date"),
                                  style: z
                                    .enum(["date", "datetime", "relative"])
                                    .optional(),
                                })
                                .strict(),
                              z
                                .object({
                                  kind: z.literal("boolean"),
                                  trueLabel: z.string().optional(),
                                  falseLabel: z.string().optional(),
                                })
                                .strict(),
                              z
                                .object({
                                  kind: z.literal("link"),
                                  hrefKey: z.string().optional(),
                                })
                                .strict(),
                              z
                                .object({
                                  kind: z.literal("badge"),
                                  tones: z
                                    .record(
                                      z.string(),
                                      z.enum([
                                        "neutral",
                                        "success",
                                        "warning",
                                        "danger",
                                      ]),
                                    )
                                    .optional(),
                                })
                                .strict(),
                              z
                                .object({
                                  kind: z.literal("list"),
                                  max: z.number().int().gte(1).optional(),
                                })
                                .strict(),
                            ];
                            const { errors, failed } = schemas.reduce<{
                              errors: z.core.$ZodIssue[];
                              failed: number;
                            }>(
                              ({ errors, failed }, schema) =>
                                ((result) =>
                                  result.error
                                    ? {
                                        errors: [
                                          ...errors,
                                          ...result.error.issues,
                                        ],
                                        failed: failed + 1,
                                      }
                                    : { errors, failed })(schema.safeParse(x)),
                              { errors: [], failed: 0 },
                            );
                            const passed = schemas.length - failed;
                            if (passed !== 1) {
                              ctx.addIssue(
                                errors.length
                                  ? {
                                      path: [],
                                      code: "invalid_union",
                                      errors: [errors],
                                      message:
                                        "Invalid input: Should pass single schema. Passed " +
                                        passed,
                                    }
                                  : {
                                      path: [],
                                      code: "custom",
                                      errors: [errors],
                                      message:
                                        "Invalid input: Should pass single schema. Passed " +
                                        passed,
                                    },
                              );
                            }
                          }),
                        )
                        .describe(
                          "Per-column formats by column id, for a column that carries no `format` of its own.",
                        )
                        .optional(),
                      emptyLabel: z.string().optional(),
                      locale: z.string().min(1).optional(),
                      /**Epoch milliseconds that relative dates are measured from, so every client renders the same words.*/
                      relativeTo: z
                        .number()
                        .describe(
                          "Epoch milliseconds that relative dates are measured from, so every client renders the same words.",
                        )
                        .optional(),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("chart"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      label: z.string(),
                      value: z.string(),
                      delta: z.string().optional(),
                      points: z.array(z.number()).min(1).max(500),
                      variant: z.enum(["area", "line", "bars"]).optional(),
                      trend: z.enum(["up", "down", "flat"]).optional(),
                      upIsGood: z.boolean().optional(),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("timeline"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      events: z.array(
                        z
                          .object({
                            id: z.string().min(1),
                            when: z.enum(["past", "now", "future"]),
                            time: z.string(),
                            title: z.string(),
                            detail: z.string().optional(),
                          })
                          .strict(),
                      ),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("todo_list"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      items: z.array(
                        z
                          .object({
                            id: z.string().min(1),
                            text: z.string(),
                            status: z.enum([
                              "pending",
                              "active",
                              "done",
                              "failed",
                            ]),
                            reason: z.string().optional(),
                            description: z.string().optional(),
                          })
                          .strict(),
                      ),
                      title: z.string().optional(),
                      description: z.string().optional(),
                      maxVisible: z.number().int().gte(1).optional(),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("image_gallery"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      images: z.array(
                        z
                          .object({
                            id: z.string().min(1),
                            /**A picture reference. The hub rewrites it to a hub-proxied id before the block is streamed or stored; a package never sends a client a third-party image address.*/
                            src: z
                              .string()
                              .min(1)
                              .describe(
                                "A picture reference. The hub rewrites it to a hub-proxied id before the block is streamed or stored; a package never sends a client a third-party image address.",
                              ),
                            /**This picture's own text fallback.*/
                            alt: z
                              .string()
                              .min(1)
                              .describe("This picture's own text fallback."),
                            caption: z.string().optional(),
                            source: z
                              .object({
                                label: z.string().optional(),
                                url: z.string().url().optional(),
                              })
                              .strict()
                              .optional(),
                          })
                          .strict(),
                      ),
                      maxVisible: z.number().int().gte(1).optional(),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("schedule_card"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      name: z.string(),
                      cadence: z.string(),
                      nextRun: z.string(),
                      enabled: z.boolean(),
                      history: z.array(
                        z
                          .object({
                            id: z.string().min(1),
                            at: z.string(),
                            ok: z.boolean(),
                          })
                          .strict(),
                      ),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("comparison"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      traitLabels: z.array(z.string()),
                      options: z.array(
                        z
                          .object({
                            id: z.string().min(1),
                            name: z.string(),
                            headline: z.string(),
                            /**One entry per trait label, in order: the option's value for that trait, or false when it lacks the trait.*/
                            traits: z
                              .array(z.union([z.string(), z.literal(false)]))
                              .describe(
                                "One entry per trait label, in order: the option's value for that trait, or false when it lacks the trait.",
                              ),
                          })
                          .strict(),
                      ),
                      /**The id of the option marked as the pick. Absent: no option is marked.*/
                      recommendedId: z
                        .string()
                        .min(1)
                        .describe(
                          "The id of the option marked as the pick. Absent: no option is marked.",
                        )
                        .optional(),
                      reason: z.string().optional(),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("weather_card"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      /**The place label, shown small caps on the hero.*/
                      place: z
                        .string()
                        .min(1)
                        .describe(
                          "The place label, shown small caps on the hero.",
                        ),
                      /**The unit of every temperature in the block.*/
                      unit: z
                        .enum(["F", "C"])
                        .describe(
                          "The unit of every temperature in the block.",
                        ),
                      /**The unit of every precipitation amount in the block.*/
                      precip_unit: z
                        .enum(["mm", "in"])
                        .describe(
                          "The unit of every precipitation amount in the block.",
                        )
                        .optional(),
                      current: z
                        .object({
                          temp: z.number(),
                          condition: z.string(),
                          /**WMO weather code (the Open-Meteo weather_code).*/
                          code: z
                            .number()
                            .int()
                            .gte(0)
                            .lte(99)
                            .describe(
                              "WMO weather code (the Open-Meteo weather_code).",
                            ),
                          is_day: z.boolean(),
                        })
                        .strict(),
                      hourly: z
                        .array(
                          z
                            .object({
                              /**ISO 8601 time.*/
                              time: z
                                .string()
                                .min(1)
                                .describe("ISO 8601 time."),
                              temp: z.number(),
                              /**Chance of precipitation, percent.*/
                              pop: z
                                .number()
                                .int()
                                .gte(0)
                                .lte(100)
                                .describe("Chance of precipitation, percent.")
                                .optional(),
                              /**Rain amount in this hour, in precip_unit.*/
                              amount: z
                                .number()
                                .gte(0)
                                .describe(
                                  "Rain amount in this hour, in precip_unit.",
                                )
                                .optional(),
                            })
                            .strict(),
                        )
                        .max(24)
                        .optional(),
                      /**Rain amounts for the next 15-minute slots.*/
                      minutely: z
                        .array(
                          z
                            .object({
                              /**ISO 8601 local date-time, the same shape as hourly[].time.*/
                              time: z
                                .string()
                                .regex(
                                  new RegExp(
                                    "^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(:[0-9]{2})?$",
                                  ),
                                )
                                .describe(
                                  "ISO 8601 local date-time, the same shape as hourly[].time.",
                                ),
                              /**Rain amount in this 15-minute slot, in precip_unit.*/
                              amount: z
                                .number()
                                .gte(0)
                                .describe(
                                  "Rain amount in this 15-minute slot, in precip_unit.",
                                ),
                            })
                            .strict(),
                        )
                        .max(12)
                        .describe("Rain amounts for the next 15-minute slots.")
                        .optional(),
                      daily: z
                        .array(
                          z
                            .object({
                              /**Calendar date, YYYY-MM-DD.*/
                              date: z
                                .string()
                                .regex(
                                  new RegExp("^[0-9]{4}-[0-9]{2}-[0-9]{2}$"),
                                )
                                .describe("Calendar date, YYYY-MM-DD."),
                              high: z.number(),
                              low: z.number(),
                              /**WMO weather code.*/
                              code: z
                                .number()
                                .int()
                                .gte(0)
                                .lte(99)
                                .describe("WMO weather code."),
                              /**Chance of precipitation, percent.*/
                              pop: z
                                .number()
                                .int()
                                .gte(0)
                                .lte(100)
                                .describe("Chance of precipitation, percent.")
                                .optional(),
                              /**Rain total for this day, in precip_unit.*/
                              amount: z
                                .number()
                                .gte(0)
                                .describe(
                                  "Rain total for this day, in precip_unit.",
                                )
                                .optional(),
                            })
                            .strict(),
                        )
                        .min(1)
                        .max(8),
                      attribution: z.string(),
                      /**Today's sunrise as an ISO 8601 local date-time in the place's zone, the same shape as hourly[].time (e.g. 2026-10-16T07:12). Absent: the card keeps its fixed dawn.*/
                      sunrise: z
                        .string()
                        .regex(
                          new RegExp(
                            "^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(:[0-9]{2})?$",
                          ),
                        )
                        .describe(
                          "Today's sunrise as an ISO 8601 local date-time in the place's zone, the same shape as hourly[].time (e.g. 2026-10-16T07:12). Absent: the card keeps its fixed dawn.",
                        )
                        .optional(),
                      /**Today's sunset as an ISO 8601 local date-time in the place's zone, the same shape as hourly[].time (e.g. 2026-10-16T18:31). Absent: the card keeps its fixed dusk.*/
                      sunset: z
                        .string()
                        .regex(
                          new RegExp(
                            "^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(:[0-9]{2})?$",
                          ),
                        )
                        .describe(
                          "Today's sunset as an ISO 8601 local date-time in the place's zone, the same shape as hourly[].time (e.g. 2026-10-16T18:31). Absent: the card keeps its fixed dusk.",
                        )
                        .optional(),
                      /**Current wind speed in km/h, whatever the temperature unit. Absent: the card draws calm air.*/
                      wind_speed: z
                        .number()
                        .gte(0)
                        .lte(400)
                        .describe(
                          "Current wind speed in km/h, whatever the temperature unit. Absent: the card draws calm air.",
                        )
                        .optional(),
                      /**The moon's phase for a night card. Absent: the card keeps its generic moon.*/
                      moon: z
                        .object({
                          /**The phase name, e.g. "Waning Gibbous"*/
                          phase: z
                            .string()
                            .min(1)
                            .describe('The phase name, e.g. "Waning Gibbous"'),
                          /**Percent of the disc lit.*/
                          illumination: z
                            .number()
                            .int()
                            .gte(0)
                            .lte(100)
                            .describe("Percent of the disc lit."),
                        })
                        .strict()
                        .describe(
                          "The moon's phase for a night card. Absent: the card keeps its generic moon.",
                        )
                        .optional(),
                      /**Advice chips drawn under the current conditions. Absent or empty: none.*/
                      advice: z
                        .array(
                          z
                            .object({
                              id: z.string().min(1),
                              label: z.string().min(1),
                              /**A kit icon name. An unknown name draws no icon.*/
                              icon: z
                                .string()
                                .min(1)
                                .describe(
                                  "A kit icon name. An unknown name draws no icon.",
                                )
                                .optional(),
                              tone: z.enum(["info", "warn"]).optional(),
                            })
                            .strict(),
                        )
                        .max(12)
                        .describe(
                          "Advice chips drawn under the current conditions. Absent or empty: none.",
                        )
                        .optional(),
                      /**A weather alert banner drawn above the hero. Absent: none.*/
                      alert: z
                        .object({
                          title: z.string().min(1),
                          text: z.string().optional(),
                          severity: z
                            .enum(["info", "warn", "severe"])
                            .optional(),
                        })
                        .strict()
                        .describe(
                          "A weather alert banner drawn above the hero. Absent: none.",
                        )
                        .optional(),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("story_feed"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      layout: z.enum(["today", "channel", "rows"]),
                      /**NEWS-SECTION-STYLES-01. The arrangement of a channel page, from the topic's section_style in spec/news/topics.json. Read only when layout is channel and ignored for any other layout. Absent draws the lead-and-list page.*/
                      section_style: z
                        .enum(["top_stories", "special", "todays_news"])
                        .describe(
                          "NEWS-SECTION-STYLES-01. The arrangement of a channel page, from the topic's section_style in spec/news/topics.json. Read only when layout is channel and ignored for any other layout. Absent draws the lead-and-list page.",
                        )
                        .optional(),
                      header: z
                        .object({
                          title: z.string().min(1),
                          subtitle: z.string().optional(),
                          /**The line under the title ("Sat, Oct 17 · Updated 7:40").*/
                          dateline: z
                            .string()
                            .max(80)
                            .describe(
                              'The line under the title ("Sat, Oct 17 · Updated 7:40").',
                            )
                            .optional(),
                          channel: z
                            .object({
                              kind: z.enum(["topic", "source"]),
                              key: z.string().min(1),
                              followed: z.boolean(),
                            })
                            .strict()
                            .optional(),
                        })
                        .strict()
                        .optional(),
                      /**One row of topic chips under the header. An empty `id` means All. The page's `filter` action carries the chosen `filter_id`.*/
                      filters: z
                        .array(
                          z
                            .object({
                              id: z.string().max(40),
                              label: z.string().min(1).max(40),
                              selected: z.boolean().optional(),
                            })
                            .strict(),
                        )
                        .max(16)
                        .describe(
                          "One row of topic chips under the header. An empty `id` means All. The page's `filter` action carries the chosen `filter_id`.",
                        )
                        .optional(),
                      /**One story as a card draws it (NEWS-00). Every string passed the viewer's band floor on the hub before it got here. `image` holds same-origin hub paths, never the publisher's address. `open_url` is absent for a child and for any viewer whose band may not follow outbound links.*/
                      hero: z
                        .object({
                          story_id: z.string().min(1),
                          item_id: z.string().min(1),
                          title: z.string().min(1),
                          dek: z.string().optional(),
                          publisher: z.string().min(1),
                          site: z.string().min(1),
                          /**Hub-relative favicon route for the story's source.*/
                          sourceIconUrl: z
                            .string()
                            .regex(new RegExp("^/api/favicon(?:[/?#].*)?$"))
                            .describe(
                              "Hub-relative favicon route for the story's source.",
                            )
                            .optional(),
                          published_at: z.string().datetime({ offset: true }),
                          /**How many publishers cover this story.*/
                          outlets: z
                            .number()
                            .int()
                            .gte(1)
                            .describe("How many publishers cover this story."),
                          topics: z.array(
                            z.string().regex(new RegExp("^[a-z][a-z0-9_-]*$")),
                          ),
                          image: z
                            .object({
                              w480: z.string().min(1),
                              w1280: z.string().min(1),
                              alt: z.string().min(1),
                              /**Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.*/
                              focal: z
                                .object({
                                  x: z.number().gte(0).lte(100),
                                  y: z.number().gte(0).lte(100),
                                  aspect: z.number().gt(0),
                                })
                                .strict()
                                .describe(
                                  "Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.",
                                )
                                .optional(),
                            })
                            .strict()
                            .optional(),
                          saved: z.boolean(),
                          /**The viewer opened this story before; the card dims.*/
                          opened: z
                            .boolean()
                            .describe(
                              "The viewer opened this story before; the card dims.",
                            ),
                          open_url: z.string().url().optional(),
                          /**The day group a row belongs to, named by the hub ("This morning"). Consecutive rows with the same group draw under one heading.*/
                          group: z
                            .string()
                            .max(60)
                            .describe(
                              'The day group a row belongs to, named by the hub ("This morning"). Consecutive rows with the same group draw under one heading.',
                            )
                            .optional(),
                          /**The hub-built line above the headline ("Top story · 4 outlets", "Science"). It passed the viewer's band floor like every other string.*/
                          kicker: z
                            .string()
                            .max(80)
                            .describe(
                              'The hub-built line above the headline ("Top story · 4 outlets", "Science"). It passed the viewer\'s band floor like every other string.',
                            )
                            .optional(),
                        })
                        .strict()
                        .describe(
                          "One story as a card draws it (NEWS-00). Every string passed the viewer's band floor on the hub before it got here. `image` holds same-origin hub paths, never the publisher's address. `open_url` is absent for a child and for any viewer whose band may not follow outbound links.",
                        )
                        .optional(),
                      featured: z
                        .array(
                          z
                            .object({
                              story_id: z.string().min(1),
                              item_id: z.string().min(1),
                              title: z.string().min(1),
                              dek: z.string().optional(),
                              publisher: z.string().min(1),
                              site: z.string().min(1),
                              /**Hub-relative favicon route for the story's source.*/
                              sourceIconUrl: z
                                .string()
                                .regex(new RegExp("^/api/favicon(?:[/?#].*)?$"))
                                .describe(
                                  "Hub-relative favicon route for the story's source.",
                                )
                                .optional(),
                              published_at: z
                                .string()
                                .datetime({ offset: true }),
                              /**How many publishers cover this story.*/
                              outlets: z
                                .number()
                                .int()
                                .gte(1)
                                .describe(
                                  "How many publishers cover this story.",
                                ),
                              topics: z.array(
                                z
                                  .string()
                                  .regex(new RegExp("^[a-z][a-z0-9_-]*$")),
                              ),
                              image: z
                                .object({
                                  w480: z.string().min(1),
                                  w1280: z.string().min(1),
                                  alt: z.string().min(1),
                                  /**Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.*/
                                  focal: z
                                    .object({
                                      x: z.number().gte(0).lte(100),
                                      y: z.number().gte(0).lte(100),
                                      aspect: z.number().gt(0),
                                    })
                                    .strict()
                                    .describe(
                                      "Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.",
                                    )
                                    .optional(),
                                })
                                .strict()
                                .optional(),
                              saved: z.boolean(),
                              /**The viewer opened this story before; the card dims.*/
                              opened: z
                                .boolean()
                                .describe(
                                  "The viewer opened this story before; the card dims.",
                                ),
                              open_url: z.string().url().optional(),
                              /**The day group a row belongs to, named by the hub ("This morning"). Consecutive rows with the same group draw under one heading.*/
                              group: z
                                .string()
                                .max(60)
                                .describe(
                                  'The day group a row belongs to, named by the hub ("This morning"). Consecutive rows with the same group draw under one heading.',
                                )
                                .optional(),
                              /**The hub-built line above the headline ("Top story · 4 outlets", "Science"). It passed the viewer's band floor like every other string.*/
                              kicker: z
                                .string()
                                .max(80)
                                .describe(
                                  'The hub-built line above the headline ("Top story · 4 outlets", "Science"). It passed the viewer\'s band floor like every other string.',
                                )
                                .optional(),
                            })
                            .strict()
                            .describe(
                              "One story as a card draws it (NEWS-00). Every string passed the viewer's band floor on the hub before it got here. `image` holds same-origin hub paths, never the publisher's address. `open_url` is absent for a child and for any viewer whose band may not follow outbound links.",
                            ),
                        )
                        .max(4)
                        .optional(),
                      shelves: z
                        .array(
                          z
                            .object({
                              title: z.string().min(1),
                              channels: z
                                .array(
                                  z
                                    .object({
                                      kind: z.enum(["topic", "source"]),
                                      key: z.string().min(1),
                                      label: z.string().min(1),
                                    })
                                    .strict(),
                                )
                                .max(6)
                                .optional(),
                              stories: z
                                .array(
                                  z
                                    .object({
                                      story_id: z.string().min(1),
                                      item_id: z.string().min(1),
                                      title: z.string().min(1),
                                      dek: z.string().optional(),
                                      publisher: z.string().min(1),
                                      site: z.string().min(1),
                                      /**Hub-relative favicon route for the story's source.*/
                                      sourceIconUrl: z
                                        .string()
                                        .regex(
                                          new RegExp(
                                            "^/api/favicon(?:[/?#].*)?$",
                                          ),
                                        )
                                        .describe(
                                          "Hub-relative favicon route for the story's source.",
                                        )
                                        .optional(),
                                      published_at: z
                                        .string()
                                        .datetime({ offset: true }),
                                      /**How many publishers cover this story.*/
                                      outlets: z
                                        .number()
                                        .int()
                                        .gte(1)
                                        .describe(
                                          "How many publishers cover this story.",
                                        ),
                                      topics: z.array(
                                        z
                                          .string()
                                          .regex(
                                            new RegExp("^[a-z][a-z0-9_-]*$"),
                                          ),
                                      ),
                                      image: z
                                        .object({
                                          w480: z.string().min(1),
                                          w1280: z.string().min(1),
                                          alt: z.string().min(1),
                                          /**Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.*/
                                          focal: z
                                            .object({
                                              x: z.number().gte(0).lte(100),
                                              y: z.number().gte(0).lte(100),
                                              aspect: z.number().gt(0),
                                            })
                                            .strict()
                                            .describe(
                                              "Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.",
                                            )
                                            .optional(),
                                        })
                                        .strict()
                                        .optional(),
                                      saved: z.boolean(),
                                      /**The viewer opened this story before; the card dims.*/
                                      opened: z
                                        .boolean()
                                        .describe(
                                          "The viewer opened this story before; the card dims.",
                                        ),
                                      open_url: z.string().url().optional(),
                                      /**The day group a row belongs to, named by the hub ("This morning"). Consecutive rows with the same group draw under one heading.*/
                                      group: z
                                        .string()
                                        .max(60)
                                        .describe(
                                          'The day group a row belongs to, named by the hub ("This morning"). Consecutive rows with the same group draw under one heading.',
                                        )
                                        .optional(),
                                      /**The hub-built line above the headline ("Top story · 4 outlets", "Science"). It passed the viewer's band floor like every other string.*/
                                      kicker: z
                                        .string()
                                        .max(80)
                                        .describe(
                                          'The hub-built line above the headline ("Top story · 4 outlets", "Science"). It passed the viewer\'s band floor like every other string.',
                                        )
                                        .optional(),
                                    })
                                    .strict()
                                    .describe(
                                      "One story as a card draws it (NEWS-00). Every string passed the viewer's band floor on the hub before it got here. `image` holds same-origin hub paths, never the publisher's address. `open_url` is absent for a child and for any viewer whose band may not follow outbound links.",
                                    ),
                                )
                                .max(12),
                            })
                            .strict(),
                        )
                        .max(6)
                        .optional(),
                      rows: z
                        .array(
                          z
                            .object({
                              story_id: z.string().min(1),
                              item_id: z.string().min(1),
                              title: z.string().min(1),
                              dek: z.string().optional(),
                              publisher: z.string().min(1),
                              site: z.string().min(1),
                              /**Hub-relative favicon route for the story's source.*/
                              sourceIconUrl: z
                                .string()
                                .regex(new RegExp("^/api/favicon(?:[/?#].*)?$"))
                                .describe(
                                  "Hub-relative favicon route for the story's source.",
                                )
                                .optional(),
                              published_at: z
                                .string()
                                .datetime({ offset: true }),
                              /**How many publishers cover this story.*/
                              outlets: z
                                .number()
                                .int()
                                .gte(1)
                                .describe(
                                  "How many publishers cover this story.",
                                ),
                              topics: z.array(
                                z
                                  .string()
                                  .regex(new RegExp("^[a-z][a-z0-9_-]*$")),
                              ),
                              image: z
                                .object({
                                  w480: z.string().min(1),
                                  w1280: z.string().min(1),
                                  alt: z.string().min(1),
                                  /**Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.*/
                                  focal: z
                                    .object({
                                      x: z.number().gte(0).lte(100),
                                      y: z.number().gte(0).lte(100),
                                      aspect: z.number().gt(0),
                                    })
                                    .strict()
                                    .describe(
                                      "Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.",
                                    )
                                    .optional(),
                                })
                                .strict()
                                .optional(),
                              saved: z.boolean(),
                              /**The viewer opened this story before; the card dims.*/
                              opened: z
                                .boolean()
                                .describe(
                                  "The viewer opened this story before; the card dims.",
                                ),
                              open_url: z.string().url().optional(),
                              /**The day group a row belongs to, named by the hub ("This morning"). Consecutive rows with the same group draw under one heading.*/
                              group: z
                                .string()
                                .max(60)
                                .describe(
                                  'The day group a row belongs to, named by the hub ("This morning"). Consecutive rows with the same group draw under one heading.',
                                )
                                .optional(),
                              /**The hub-built line above the headline ("Top story · 4 outlets", "Science"). It passed the viewer's band floor like every other string.*/
                              kicker: z
                                .string()
                                .max(80)
                                .describe(
                                  'The hub-built line above the headline ("Top story · 4 outlets", "Science"). It passed the viewer\'s band floor like every other string.',
                                )
                                .optional(),
                            })
                            .strict()
                            .describe(
                              "One story as a card draws it (NEWS-00). Every string passed the viewer's band floor on the hub before it got here. `image` holds same-origin hub paths, never the publisher's address. `open_url` is absent for a child and for any viewer whose band may not follow outbound links.",
                            ),
                        )
                        .max(60)
                        .optional(),
                      as_of: z.string().datetime({ offset: true }),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("article"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      story_id: z.string().min(1),
                      item_id: z.string().min(1),
                      kicker: z.string(),
                      kicker_channel: z
                        .object({
                          kind: z.enum(["topic", "feed"]),
                          key: z.string().min(1),
                        })
                        .strict()
                        .optional(),
                      title: z.string().min(1),
                      sourceIconUrl: z
                        .string()
                        .regex(new RegExp("^/api/favicon(?:[/?#].*)?$"))
                        .optional(),
                      byline: z
                        .object({
                          publisher: z.string().min(1),
                          site: z.string().min(1),
                          published_at: z.string().datetime({ offset: true }),
                          outlets: z.number().int().gte(1),
                          reading_s: z.number().int().gte(0),
                        })
                        .strict(),
                      image: z
                        .object({
                          w480: z.string().min(1),
                          w1280: z.string().min(1),
                          alt: z.string().min(1),
                          /**Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.*/
                          focal: z
                            .object({
                              x: z.number().gte(0).lte(100),
                              y: z.number().gte(0).lte(100),
                              aspect: z.number().gt(0),
                            })
                            .strict()
                            .describe(
                              "Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.",
                            )
                            .optional(),
                        })
                        .strict()
                        .optional(),
                      key_points: z
                        .object({
                          text: z.string().min(1),
                          band: z.enum(["child", "teen", "adult"]),
                        })
                        .strict()
                        .optional(),
                      blocks: z.array(
                        z
                          .any()
                          .superRefine((x, ctx) => {
                            const schemas = [
                              z
                                .object({
                                  type: z.literal("heading"),
                                  level: z.union([
                                    z.literal(2),
                                    z.literal(3),
                                    z.literal(4),
                                  ]),
                                  id: z.string().min(1),
                                  text: z.string(),
                                })
                                .strict(),
                              z
                                .object({
                                  type: z.literal("paragraph"),
                                  inlines: z.array(
                                    z
                                      .any()
                                      .superRefine((x, ctx) => {
                                        const schemas = [
                                          z
                                            .object({
                                              type: z.enum([
                                                "text",
                                                "emphasis",
                                                "strong",
                                              ]),
                                              text: z.string(),
                                            })
                                            .strict(),
                                          z
                                            .object({
                                              type: z.literal("link"),
                                              text: z.string(),
                                              target: z
                                                .object({
                                                  book: z.string().min(1),
                                                  path: z.string().min(1),
                                                })
                                                .strict()
                                                .optional(),
                                              /**An outbound address. Present only when the viewer's band may follow outbound links.*/
                                              href: z
                                                .string()
                                                .url()
                                                .describe(
                                                  "An outbound address. Present only when the viewer's band may follow outbound links.",
                                                )
                                                .optional(),
                                            })
                                            .strict(),
                                        ];
                                        const { errors, failed } =
                                          schemas.reduce<{
                                            errors: z.core.$ZodIssue[];
                                            failed: number;
                                          }>(
                                            ({ errors, failed }, schema) =>
                                              ((result) =>
                                                result.error
                                                  ? {
                                                      errors: [
                                                        ...errors,
                                                        ...result.error.issues,
                                                      ],
                                                      failed: failed + 1,
                                                    }
                                                  : { errors, failed })(
                                                schema.safeParse(x),
                                              ),
                                            { errors: [], failed: 0 },
                                          );
                                        const passed = schemas.length - failed;
                                        if (passed !== 1) {
                                          ctx.addIssue(
                                            errors.length
                                              ? {
                                                  path: [],
                                                  code: "invalid_union",
                                                  errors: [errors],
                                                  message:
                                                    "Invalid input: Should pass single schema. Passed " +
                                                    passed,
                                                }
                                              : {
                                                  path: [],
                                                  code: "custom",
                                                  errors: [errors],
                                                  message:
                                                    "Invalid input: Should pass single schema. Passed " +
                                                    passed,
                                                },
                                          );
                                        }
                                      })
                                      .describe(
                                        "One run of text inside a paragraph, list item or quote.",
                                      ),
                                  ),
                                })
                                .strict(),
                              z
                                .object({
                                  type: z.literal("list"),
                                  ordered: z.boolean(),
                                  items: z.array(
                                    z.array(
                                      z
                                        .any()
                                        .superRefine((x, ctx) => {
                                          const schemas = [
                                            z
                                              .object({
                                                type: z.enum([
                                                  "text",
                                                  "emphasis",
                                                  "strong",
                                                ]),
                                                text: z.string(),
                                              })
                                              .strict(),
                                            z
                                              .object({
                                                type: z.literal("link"),
                                                text: z.string(),
                                                target: z
                                                  .object({
                                                    book: z.string().min(1),
                                                    path: z.string().min(1),
                                                  })
                                                  .strict()
                                                  .optional(),
                                                /**An outbound address. Present only when the viewer's band may follow outbound links.*/
                                                href: z
                                                  .string()
                                                  .url()
                                                  .describe(
                                                    "An outbound address. Present only when the viewer's band may follow outbound links.",
                                                  )
                                                  .optional(),
                                              })
                                              .strict(),
                                          ];
                                          const { errors, failed } =
                                            schemas.reduce<{
                                              errors: z.core.$ZodIssue[];
                                              failed: number;
                                            }>(
                                              ({ errors, failed }, schema) =>
                                                ((result) =>
                                                  result.error
                                                    ? {
                                                        errors: [
                                                          ...errors,
                                                          ...result.error
                                                            .issues,
                                                        ],
                                                        failed: failed + 1,
                                                      }
                                                    : { errors, failed })(
                                                  schema.safeParse(x),
                                                ),
                                              { errors: [], failed: 0 },
                                            );
                                          const passed =
                                            schemas.length - failed;
                                          if (passed !== 1) {
                                            ctx.addIssue(
                                              errors.length
                                                ? {
                                                    path: [],
                                                    code: "invalid_union",
                                                    errors: [errors],
                                                    message:
                                                      "Invalid input: Should pass single schema. Passed " +
                                                      passed,
                                                  }
                                                : {
                                                    path: [],
                                                    code: "custom",
                                                    errors: [errors],
                                                    message:
                                                      "Invalid input: Should pass single schema. Passed " +
                                                      passed,
                                                  },
                                            );
                                          }
                                        })
                                        .describe(
                                          "One run of text inside a paragraph, list item or quote.",
                                        ),
                                    ),
                                  ),
                                })
                                .strict(),
                              z
                                .object({
                                  type: z.literal("rows"),
                                  rows: z.array(
                                    z
                                      .object({
                                        label: z.string(),
                                        value: z.string(),
                                      })
                                      .strict(),
                                  ),
                                })
                                .strict(),
                              z
                                .object({
                                  type: z.literal("table"),
                                  headers: z.array(z.string()),
                                  rows: z.array(z.array(z.string())),
                                })
                                .strict(),
                              z
                                .object({
                                  type: z.literal("figure"),
                                  /**A same-origin hub path, never the publisher's address.*/
                                  src: z
                                    .string()
                                    .min(1)
                                    .describe(
                                      "A same-origin hub path, never the publisher's address.",
                                    ),
                                  alt: z.string(),
                                  caption: z.string(),
                                })
                                .strict(),
                              z
                                .object({
                                  type: z.literal("note"),
                                  text: z.string(),
                                })
                                .strict(),
                              z
                                .object({
                                  type: z.literal("quote"),
                                  inlines: z.array(
                                    z
                                      .any()
                                      .superRefine((x, ctx) => {
                                        const schemas = [
                                          z
                                            .object({
                                              type: z.enum([
                                                "text",
                                                "emphasis",
                                                "strong",
                                              ]),
                                              text: z.string(),
                                            })
                                            .strict(),
                                          z
                                            .object({
                                              type: z.literal("link"),
                                              text: z.string(),
                                              target: z
                                                .object({
                                                  book: z.string().min(1),
                                                  path: z.string().min(1),
                                                })
                                                .strict()
                                                .optional(),
                                              /**An outbound address. Present only when the viewer's band may follow outbound links.*/
                                              href: z
                                                .string()
                                                .url()
                                                .describe(
                                                  "An outbound address. Present only when the viewer's band may follow outbound links.",
                                                )
                                                .optional(),
                                            })
                                            .strict(),
                                        ];
                                        const { errors, failed } =
                                          schemas.reduce<{
                                            errors: z.core.$ZodIssue[];
                                            failed: number;
                                          }>(
                                            ({ errors, failed }, schema) =>
                                              ((result) =>
                                                result.error
                                                  ? {
                                                      errors: [
                                                        ...errors,
                                                        ...result.error.issues,
                                                      ],
                                                      failed: failed + 1,
                                                    }
                                                  : { errors, failed })(
                                                schema.safeParse(x),
                                              ),
                                            { errors: [], failed: 0 },
                                          );
                                        const passed = schemas.length - failed;
                                        if (passed !== 1) {
                                          ctx.addIssue(
                                            errors.length
                                              ? {
                                                  path: [],
                                                  code: "invalid_union",
                                                  errors: [errors],
                                                  message:
                                                    "Invalid input: Should pass single schema. Passed " +
                                                    passed,
                                                }
                                              : {
                                                  path: [],
                                                  code: "custom",
                                                  errors: [errors],
                                                  message:
                                                    "Invalid input: Should pass single schema. Passed " +
                                                    passed,
                                                },
                                          );
                                        }
                                      })
                                      .describe(
                                        "One run of text inside a paragraph, list item or quote.",
                                      ),
                                  ),
                                  cite: z.string().optional(),
                                })
                                .strict(),
                            ];
                            const { errors, failed } = schemas.reduce<{
                              errors: z.core.$ZodIssue[];
                              failed: number;
                            }>(
                              ({ errors, failed }, schema) =>
                                ((result) =>
                                  result.error
                                    ? {
                                        errors: [
                                          ...errors,
                                          ...result.error.issues,
                                        ],
                                        failed: failed + 1,
                                      }
                                    : { errors, failed })(schema.safeParse(x)),
                              { errors: [], failed: 0 },
                            );
                            const passed = schemas.length - failed;
                            if (passed !== 1) {
                              ctx.addIssue(
                                errors.length
                                  ? {
                                      path: [],
                                      code: "invalid_union",
                                      errors: [errors],
                                      message:
                                        "Invalid input: Should pass single schema. Passed " +
                                        passed,
                                    }
                                  : {
                                      path: [],
                                      code: "custom",
                                      errors: [errors],
                                      message:
                                        "Invalid input: Should pass single schema. Passed " +
                                        passed,
                                    },
                              );
                            }
                          })
                          .describe(
                            "NEWS-00: one block of a cleaned article, defined once here so the hub, the web kit and Go render the same list. The closed model the one reader (`extractFullArticle`) returns: headings with ids, paragraphs of inline runs, lists, label and value rows, tables, figures, notes and quotes. Links: `target` names a book page on the reference reader; `href` is an outbound address and appears only in a teen or adult copy (the hub removes it for a child, who gets plain text). Additive after the first release: a new block type is a new `oneOf` member.",
                          ),
                      ),
                      also_covering: z
                        .array(
                          z
                            .object({
                              story_id: z.string().min(1),
                              item_id: z.string().min(1),
                              title: z.string().min(1),
                              dek: z.string().optional(),
                              publisher: z.string().min(1),
                              site: z.string().min(1),
                              /**Hub-relative favicon route for the story's source.*/
                              sourceIconUrl: z
                                .string()
                                .regex(new RegExp("^/api/favicon(?:[/?#].*)?$"))
                                .describe(
                                  "Hub-relative favicon route for the story's source.",
                                )
                                .optional(),
                              published_at: z
                                .string()
                                .datetime({ offset: true }),
                              /**How many publishers cover this story.*/
                              outlets: z
                                .number()
                                .int()
                                .gte(1)
                                .describe(
                                  "How many publishers cover this story.",
                                ),
                              topics: z.array(
                                z
                                  .string()
                                  .regex(new RegExp("^[a-z][a-z0-9_-]*$")),
                              ),
                              image: z
                                .object({
                                  w480: z.string().min(1),
                                  w1280: z.string().min(1),
                                  alt: z.string().min(1),
                                  /**Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.*/
                                  focal: z
                                    .object({
                                      x: z.number().gte(0).lte(100),
                                      y: z.number().gte(0).lte(100),
                                      aspect: z.number().gt(0),
                                    })
                                    .strict()
                                    .describe(
                                      "Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.",
                                    )
                                    .optional(),
                                })
                                .strict()
                                .optional(),
                              saved: z.boolean(),
                              /**The viewer opened this story before; the card dims.*/
                              opened: z
                                .boolean()
                                .describe(
                                  "The viewer opened this story before; the card dims.",
                                ),
                              open_url: z.string().url().optional(),
                              /**The day group a row belongs to, named by the hub ("This morning"). Consecutive rows with the same group draw under one heading.*/
                              group: z
                                .string()
                                .max(60)
                                .describe(
                                  'The day group a row belongs to, named by the hub ("This morning"). Consecutive rows with the same group draw under one heading.',
                                )
                                .optional(),
                              /**The hub-built line above the headline ("Top story · 4 outlets", "Science"). It passed the viewer's band floor like every other string.*/
                              kicker: z
                                .string()
                                .max(80)
                                .describe(
                                  'The hub-built line above the headline ("Top story · 4 outlets", "Science"). It passed the viewer\'s band floor like every other string.',
                                )
                                .optional(),
                            })
                            .strict()
                            .describe(
                              "One story as a card draws it (NEWS-00). Every string passed the viewer's band floor on the hub before it got here. `image` holds same-origin hub paths, never the publisher's address. `open_url` is absent for a child and for any viewer whose band may not follow outbound links.",
                            ),
                        )
                        .max(12)
                        .optional(),
                      /**What Listen speaks, in order; the hub builds it from strings that passed the viewer's floor, so the client never assembles speech from other fields.*/
                      speech: z
                        .array(z.string().min(1).max(4000))
                        .describe(
                          "What Listen speaks, in order; the hub builds it from strings that passed the viewer's floor, so the client never assembles speech from other fields.",
                        ),
                      open_url: z.string().url().optional(),
                      content_source: z.enum([
                        "feed",
                        "fetched",
                        "archived",
                        "teaser",
                      ]),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("media_card"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      cover: z
                        .object({
                          /**Hub cache image reference only; never a remote URL.*/
                          src: z
                            .string()
                            .regex(new RegExp("^hubimg-[a-f0-9]{8,}$"))
                            .describe(
                              "Hub cache image reference only; never a remote URL.",
                            ),
                          alt: z.string().min(1),
                        })
                        .strict()
                        .optional(),
                      title: z.string().min(1),
                      subtitle: z.string().optional(),
                      facts: z
                        .array(
                          z
                            .object({
                              label: z.string().min(1),
                              value: z.string().min(1),
                            })
                            .strict(),
                        )
                        .max(3)
                        .optional(),
                      actions: z
                        .array(z.enum(["open_app", "call", "play", "undo"]))
                        .max(3)
                        .refine(
                          (arr) =>
                            arr.every((item, i) => arr.indexOf(item) == i),
                          "All items must be unique!",
                        ),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("confirmation"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      icon: z.enum([
                        "check",
                        "clock",
                        "lightbulb",
                        "lock",
                        "music",
                        "list",
                      ]),
                      sentence: z.string().min(1).max(300),
                      undo: z
                        .object({
                          label: z.literal("Undo"),
                          action: z.literal("undo"),
                        })
                        .strict()
                        .optional(),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("countdown"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      label: z.string().min(1),
                      endsAt: z.string().datetime({ offset: true }),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("band"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      name: z.string().min(1).max(120),
                      /**Plain text, never HTML.*/
                      backstory: z
                        .string()
                        .max(4000)
                        .describe("Plain text, never HTML.")
                        .optional(),
                      genres: z
                        .array(z.string().min(1).max(40))
                        .max(8)
                        .optional(),
                      portrait: z
                        .object({
                          /**Hub cache image reference only; never a remote URL.*/
                          src: z
                            .string()
                            .regex(new RegExp("^hubimg-[a-f0-9]{8,}$"))
                            .describe(
                              "Hub cache image reference only; never a remote URL.",
                            ),
                          alt: z.string().min(1),
                        })
                        .strict()
                        .optional(),
                      logo: z
                        .object({
                          /**Hub cache image reference only; never a remote URL.*/
                          src: z
                            .string()
                            .regex(new RegExp("^hubimg-[a-f0-9]{8,}$"))
                            .describe(
                              "Hub cache image reference only; never a remote URL.",
                            ),
                          alt: z.string().min(1),
                        })
                        .strict()
                        .optional(),
                      members: z
                        .array(
                          z
                            .object({
                              name: z.string().min(1).max(80),
                              role: z.string().min(1).max(60),
                              portrait: z
                                .object({
                                  src: z
                                    .string()
                                    .regex(new RegExp("^hubimg-[a-f0-9]{8,}$")),
                                  alt: z.string().min(1),
                                })
                                .strict()
                                .optional(),
                            })
                            .strict(),
                        )
                        .max(12)
                        .optional(),
                      /**Set when the band was made like a playing track: the card says it was inspired by this, and the band's own name never copies it.*/
                      inspiredBy: z
                        .string()
                        .max(120)
                        .describe(
                          "Set when the band was made like a playing track: the card says it was inspired by this, and the band's own name never copies it.",
                        )
                        .optional(),
                      /**The first single to judge, once it is made.*/
                      singleTitle: z
                        .string()
                        .max(120)
                        .describe("The first single to judge, once it is made.")
                        .optional(),
                      /**The words the band's picture and logo are made from. Shown and edited only in edit mode.*/
                      look: z
                        .string()
                        .max(1000)
                        .describe(
                          "The words the band's picture and logo are made from. Shown and edited only in edit mode.",
                        )
                        .optional(),
                      /**The band's style words (MadeArtist.style.description). Shown and edited only in edit mode.*/
                      sound: z
                        .string()
                        .max(1000)
                        .describe(
                          "The band's style words (MadeArtist.style.description). Shown and edited only in edit mode.",
                        )
                        .optional(),
                      /**True when the card may be edited inline. Saving emits the `edit_band` action with only the changed fields.*/
                      editable: z
                        .boolean()
                        .describe(
                          "True when the card may be edited inline. Saving emits the `edit_band` action with only the changed fields.",
                        )
                        .optional(),
                      actions: z
                        .array(
                          z.enum([
                            "make_album",
                            "remake_logo",
                            "remake_portrait",
                            "keep",
                            "remake",
                            "discard",
                            "open_app",
                          ]),
                        )
                        .max(4)
                        .refine(
                          (arr) =>
                            arr.every((item, i) => arr.indexOf(item) == i),
                          "All items must be unique!",
                        ),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("album"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      title: z.string().min(1).max(120),
                      /**The band's name (MadeArtist.name).*/
                      artist: z
                        .string()
                        .max(120)
                        .describe("The band's name (MadeArtist.name).")
                        .optional(),
                      /**Plain text, never HTML.*/
                      blurb: z
                        .string()
                        .max(1000)
                        .describe("Plain text, never HTML.")
                        .optional(),
                      genres: z
                        .array(z.string().min(1).max(40))
                        .max(8)
                        .optional(),
                      cover: z
                        .object({
                          /**Hub cache image reference only; never a remote URL.*/
                          src: z
                            .string()
                            .regex(new RegExp("^hubimg-[a-f0-9]{8,}$"))
                            .describe(
                              "Hub cache image reference only; never a remote URL.",
                            ),
                          alt: z.string().min(1),
                        })
                        .strict()
                        .optional(),
                      /**The words the cover is made from. Shown and edited only in edit mode.*/
                      look: z
                        .string()
                        .max(1000)
                        .describe(
                          "The words the cover is made from. Shown and edited only in edit mode.",
                        )
                        .optional(),
                      /**The album's style words (MadeAlbum.style.description). Shown and edited only in edit mode.*/
                      sound: z
                        .string()
                        .max(1000)
                        .describe(
                          "The album's style words (MadeAlbum.style.description). Shown and edited only in edit mode.",
                        )
                        .optional(),
                      inspiredBy: z.string().max(120).optional(),
                      tracks: z
                        .array(
                          z
                            .object({
                              /**The track's media-item id. Play, reorder and remove name tracks by it.*/
                              media_id: z
                                .string()
                                .regex(new RegExp("^media-[a-z0-9]{6,}$"))
                                .describe(
                                  "The track's media-item id. Play, reorder and remove name tracks by it.",
                                ),
                              title: z.string().min(1).max(120),
                              length_s: z
                                .number()
                                .int()
                                .gte(0)
                                .lte(36000)
                                .optional(),
                            })
                            .strict(),
                        )
                        .max(100)
                        .optional(),
                      /**True when the card may be edited inline. Saving emits the `edit_album` action with only the changed fields; the track order and removals travel as `track_ids`.*/
                      editable: z
                        .boolean()
                        .describe(
                          "True when the card may be edited inline. Saving emits the `edit_album` action with only the changed fields; the track order and removals travel as `track_ids`.",
                        )
                        .optional(),
                      actions: z
                        .array(
                          z.enum([
                            "play_all",
                            "keep",
                            "remake_cover",
                            "discard",
                            "open_app",
                          ]),
                        )
                        .max(5)
                        .refine(
                          (arr) =>
                            arr.every((item, i) => arr.indexOf(item) == i),
                          "All items must be unique!",
                        ),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("song_style"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      title: z.string().min(1).max(80),
                      /**The style words (SongStyle.style.description). Never lyrics.*/
                      sound: z
                        .string()
                        .min(1)
                        .max(1000)
                        .describe(
                          "The style words (SongStyle.style.description). Never lyrics.",
                        ),
                      genres: z
                        .array(z.string().min(1).max(40))
                        .max(8)
                        .optional(),
                      instrumental: z.boolean().optional(),
                      bpm: z.number().int().gte(30).lte(300).optional(),
                      key: z.string().max(20).optional(),
                      length_s: z.number().int().gte(5).lte(600).optional(),
                      inspiredBy: z.string().max(120).optional(),
                      /**True when the card may be edited inline. Saving emits the `edit_song_style` action with only the changed fields.*/
                      editable: z
                        .boolean()
                        .describe(
                          "True when the card may be edited inline. Saving emits the `edit_song_style` action with only the changed fields.",
                        )
                        .optional(),
                      actions: z
                        .array(
                          z.enum(["make_song", "save", "discard", "open_app"]),
                        )
                        .max(4)
                        .refine(
                          (arr) =>
                            arr.every((item, i) => arr.indexOf(item) == i),
                          "All items must be unique!",
                        ),
                    })
                    .strict(),
                })
                .strict(),
              z
                .object({
                  /**Stable identity of this block. Unique within a turn's block list.*/
                  id: z
                    .string()
                    .regex(new RegExp("^blk-[a-z0-9]{6,}$"))
                    .describe(
                      "Stable identity of this block. Unique within a turn's block list.",
                    ),
                  kind: z.literal("email_message"),
                  schema_version: z.literal(1),
                  /**The id of the package that returned the block.*/
                  producer: z
                    .string()
                    .min(1)
                    .describe("The id of the package that returned the block."),
                  /**One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.*/
                  alt: z
                    .string()
                    .min(1)
                    .max(300)
                    .describe(
                      "One plain sentence that says what the block shows, for a screen reader, a client with no renderer for this kind, or the robot's voice.",
                    ),
                  /**Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.*/
                  min_band: z
                    .enum(["child", "teen", "adult"])
                    .describe(
                      "Optional. The youngest age band that may be shown this block; absent means every band. The output floor still applies to each string.",
                    )
                    .optional(),
                  /**Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).*/
                  provenance: z
                    .string()
                    .min(1)
                    .describe(
                      "Free-text provenance for the block, such as the producing call or the data it was built from (the same shape TurnArtifact uses).",
                    ),
                  created_at: z.string().datetime({ offset: true }),
                  /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                  hlc: z
                    .string()
                    .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
                    .describe(
                      "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
                    ),
                  /**GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.*/
                  after_paragraph: z
                    .number()
                    .int()
                    .gte(0)
                    .describe(
                      "GENUI-13a: where the block sits in the released reply text, the same meaning as `AnswerImageSet.after_paragraph`: how many paragraphs of released text come before it. 0 is before any text; absent means after the whole reply, so a record written before this field renders as it always did. Stamped by the hub only (a package returns blocks before any prose exists and never sets it; the host drops a value a package sends). Paragraphs are counted and split by `paragraphCount` and `splitAfterParagraph` in `spec/interpreters` (TS and Python), so the hub and every client count alike. Placement is by readiness and paragraph boundary, never by matching the block's words to the prose.",
                    )
                    .optional(),
                  props: z
                    .object({
                      messageId: z.string().min(1),
                      accountId: z.string().min(1),
                      senderName: z.string(),
                      senderAddress: z.string().min(1),
                      subject: z.string(),
                      date: z.string().datetime({ offset: true }),
                      preview: z.string().max(300),
                      providerKind: z.string().min(1),
                      messageIdHeader: z.string().optional(),
                      originalLink: z.string().url().optional(),
                      actions: z
                        .array(
                          z.enum([
                            "reply",
                            "draft",
                            "archive",
                            "vip",
                            "add_contact",
                            "unsubscribe",
                          ]),
                        )
                        .refine(
                          (arr) =>
                            arr.every((item, i) => arr.indexOf(item) == i),
                          "All items must be unique!",
                        )
                        .optional(),
                    })
                    .strict(),
                })
                .strict(),
            ];
            const { errors, failed } = schemas.reduce<{
              errors: z.core.$ZodIssue[];
              failed: number;
            }>(
              ({ errors, failed }, schema) =>
                ((result) =>
                  result.error
                    ? {
                        errors: [...errors, ...result.error.issues],
                        failed: failed + 1,
                      }
                    : { errors, failed })(schema.safeParse(x)),
              { errors: [], failed: 0 },
            );
            const passed = schemas.length - failed;
            if (passed !== 1) {
              ctx.addIssue(
                errors.length
                  ? {
                      path: [],
                      code: "invalid_union",
                      errors: [errors],
                      message:
                        "Invalid input: Should pass single schema. Passed " +
                        passed,
                    }
                  : {
                      path: [],
                      code: "custom",
                      errors: [errors],
                      message:
                        "Invalid input: Should pass single schema. Passed " +
                        passed,
                    },
              );
            }
          })
          .describe(
            "GENUI-01: one typed, renderable part of an answer, defined once here. A package returns blocks on `PluginResult.blocks`; the hub validates them, applies the output floor to each string by band, streams each as a `block` turn-stream event and stores them on the turn's `blocks`. Every client renders the same record: the web kit dispatches `kind` to the Element of the same name, Go renders it natively, the robot says `alt` when it has no screen. A client that does not know a `kind` falls back to `alt`. Envelope: `id`, `kind`, `schema_version`, `producer` (package id), `alt` (one plain sentence a screen reader, a TV fallback or the robot can say), optional `min_band`, `provenance`, `created_at`, `hlc` (the clock stamp every synced record carries) and `after_paragraph` (hub-stamped placement in the reply text), and the kind's `props`. Each kind's `props` mirror the props of the kit Element of the same name, so the web render is a pass-through; render-only Element props (visible counts, animation flags, callbacks, nodes) are not part of the record. Prop names are the Element's own (camelCase). Flat, never recursive: no block holds another block. The v1 kinds are a closed, additive list; a later kind is a new enum value and a new `props` shape, never a change to an existing one.",
          ),
      )
      .describe(
        "GENUI-01: typed answer blocks this call returns, in display order. Optional and additive. The hub validates each one, applies the output floor, drops an invalid one, and streams the rest as `block` events. A package may only return kinds its manifest lists in `returns_blocks`.",
      )
      .default([]),
    /**Fix B (docs/dev.md's 'Chat reliability: the 2026-09-07 incident' note): a handler's own typed report that it could not answer (an upstream fetch failure, say) - never present alongside `reply`. Distinct from a thrown exception (which the Tier 1 host maps to a strike and the manifest's fallback_reply already): this is a report of an EXPECTED failure mode a handler catches itself, so the caller can answer with the household-facing fallback without treating the package's own sandbox as unhealthy.*/
    error: z
      .object({
        /**One of spec/errors/errors.json's own codes.*/
        code: z
          .string()
          .describe("One of spec/errors/errors.json's own codes."),
        /**Developer-facing detail, never shown to the household - the household sees the manifest's own fallback_reply or the error catalogue's spoken_fallback instead.*/
        message: z
          .string()
          .describe(
            "Developer-facing detail, never shown to the household - the household sees the manifest's own fallback_reply or the error catalogue's spoken_fallback instead.",
          ),
      })
      .strict()
      .describe(
        "Fix B (docs/dev.md's 'Chat reliability: the 2026-09-07 incident' note): a handler's own typed report that it could not answer (an upstream fetch failure, say) - never present alongside `reply`. Distinct from a thrown exception (which the Tier 1 host maps to a strike and the manifest's fallback_reply already): this is a report of an EXPECTED failure mode a handler catches itself, so the caller can answer with the household-facing fallback without treating the package's own sandbox as unhealthy.",
      )
      .optional(),
  })
  .strict()
  .describe(
    "What a package's handle() (or a recipe's interpreted run) returns. See platform plan 4.9.",
  );
export type PluginResult = z.infer<typeof PluginResult>;
