// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/model-capabilities.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**One catalog entry: a specific model file (or checkpoint set) for one of backend/src/lib/llm.ts's roles, plus what it takes to run it. Platform plan 4.11 names this record ('context, tools, JSON schema, grammar, vision, think-mode key, template source, sampling, engine flags, quality tier, safety notes, licence') for describing catalog model packages and BYO GGUFs; spec/llm/README.md deferred writing it until a real producer (hardware detection) and consumer (the model-selection wizard/settings page) existed. Only the fields those actually use are populated; the rest of the plan's field list stays a named future gap, not guessed at here.*/
export const ModelCapabilities = z
  .object({
    /**Catalog id, e.g. 'qwen3-8b-instruct-q4-k-m'. Stable once published: settings values reference it by this id.*/
    id: z
      .string()
      .regex(new RegExp("^[a-z][a-z0-9-]*$"))
      .describe(
        "Catalog id, e.g. 'qwen3-8b-instruct-q4-k-m'. Stable once published: settings values reference it by this id.",
      ),
    /**Matches backend/src/lib/llm.ts's LlmRole, with one addition ahead of that hub code: turn-signal (SPEC-01, dev.md section 12 part 2, the small classifier heads over the turn's existing embedding that ACT-02 fetches on demand, not wired to a real backend yet, same as image/video below). The Stack roles also include judge, rerank and music. A code review on this migration caught the original wording claiming an exact match already - ACT-02 is what adds turn-signal to LlmRole itself; this is spec-only, declared here first per the migration's own no-hub-code scope.*/
    role: z
      .enum([
        "chat",
        "router",
        "embed",
        "rerank",
        "vision",
        "image",
        "video",
        "music",
        "coding",
        "judge",
        "tts",
        "stt",
        "wakeword",
        "turn-signal",
      ])
      .describe(
        "Matches backend/src/lib/llm.ts's LlmRole, with one addition ahead of that hub code: turn-signal (SPEC-01, dev.md section 12 part 2, the small classifier heads over the turn's existing embedding that ACT-02 fetches on demand, not wired to a real backend yet, same as image/video below). The Stack roles also include judge, rerank and music. A code review on this migration caught the original wording claiming an exact match already - ACT-02 is what adds turn-signal to LlmRole itself; this is spec-only, declared here first per the migration's own no-hub-code scope.",
      ),
    /**Display name, e.g. 'Qwen3 8B Instruct'.*/
    label: z
      .string()
      .min(1)
      .describe("Display name, e.g. 'Qwen3 8B Instruct'."),
    license: z.string().min(1),
    /**Which runtime hosts this model. llama-server and mlx-serve host chat models, sherpa-onnx-node hosts speech-to-text and pocket-tts hosts text-to-speech; comfyui entries are catalog data ahead of that package existing. head (SPEC-01, dev.md section 12 part 2): a small classifier run as a matrix multiply over an embedding the turn already computes, not a served model process at all - ACT-02's own gap when it lands is that this engine kind has no sizing shape yet ($defs/sizing below only covers transformer_gguf and diffusion).*/
    engine: z
      .enum([
        "llama-server",
        "mlx-serve",
        "comfyui",
        "sherpa-onnx-node",
        "pocket-tts",
        "head",
      ])
      .describe(
        "Which runtime hosts this model. llama-server and mlx-serve host chat models, sherpa-onnx-node hosts speech-to-text and pocket-tts hosts text-to-speech; comfyui entries are catalog data ahead of that package existing. head (SPEC-01, dev.md section 12 part 2): a small classifier run as a matrix multiply over an embedding the turn already computes, not a served model process at all - ACT-02's own gap when it lands is that this engine kind has no sizing shape yet ($defs/sizing below only covers transformer_gguf and diffusion).",
      ),
    /**False for a role with no real backend yet (image, video): the entry documents the decided pick without claiming it can be selected and run today.*/
    implemented: z
      .boolean()
      .describe(
        "False for a role with no real backend yet (image, video): the entry documents the decided pick without claiming it can be selected and run today.",
      ),
    /**Last date represented in this model's training data, when the model publisher provides one.*/
    model_cutoff: z
      .string()
      .date()
      .describe(
        "Last date represented in this model's training data, when the model publisher provides one.",
      )
      .optional(),
    /**TIER-SPEC-01 (tier-families F1). The model family, such as `chatterbox` or `qwen3`. The AI and models dialogs group candidates by it, and a swap inside one family is the `family` switch cost (vocab/resource-tiers.json). Absent means a family of one.*/
    family: z
      .string()
      .regex(new RegExp("^[a-z][a-z0-9-]*$"))
      .describe(
        "TIER-SPEC-01 (tier-families F1). The model family, such as `chatterbox` or `qwen3`. The AI and models dialogs group candidates by it, and a swap inside one family is the `family` switch cost (vocab/resource-tiers.json). Absent means a family of one.",
      )
      .optional(),
    quality_tier: z.enum(["draft", "standard", "high"]).optional(),
    tags: z.array(z.string()).optional(),
    /**Short, dad-readable upsides shown in the model-selection wizard.*/
    pros: z
      .array(z.string())
      .describe(
        "Short, dad-readable upsides shown in the model-selection wizard.",
      )
      .optional(),
    /**Short, dad-readable tradeoffs shown in the model-selection wizard.*/
    cons: z
      .array(z.string())
      .describe(
        "Short, dad-readable tradeoffs shown in the model-selection wizard.",
      )
      .optional(),
    safety_notes: z.string().optional(),
    /**Absent for a placeholder entry with nowhere to download from yet.*/
    download: z
      .object({
        url: z.string().url(),
        sha256: z.string().regex(new RegExp("^[a-f0-9]{64}$")),
        approx_bytes: z.number().int().gte(1),
      })
      .strict()
      .describe(
        "Absent for a placeholder entry with nowhere to download from yet.",
      )
      .optional(),
    /**MODEL-ADD-01: 'shipped' for a record in Home's catalog, 'added' for one an admin added from a Hugging Face link. Absent means shipped.*/
    origin: z
      .enum(["shipped", "added"])
      .describe(
        "MODEL-ADD-01: 'shipped' for a record in Home's catalog, 'added' for one an admin added from a Hugging Face link. Absent means shipped.",
      )
      .optional(),
    /**MODEL-ADD-01: the person id of the admin who added the model. Present only when origin is 'added'. Never written to a log line or an admin status line.*/
    added_by: z
      .string()
      .min(1)
      .describe(
        "MODEL-ADD-01: the person id of the admin who added the model. Present only when origin is 'added'. Never written to a log line or an admin status line.",
      )
      .optional(),
    /**MODEL-ADD-01: when an admin added the model. Present only when origin is 'added'.*/
    added_at: z
      .string()
      .datetime({ offset: true })
      .describe(
        "MODEL-ADD-01: when an admin added the model. Present only when origin is 'added'.",
      )
      .optional(),
    /**MODEL-ADD-01 and design rule 3: the sampling this model runs on. Every field but source is optional and a missing field sends nothing, so the engine's own default applies. 'source' names where the values came from.*/
    sampling: z
      .object({
        temperature: z.number().gte(0).lte(2).optional(),
        top_p: z.number().gte(0).lte(1).optional(),
        top_k: z.number().int().gte(0).optional(),
        min_p: z.number().gte(0).lte(1).optional(),
        presence_penalty: z.number().gte(-2).lte(2).optional(),
        xtc_probability: z.number().gte(0).lte(1).optional(),
        xtc_threshold: z.number().gte(0).lte(1).optional(),
        dry_multiplier: z.number().gte(0).optional(),
        dry_base: z.number().gte(0).optional(),
        dry_allowed_length: z.number().int().gte(0).optional(),
        source: z.string().min(1),
      })
      .strict()
      .describe(
        "MODEL-ADD-01 and design rule 3: the sampling this model runs on. Every field but source is optional and a missing field sends nothing, so the engine's own default applies. 'source' names where the values came from.",
      )
      .optional(),
    /**VISION-01a: present when this model file is proven to read pictures, and absent for a text-only model. It names the multimodal projector the engine loads beside the weights (llama-server's --mmproj), so declaring image input without its projector cannot validate. A host offers picture input only when the role's selected model carries this field and the role is healthy, never by model id (Home rule 8).*/
    image_input: z
      .object({
        /**One file a model needs beside its weights, pinned by URL, sha256 and size; never selectable alone.*/
        projector: z
          .object({
            /**The file name as published, e.g. 'mmproj-Qwen3VL-4B-Instruct-Q8_0.gguf'.*/
            file: z
              .string()
              .min(1)
              .describe(
                "The file name as published, e.g. 'mmproj-Qwen3VL-4B-Instruct-Q8_0.gguf'.",
              ),
            download: z
              .object({
                url: z.string().url(),
                sha256: z.string().regex(new RegExp("^[a-f0-9]{64}$")),
                approx_bytes: z.number().int().gte(1),
              })
              .strict(),
          })
          .strict()
          .describe(
            "One file a model needs beside its weights, pinned by URL, sha256 and size; never selectable alone.",
          ),
      })
      .strict()
      .describe(
        "VISION-01a: present when this model file is proven to read pictures, and absent for a text-only model. It names the multimodal projector the engine loads beside the weights (llama-server's --mmproj), so declaring image input without its projector cannot validate. A host offers picture input only when the role's selected model carries this field and the role is healthy, never by model id (Home rule 8).",
      )
      .optional(),
    /**VISION-02a: whether this model can reason before it answers, declared by the record and never inferred from a model id (Home rule 8). 'switchable' means a turn can ask for thinking or not (Qwen3's hybrid template); 'none' means the model has no thinking mode (an Instruct edition such as Qwen3-VL-8B-Instruct), so a host offers no thinking control and never asks for it; 'always' means the template opens a reasoning block on every turn (a Thinking edition) and a request cannot turn it off. Absent on a record written before this field: the turn budget's thinking_budget_tokens_toggled decides (above 0 reads as switchable, 0 or no budget as none).*/
    thinking_mode: z
      .enum(["switchable", "none", "always"])
      .describe(
        "VISION-02a: whether this model can reason before it answers, declared by the record and never inferred from a model id (Home rule 8). 'switchable' means a turn can ask for thinking or not (Qwen3's hybrid template); 'none' means the model has no thinking mode (an Instruct edition such as Qwen3-VL-8B-Instruct), so a host offers no thinking control and never asks for it; 'always' means the template opens a reasoning block on every turn (a Thinking edition) and a request cannot turn it off. Absent on a record written before this field: the turn budget's thinking_budget_tokens_toggled decides (above 0 reads as switchable, 0 or no budget as none).",
      )
      .optional(),
    sizing: z.any().superRefine((x, ctx) => {
      const schemas = [
        z
          .object({
            kind: z.literal("transformer_gguf"),
            param_count_billion: z.number().gt(0),
            /**e.g. 4 for Q4_K_M, 8 for Q8_0.*/
            bits_per_weight: z
              .number()
              .gt(0)
              .describe("e.g. 4 for Q4_K_M, 8 for Q8_0."),
            /**GGUF block metadata/scales over raw bit-packing (~0.05 for Q8_0, ~0.10 for Q4_K_M).*/
            gguf_overhead_fraction: z
              .number()
              .gte(0)
              .describe(
                "GGUF block metadata/scales over raw bit-packing (~0.05 for Q8_0, ~0.10 for Q4_K_M).",
              )
              .default(0.1),
            num_layers: z.number().int().gt(0),
            /**GQA key/value head count, not total attention heads. Using num_heads here overestimates KV cache by the GQA ratio.*/
            num_kv_heads: z
              .number()
              .int()
              .gt(0)
              .describe(
                "GQA key/value head count, not total attention heads. Using num_heads here overestimates KV cache by the GQA ratio.",
              ),
            head_dim: z.number().int().gt(0),
            max_context: z.number().int().gt(0),
          })
          .strict(),
        z
          .object({
            kind: z.literal("diffusion"),
            /**Measured/vendor-reported working VRAM for one generation at the checkpoint's normal resolution, not just the file size.*/
            approx_vram_bytes: z
              .number()
              .int()
              .gte(1)
              .describe(
                "Measured/vendor-reported working VRAM for one generation at the checkpoint's normal resolution, not just the file size.",
              ),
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
                  "Invalid input: Should pass single schema. Passed " + passed,
              }
            : {
                path: [],
                code: "custom",
                errors: [errors],
                message:
                  "Invalid input: Should pass single schema. Passed " + passed,
              },
        );
      }
    }),
    /**Recorded footprints for this model, newest first. A planner uses a measured entry before a dry-run one before an estimated one.*/
    footprints: z
      .array(
        z
          .object({
            bytes: z.number().int().gt(0),
            context_tokens: z.number().int().gt(0),
            /**Element type of the KV cache (the per-token attention memory) for llama.cpp-family engines. f16 is the default. q8_0 and q4_0 are block-quantized (34 bytes per 32 elements and 18 bytes per 32 elements, respectively).*/
            kv_cache_type: z
              .enum(["f16", "q8_0", "q4_0"])
              .describe(
                "Element type of the KV cache (the per-token attention memory) for llama.cpp-family engines. f16 is the default. q8_0 and q4_0 are block-quantized (34 bytes per 32 elements and 18 bytes per 32 elements, respectively).",
              ),
            /**measured means read from a real load; dry-run means the engine's own fit tool; estimated means computed from a file header.*/
            source: z
              .enum(["measured", "dry-run", "estimated"])
              .describe(
                "measured means read from a real load; dry-run means the engine's own fit tool; estimated means computed from a file header.",
              ),
            /**The engine or estimator that produced the number, and its exact version.*/
            tool: z
              .object({ name: z.string().min(1), version: z.string().min(1) })
              .strict()
              .describe(
                "The engine or estimator that produced the number, and its exact version.",
              ),
            measured_at: z.string().date(),
            /**A sanitized description of the machine the number applies to, such as '24 GB Apple silicon laptop', never a hostname, address or person's name. An estimate also depends on the machine: unified versus separate GPU memory, and how many layers are offloaded.*/
            hardware: z
              .string()
              .max(120)
              .describe(
                "A sanitized description of the machine the number applies to, such as '24 GB Apple silicon laptop', never a hostname, address or person's name. An estimate also depends on the machine: unified versus separate GPU memory, and how many layers are offloaded.",
              ),
          })
          .strict()
          .describe(
            "One recorded or estimated memory footprint of a model at one context length.",
          ),
      )
      .describe(
        "Recorded footprints for this model, newest first. A planner uses a measured entry before a dry-run one before an estimated one.",
      )
      .optional(),
    /**U2's per-model tool-calling budget (home/docs/plans/turn-machine-state-record-2026-09-22.md, 'The budget record'): how many tool rounds the model may take, the maximum number of measured tools Home may offer, whether the always-search interim rule is on, whether the model may drive a second machine transition (false on the robot's Pi), the context and thinking-token allowances, each node's deadline, and the measured numbers ARCH-MEASURE-01 records this budget under. Absent for a chat model with no measured record yet; turnNext.ts then runs it with model_transitions false.*/
    turn_budget: z
      .object({
        /**Tool rounds the model may take in one turn (turn-machine-state-record-2026-09-22.md's TurnBudget.rounds).*/
        rounds: z
          .union([z.literal(0), z.literal(1), z.literal(2)])
          .describe(
            "Tool rounds the model may take in one turn (turn-machine-state-record-2026-09-22.md's TurnBudget.rounds).",
          ),
        /**RESEARCH-TIER-01: tool rounds an adult's written turn may take when the person picked Thinking for that message. Absent means the model has no Thinking research depth and the turn keeps `rounds`.*/
        rounds_thinking: z
          .number()
          .int()
          .gte(0)
          .lte(12)
          .describe(
            "RESEARCH-TIER-01: tool rounds an adult's written turn may take when the person picked Thinking for that message. Absent means the model has no Thinking research depth and the turn keeps `rounds`.",
          )
          .optional(),
        /**RESEARCH-TIER-01: tool rounds an adult's written turn may take when the person picked Max for that message. Absent means the model has no Max research depth and the turn keeps `rounds` (or `rounds_thinking` when Thinking is also on).*/
        rounds_max: z
          .number()
          .int()
          .gte(0)
          .lte(12)
          .describe(
            "RESEARCH-TIER-01: tool rounds an adult's written turn may take when the person picked Max for that message. Absent means the model has no Max research depth and the turn keeps `rounds` (or `rounds_thinking` when Thinking is also on).",
          )
          .optional(),
        /**TOOL-OFFER-01: maximum measured tool definitions this model may receive in one adult written turn. Home fails closed when the derived offer set exceeds this cap; it never trims the set silently.*/
        max_tools: z
          .number()
          .int()
          .gte(0)
          .lte(16)
          .describe(
            "TOOL-OFFER-01: maximum measured tool definitions this model may receive in one adult written turn. Home fails closed when the derived offer set exceeds this cap; it never trims the set silently.",
          )
          .optional(),
        /**Deprecated by TOOL-OFFER-01. Retained as optional migration compatibility only; Home derives tool offers from installed manifests and max_tools.*/
        tools_offered: z
          .array(z.string())
          .describe(
            "Deprecated by TOOL-OFFER-01. Retained as optional migration compatibility only; Home derives tool offers from installed manifests and max_tools.",
          )
          .optional(),
        /**MODEL-BG-SPEC-01: whether the model may run unattended background turns (the heartbeat, errands, price watches), the ones no person is waiting on. Optional, and absent means false. A model with no record, or a record with no turn_budget, is treated as false too (org rule 8, fail safe): an unattended turn never starts on a model nobody has measured.*/
        background_turns: z
          .boolean()
          .describe(
            "MODEL-BG-SPEC-01: whether the model may run unattended background turns (the heartbeat, errands, price watches), the ones no person is waiting on. Optional, and absent means false. A model with no record, or a record with no turn_budget, is treated as false too (org rule 8, fail safe): an unattended turn never starts on a model nobody has measured.",
          )
          .default(false),
        /**STRICT-ARGS-01: whether the engine enforces a tool's argument schema at sample time when the tool definition carries `strict: true` (enum values, required and extra keys cannot be broken by the model). Home sets `strict: true` on this model's tool definitions only when this is true. Optional, and absent means false: a model nobody has probed is sent no flag (org rule 8, fail safe). Measured 2026-12-07 on the Stack chat engine: 0 of 42 forced and automatic calls broke an enum with the flag, 10 of 30 forced calls broke it without.*/
        strict_tool_args: z
          .boolean()
          .describe(
            "STRICT-ARGS-01: whether the engine enforces a tool's argument schema at sample time when the tool definition carries `strict: true` (enum values, required and extra keys cannot be broken by the model). Home sets `strict: true` on this model's tool definitions only when this is true. Optional, and absent means false: a model nobody has probed is sent no flag (org rule 8, fail safe). Measured 2026-12-07 on the Stack chat engine: 0 of 42 forced and automatic calls broke an enum with the flag, 10 of 30 forced calls broke it without.",
          )
          .default(false),
        /**The interim rule (simple-turn-pipeline-2026-09-22.md point 3): a question whose target is the world runs the model call with tool_choice required over the search tool.*/
        always_search: z
          .boolean()
          .describe(
            "The interim rule (simple-turn-pipeline-2026-09-22.md point 3): a question whose target is the world runs the model call with tool_choice required over the search tool.",
          ),
        /**Whether the model may drive the machine's second transition (a tool round). False on the robot's Pi and any model with no measured record; the model node then runs with tool_choice none and the machine goes straight to answer.*/
        model_transitions: z
          .boolean()
          .describe(
            "Whether the model may drive the machine's second transition (a tool round). False on the robot's Pi and any model with no measured record; the model node then runs with tool_choice none and the machine goes straight to answer.",
          ),
        context_tokens: z.number().int().gt(0),
        /**THINK-DEFAULT-01 (home/docs/dev.md 'U6 rerun ruling' (b) 1): the default for an ordinary turn - 0 on every real budget, so thinking is off unless the person turns it on for that turn (RESP-04's composer toggle). Reasoning is a second output, never the budget's own default.*/
        thinking_budget_tokens: z
          .number()
          .int()
          .gte(0)
          .describe(
            "THINK-DEFAULT-01 (home/docs/dev.md 'U6 rerun ruling' (b) 1): the default for an ordinary turn - 0 on every real budget, so thinking is off unless the person turns it on for that turn (RESP-04's composer toggle). Reasoning is a second output, never the budget's own default.",
          ),
        /**THINK-DEFAULT-01: the value used for a turn where the person explicitly toggled thinking on (the composer's RESP-04 toggle, the old path's own `thinking` request field, mirrored onto the new path's RunTurnNextOpts.thinking). Kept as its own field, per model, rather than a single hardcoded constant, since a different chat model may reason usefully at a different token count.*/
        thinking_budget_tokens_toggled: z
          .number()
          .int()
          .gte(0)
          .describe(
            "THINK-DEFAULT-01: the value used for a turn where the person explicitly toggled thinking on (the composer's RESP-04 toggle, the old path's own `thinking` request field, mirrored onto the new path's RunTurnNextOpts.thinking). Kept as its own field, per model, rather than a single hardcoded constant, since a different chat model may reason usefully at a different token count.",
          ),
        /**GROUND-01 (home/docs/plans/turn-machine-state-record-2026-09-22.md, 'Reasoning is a second output'): whether the model node even asks the engine to think on a minor's turn - false by default, so a minor's turn sends thinking:false regardless of thinking_budget_tokens. This is a cost control, not the safety gate: a minor's turn never emits or persists reasoning either way (context.ts's decideReasoning() forces reasoning.emit false from the age band alone), so turning this on only spends the tokens on a span the household will never see or keep.*/
        thinking_for_minors: z
          .boolean()
          .describe(
            "GROUND-01 (home/docs/plans/turn-machine-state-record-2026-09-22.md, 'Reasoning is a second output'): whether the model node even asks the engine to think on a minor's turn - false by default, so a minor's turn sends thinking:false regardless of thinking_budget_tokens. This is a cost control, not the safety gate: a minor's turn never emits or persists reasoning either way (context.ts's decideReasoning() forces reasoning.emit false from the age band alone), so turning this on only spends the tokens on a span the household will never see or keep.",
          ),
        /**The reply floor (home/docs/plans/turn-machine-state-record-2026-09-22.md, 'The reply floor', owner's rule 2026-09-23): the most visible tokens one written adult reply may take - a guard against a reply that never stops, never a length target (the written plan's own length numbers, register.ts's writtenBudgetFor, are room the model's own end-of-reply decides inside, not a ceiling read out in full every time). Per model, since how long a reply may run before it has plainly run away depends on the model, not the turn; sized so this ceiling plus thinking_budget_tokens_toggled (when the person turns thinking on) still fits inside context_tokens alongside the prompt. The spoken and glance classes, and a child's turn, keep their own act-and-word-based caps instead - the floor is a written-class-only, adult-only backstop, the same role FORCED-CALL-01's own cap plays for a runaway forced call.*/
        reply_ceiling_tokens: z
          .number()
          .int()
          .gte(1)
          .describe(
            "The reply floor (home/docs/plans/turn-machine-state-record-2026-09-22.md, 'The reply floor', owner's rule 2026-09-23): the most visible tokens one written adult reply may take - a guard against a reply that never stops, never a length target (the written plan's own length numbers, register.ts's writtenBudgetFor, are room the model's own end-of-reply decides inside, not a ceiling read out in full every time). Per model, since how long a reply may run before it has plainly run away depends on the model, not the turn; sized so this ceiling plus thinking_budget_tokens_toggled (when the person turns thinking on) still fits inside context_tokens alongside the prompt. The spoken and glance classes, and a child's turn, keep their own act-and-word-based caps instead - the floor is a written-class-only, adult-only backstop, the same role FORCED-CALL-01's own cap plays for a runaway forced call.",
          ),
        /**Per-node deadlines in milliseconds (simple-turn-pipeline-2026-09-22.md section 11: 'every node has a deadline, and it can be cut').*/
        deadlines_ms: z
          .object({
            model: z.number().int().gt(0),
            tool: z.number().int().gt(0),
            total: z.number().int().gt(0),
          })
          .strict()
          .describe(
            "Per-node deadlines in milliseconds (simple-turn-pipeline-2026-09-22.md section 11: 'every node has a deadline, and it can be cut').",
          ),
        /**ARCH-MEASURE-01's numbers for this model, recorded with the budget they set.*/
        measured: z
          .object({
            /**Fraction of negative-corpus turns the model called a tool on when it should not have.*/
            false_call_rate: z
              .number()
              .gte(0)
              .lte(1)
              .describe(
                "Fraction of negative-corpus turns the model called a tool on when it should not have.",
              ),
            /**Fraction of world-question turns the model answered from memory instead of a fitting search.*/
            inverse_miss_rate: z
              .number()
              .gte(0)
              .lte(1)
              .describe(
                "Fraction of world-question turns the model answered from memory instead of a fitting search.",
              ),
            /**Query-rewrite bench pass rate: the model's own search words carry the referent from a pronoun in the second turn.*/
            rewrite_pass_rate: z
              .number()
              .gte(0)
              .lte(1)
              .describe(
                "Query-rewrite bench pass rate: the model's own search words carry the referent from a pronoun in the second turn.",
              ),
            /**What corpus, date, and repeat count the measured numbers are from, e.g. 'ARCH-MEASURE-01, tool-calling bench, 2026-09-22, 50 repeats'.*/
            on: z
              .string()
              .min(1)
              .describe(
                "What corpus, date, and repeat count the measured numbers are from, e.g. 'ARCH-MEASURE-01, tool-calling bench, 2026-09-22, 50 repeats'.",
              ),
          })
          .strict()
          .describe(
            "ARCH-MEASURE-01's numbers for this model, recorded with the budget they set.",
          ),
      })
      .strict()
      .describe(
        "U2's per-model tool-calling budget (home/docs/plans/turn-machine-state-record-2026-09-22.md, 'The budget record'): how many tool rounds the model may take, the maximum number of measured tools Home may offer, whether the always-search interim rule is on, whether the model may drive a second machine transition (false on the robot's Pi), the context and thinking-token allowances, each node's deadline, and the measured numbers ARCH-MEASURE-01 records this budget under. Absent for a chat model with no measured record yet; turnNext.ts then runs it with model_transitions false.",
      )
      .optional(),
  })
  .strict()
  .describe(
    "One catalog entry: a specific model file (or checkpoint set) for one of backend/src/lib/llm.ts's roles, plus what it takes to run it. Platform plan 4.11 names this record ('context, tools, JSON schema, grammar, vision, think-mode key, template source, sampling, engine flags, quality tier, safety notes, licence') for describing catalog model packages and BYO GGUFs; spec/llm/README.md deferred writing it until a real producer (hardware detection) and consumer (the model-selection wizard/settings page) existed. Only the fields those actually use are populated; the rest of the plan's field list stays a named future gap, not guessed at here.",
  );
export type ModelCapabilities = z.infer<typeof ModelCapabilities>;
