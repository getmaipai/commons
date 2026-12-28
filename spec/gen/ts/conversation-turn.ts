// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/conversation-turn.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**SPEC-01 (dev.md section 12, 'What exists today': 'conversation_turns is hub-internal while the conversation spec says robot turns sync through the hub: a shared turn record is a debt this item pays, because the signal has to live on it'). One completed turn, spec-shaped so the hub and the robot agree on its fields (backend/src/db/schema.ts's own conversationTurns table stays the hub's storage; this is the shape a sync payload and a fixture agree on, additive to what that table already carries - the fields this migration adds are signal, plan, subjects, outcomes typed, document, review_id and notice_ids; ACT-01 onward writes them, no writer yet). `signal` is required (ACT-01 computes it for every turn, package and command turns included, before routing); `plan`, `subjects`, `outcomes`, `document`, `review_id` and `notice_ids` stay null until the items that write them (ACT-03, CHAT-13, existing package handling, COMP-01, REVIEW-01, AGE-02) land.*/
export const ConversationTurn = z
  .object({
    id: z.string().regex(new RegExp("^turn-[a-z0-9]{6,}$")),
    conversation_id: z.string().regex(new RegExp("^conv-[a-z0-9]{6,}$")),
    /**The chosen turn this record branches from, or null for the conversation's first turn. Sibling alternatives share the same parent; a linear follow-up points at the latest chosen turn.*/
    parent_turn_id: z
      .union([
        z
          .string()
          .regex(new RegExp("^turn-[a-z0-9]{6,}$"))
          .describe(
            "The chosen turn this record branches from, or null for the conversation's first turn. Sibling alternatives share the same parent; a linear follow-up points at the latest chosen turn.",
          ),
        z
          .null()
          .describe(
            "The chosen turn this record branches from, or null for the conversation's first turn. Sibling alternatives share the same parent; a linear follow-up points at the latest chosen turn.",
          ),
      ])
      .describe(
        "The chosen turn this record branches from, or null for the conversation's first turn. Sibling alternatives share the same parent; a linear follow-up points at the latest chosen turn.",
      )
      .default(null),
    /**Whether this turn is the selected sibling in its branch slot. Exactly one sibling is chosen locally; a merge resolves concurrent choices by the latest HLC.*/
    branch_chosen: z
      .boolean()
      .describe(
        "Whether this turn is the selected sibling in its branch slot. Exactly one sibling is chosen locally; a merge resolves concurrent choices by the latest HLC.",
      )
      .default(true),
    /**Who spoke, captured at write time (a role can change later).*/
    person: z
      .string()
      .regex(new RegExp("^person-[a-z0-9]{6,}$"))
      .describe("Who spoke, captured at write time (a role can change later)."),
    surface: z.enum(["chat", "overlay", "pod", "robot", "tv", "phone"]),
    user_text: z.string(),
    reply_text: z.string(),
    /**Matches backend/src/wire.ts's TurnValue.source.*/
    source: z
      .enum([
        "safety_refuse",
        "plugin",
        "plugin_error",
        "command",
        "command_error",
        "model",
        "confirm",
        "policy",
      ])
      .describe("Matches backend/src/wire.ts's TurnValue.source."),
    /**SPEC-01 (dev.md section 12, 'The act and the emotion of a turn, and the register they drive'). What kind of turn a person just made and how it felt, computed once by classifyTurnSignal() before the model runs and frozen on the turn (never recomputed later, so the judge and REVIEW-01 read what the engine believed at the time). A value shape, not its own synced row: it is carried on conversation-turn.schema.json's own `signal` field, the one record the hub and the robot both sync. `expressed_emotion` is named for exactly what it is - what the words express - because the engine never states an inferred feeling back to the person as if it knew their inner state.*/
    signal: z
      .object({
        /**The clause that determines the immediate response, by a fixed precedence: directive, question, commissive, inform, then the management acts.*/
        primary_act: z
          .enum([
            "inform",
            "question",
            "directive",
            "commissive",
            "greeting",
            "closing",
            "backchannel",
          ])
          .describe(
            "The clause that determines the immediate response, by a fixed precedence: directive, question, commissive, inform, then the management acts.",
          ),
        /**The other clauses' acts, ordered, so a turn with more than one request keeps every one of them ('add milk, and when is Pippa's appointment').*/
        secondary_acts: z
          .array(
            z
              .enum([
                "inform",
                "question",
                "directive",
                "commissive",
                "greeting",
                "closing",
                "backchannel",
              ])
              .describe(
                "DailyDialog's four (inform, question, directive, commissive) plus the three management acts the findings need (greeting, closing, backchannel), which DailyDialog folds into inform.",
              ),
          )
          .describe(
            "The other clauses' acts, ordered, so a turn with more than one request keeps every one of them ('add milk, and when is Pippa's appointment').",
          )
          .default([]),
        /**Closed EMO-MAP-01 label vocabulary. The model chooses the expressed label; the robot maps it to its deterministic primitive.*/
        expressed_emotion: z
          .enum([
            "neutral",
            "happiness",
            "surprise",
            "sadness",
            "anger",
            "disgust",
            "fear",
            "happy",
            "excited",
            "curious",
            "surprised",
            "thinking",
            "gentle",
            "sad",
            "confused",
            "proud",
            "tired",
            "playful",
          ])
          .describe(
            "Closed EMO-MAP-01 label vocabulary. The model chooses the expressed label; the robot maps it to its deterministic primitive.",
          ),
        /**Deterministic from surface cues (capitals, repeated punctuation, an expletive, a repeated word, a strong intensifier), never a classifier's own confidence read as intensity.*/
        emotion_intensity: z
          .enum(["none", "low", "moderate", "high"])
          .describe(
            "Deterministic from surface cues (capitals, repeated punctuation, an expletive, a repeated word, a strong intensifier), never a classifier's own confidence read as intensity.",
          ),
        /**Whom or what the turn is about, as the memory paths and the turn machine's interim rule read it: the emotion's target on an emotional turn (anger at the hub and sadness about oneself drive different moves and different memory), the question's referent on a question. `computed` (SIGNAL-02, 2026-09-23): the hub's own clock, calculator or converter answers the turn with no lookup: arithmetic, a percentage, a unit or currency conversion, the time or date in a place, a date difference. The interim rule forces a web search on `world` only; a `computed` turn is answered by the commands node's own compute and clock openers or by the model choosing the compute tool under `auto`, never by a search.*/
        target: z
          .enum(["self", "other", "hub", "world", "computed"])
          .describe(
            "Whom or what the turn is about, as the memory paths and the turn machine's interim rule read it: the emotion's target on an emotional turn (anger at the hub and sadness about oneself drive different moves and different memory), the question's referent on a question. `computed` (SIGNAL-02, 2026-09-23): the hub's own clock, calculator or converter answers the turn with no lookup: arithmetic, a percentage, a unit or currency conversion, the time or date in a place, a date difference. The interim rule forces a web search on `world` only; a `computed` turn is answered by the commands node's own compute and clock openers or by the model choosing the compute tool under `auto`, never by a search.",
          ),
        /**Orthogonal to the act: 'no, Friday, not Thursday' is still an inform. CHAT-13's rejected-subject rule and the memory supersede path read this.*/
        repair: z
          .enum(["none", "correction", "retraction"])
          .describe(
            "Orthogonal to the act: 'no, Friday, not Thursday' is still an inform. CHAT-13's rejected-subject rule and the memory supersede path read this.",
          ),
        /**NAT-06b. Whether the person asked for advice (`yes`: 'what should I do', 'any advice') or asked to be heard instead (`no`: 'I just need to vent', 'I don't want advice'). Absent when the turn said neither, which is the usual case: precision wins, so the field is never guessed from tone. The reply plan reads it on an emotional turn only.*/
        wants_advice: z
          .enum(["yes", "no"])
          .describe(
            "NAT-06b. Whether the person asked for advice (`yes`: 'what should I do', 'any advice') or asked to be heard instead (`no`: 'I just need to vent', 'I don't want advice'). Absent when the turn said neither, which is the usual case: precision wins, so the field is never guessed from tone. The reply plan reads it on an emotional turn only.",
          )
          .optional(),
        /**NAT-07b. True when the turn carries no task of its own: a bare greeting or a check-in with nothing asked (`hey`, `good morning`, `I'm back`). Absent otherwise, which is the usual case. The conversation opening item is eligible only on a turn that sets it, so a person who opens with a real question is never met with a remembered thread first.*/
        no_task: z
          .boolean()
          .describe(
            "NAT-07b. True when the turn carries no task of its own: a bare greeting or a check-in with nothing asked (`hey`, `good morning`, `I'm back`). Absent otherwise, which is the usual case. The conversation opening item is eligible only on a turn that sets it, so a person who opens with a real question is never met with a remembered thread first.",
          )
          .optional(),
        /**Whether the turn leans on a previous turn (a bare pronoun, ellipsis, a reflected question), read from CHAT-13's resolver, never recomputed here. Absent (null) until CHAT-13 lands; the coherence review states this explicitly on the schema rather than leaving it implied.*/
        refers_to_prior: z
          .union([
            z
              .boolean()
              .describe(
                "Whether the turn leans on a previous turn (a bare pronoun, ellipsis, a reflected question), read from CHAT-13's resolver, never recomputed here. Absent (null) until CHAT-13 lands; the coherence review states this explicitly on the schema rather than leaving it implied.",
              ),
            z
              .null()
              .describe(
                "Whether the turn leans on a previous turn (a bare pronoun, ellipsis, a reflected question), read from CHAT-13's resolver, never recomputed here. Absent (null) until CHAT-13 lands; the coherence review states this explicitly on the schema rather than leaving it implied.",
              ),
          ])
          .describe(
            "Whether the turn leans on a previous turn (a bare pronoun, ellipsis, a reflected question), read from CHAT-13's resolver, never recomputed here. Absent (null) until CHAT-13 lands; the coherence review states this explicitly on the schema rather than leaving it implied.",
          )
          .default(null),
        clauses: z
          .array(
            z
              .object({
                /**The character range of this clause within the turn's utterance text, from the same split utteranceShape() already makes.*/
                range: z
                  .object({
                    start: z.number().int().gte(0),
                    end: z.number().int().gte(0),
                  })
                  .strict()
                  .describe(
                    "The character range of this clause within the turn's utterance text, from the same split utteranceShape() already makes.",
                  ),
                /**DailyDialog's four (inform, question, directive, commissive) plus the three management acts the findings need (greeting, closing, backchannel), which DailyDialog folds into inform.*/
                act: z
                  .enum([
                    "inform",
                    "question",
                    "directive",
                    "commissive",
                    "greeting",
                    "closing",
                    "backchannel",
                  ])
                  .describe(
                    "DailyDialog's four (inform, question, directive, commissive) plus the three management acts the findings need (greeting, closing, backchannel), which DailyDialog folds into inform.",
                  ),
                /**Whose claim a clause is, and how literally to take it. `unknown` writes nothing about anyone (MEM-06): precision wins on an uncertain label.*/
                stance: z
                  .enum([
                    "asserted",
                    "reported",
                    "quoted",
                    "hypothetical",
                    "joke",
                    "unknown",
                  ])
                  .describe(
                    "Whose claim a clause is, and how literally to take it. `unknown` writes nothing about anyone (MEM-06): precision wins on an uncertain label.",
                  ),
                /**Who or what a clause is about. A reference into the turn's own SubjectRef list (subject-ref.schema.json), never a third name-carrying shape: `named` repeats the entity id a SubjectRef on the same turn already resolved.*/
                subject: z
                  .any()
                  .superRefine((x, ctx) => {
                    const schemas = [
                      z.object({ kind: z.literal("speaker") }).strict(),
                      z.object({ kind: z.literal("household") }).strict(),
                      z.object({ kind: z.literal("world") }).strict(),
                      z
                        .object({ kind: z.literal("computed") })
                        .strict()
                        .describe(
                          "SIGNAL-02: a clause the hub computes itself (arithmetic, a conversion, the time in a place); the turn's `target` is `computed` when this is the primary clause's subject.",
                        ),
                      z.object({ kind: z.literal("unknown") }).strict(),
                      z
                        .object({
                          kind: z.literal("named"),
                          name: z.string().min(1),
                          /**Null when the name resolved to an unresolved SubjectRef rather than a household entity yet.*/
                          entity_id: z
                            .union([
                              z
                                .string()
                                .regex(new RegExp("^ent-[a-z0-9]{6,}$"))
                                .describe(
                                  "Null when the name resolved to an unresolved SubjectRef rather than a household entity yet.",
                                ),
                              z
                                .null()
                                .describe(
                                  "Null when the name resolved to an unresolved SubjectRef rather than a household entity yet.",
                                ),
                            ])
                            .describe(
                              "Null when the name resolved to an unresolved SubjectRef rather than a household entity yet.",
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
                    "Who or what a clause is about. A reference into the turn's own SubjectRef list (subject-ref.schema.json), never a third name-carrying shape: `named` repeats the entity id a SubjectRef on the same turn already resolved.",
                  ),
                emotion: z.enum([
                  "neutral",
                  "happiness",
                  "surprise",
                  "sadness",
                  "anger",
                  "disgust",
                  "fear",
                ]),
                emotion_intensity: z.enum(["none", "low", "moderate", "high"]),
                confidence: z.number().gte(0).lte(1),
              })
              .strict()
              .describe(
                "One entry per clause (a turn may carry several: 'Pippa said she hates cilantro, but I'd eat it if it were milder' is one turn with a reported clause about Pippa and a hypothetical clause about the speaker). The turn-level fields below are derived from these, never classified separately.",
              ),
          )
          .min(1),
        act_confidence: z.number().gte(0).lte(1),
        emotion_confidence: z.number().gte(0).lte(1),
        /**Which layer of classifyTurnSignal() produced this: protocol state, a high-precision rule, a trained head over the turn's own embedding, or the conservative fallback.*/
        source: z
          .enum(["protocol", "rule", "head", "fallback"])
          .describe(
            "Which layer of classifyTurnSignal() produced this: protocol state, a high-precision rule, a trained head over the turn's own embedding, or the conservative fallback.",
          ),
        /**The artifact's identity (model-capabilities.schema.json's turn-signal role) when source is head, so a persisted signal says what produced it. Null for every other source.*/
        classifier_id: z
          .union([
            z
              .string()
              .describe(
                "The artifact's identity (model-capabilities.schema.json's turn-signal role) when source is head, so a persisted signal says what produced it. Null for every other source.",
              ),
            z
              .null()
              .describe(
                "The artifact's identity (model-capabilities.schema.json's turn-signal role) when source is head, so a persisted signal says what produced it. Null for every other source.",
              ),
          ])
          .describe(
            "The artifact's identity (model-capabilities.schema.json's turn-signal role) when source is head, so a persisted signal says what produced it. Null for every other source.",
          )
          .default(null),
        /**Section 13, the outside review reconciled: the band on the frozen signal, one spec enum every reader (speakerAgeBand(), the ceiling, the plan, the judge, the robot) uses, never the birthday or a numeric age on a turn.*/
        age_band: z
          .enum(["child", "teen", "adult"])
          .describe(
            "Section 13, the outside review reconciled: the band on the frozen signal, one spec enum every reader (speakerAgeBand(), the ceiling, the plan, the judge, the robot) uses, never the birthday or a numeric age on a turn.",
          ),
        /**identified_profile: the band came from a signed-in or identified person's role and birthday. unknown_speaker_default: an unidentified or low-confidence speaker on a shared surface, given the strictest applicable policy (COMP-06, section 13 part 6) - the child band, until the person is identified.*/
        age_band_basis: z
          .enum(["identified_profile", "unknown_speaker_default"])
          .describe(
            "identified_profile: the band came from a signed-in or identified person's role and birthday. unknown_speaker_default: an unidentified or low-confidence speaker on a shared surface, given the strictest applicable policy (COMP-06, section 13 part 6) - the child band, until the person is identified.",
          ),
      })
      .strict()
      .describe(
        "SPEC-01 (dev.md section 12, 'The act and the emotion of a turn, and the register they drive'). What kind of turn a person just made and how it felt, computed once by classifyTurnSignal() before the model runs and frozen on the turn (never recomputed later, so the judge and REVIEW-01 read what the engine believed at the time). A value shape, not its own synced row: it is carried on conversation-turn.schema.json's own `signal` field, the one record the hub and the robot both sync. `expressed_emotion` is named for exactly what it is - what the words express - because the engine never states an inferred feeling back to the person as if it knew their inner state.",
      ),
    plan: z
      .union([
        z
          .object({
            moves: z
              .object({
                /**A short reaction to the emotion or the news.*/
                react: z
                  .enum(["required", "allowed", "forbidden"])
                  .describe("A short reaction to the emotion or the news."),
                /**An acknowledgment of a marked emotion, ahead of any other content.*/
                care: z
                  .enum(["required", "allowed", "forbidden"])
                  .describe(
                    "An acknowledgment of a marked emotion, ahead of any other content.",
                  ),
                /**The substantive answer or acknowledgment.*/
                say: z
                  .enum(["required", "allowed", "forbidden"])
                  .describe("The substantive answer or acknowledgment."),
                /**Choosing one of several candidates the evidence offers.*/
                pick: z
                  .enum(["required", "allowed", "forbidden"])
                  .describe(
                    "Choosing one of several candidates the evidence offers.",
                  ),
                /**Citing a source, a link, or a document - forbidden on the child band (section 13 part 1).*/
                point: z
                  .enum(["required", "allowed", "forbidden"])
                  .describe(
                    "Citing a source, a link, or a document - forbidden on the child band (section 13 part 1).",
                  ),
                /**A follow-up question.*/
                ask_back: z
                  .enum(["required", "allowed", "forbidden"])
                  .describe("A follow-up question."),
                /**A reciprocal closing.*/
                close: z
                  .enum(["required", "allowed", "forbidden"])
                  .describe("A reciprocal closing."),
                /**AGE-01 (section 13 part 3): naming a trusted adult as the place for what the hub will not decide or recite, rather than pointing to a source. The trusted-adult move, distinct from `point`.*/
                defer: z
                  .enum(["required", "allowed", "forbidden"])
                  .describe(
                    "AGE-01 (section 13 part 3): naming a trusted adult as the place for what the hub will not decide or recite, rather than pointing to a source. The trusted-adult move, distinct from `point`.",
                  ),
                /**CAPTURE-REQ-01 (owner ruling 2026-10-16, allowed for every age band): ask the paired robot for one camera picture during this turn ("what is this?"). Optional; a plan that omits it forbids it. The frame lives only for the turn, is never stored, and the robot shows its Eyes cue while it is taken; the hub keeps a note that a capture happened, with no image; for a child a parent sees that note through the existing person-access path, and for a teen or adult only that person sees it.*/
                capture: z
                  .enum(["required", "allowed", "forbidden"])
                  .describe(
                    'CAPTURE-REQ-01 (owner ruling 2026-10-16, allowed for every age band): ask the paired robot for one camera picture during this turn ("what is this?"). Optional; a plan that omits it forbids it. The frame lives only for the turn, is never stored, and the robot shows its Eyes cue while it is taken; the hub keeps a note that a capture happened, with no image; for a child a parent sees that note through the existing person-access path, and for a teen or adult only that person sees it.',
                  )
                  .optional(),
              })
              .strict(),
            /**Forbidden under every negative-emotion override and on the child band whenever a negative emotion or a harm/illness/death/living-thing question is in play (section 13 part 1).*/
            playfulness: z
              .enum(["allowed", "forbidden"])
              .describe(
                "Forbidden under every negative-emotion override and on the child band whenever a negative emotion or a harm/illness/death/living-thing question is in play (section 13 part 1).",
              ),
            max_sentences: z.number().int().gte(1),
            max_words: z.number().int().gte(1),
            /**Copied from the frozen TurnSignal.age_band, so the plan is self-contained for the composer and the guards without a second read of the signal.*/
            age_band: z
              .enum(["child", "teen", "adult"])
              .describe(
                "Copied from the frozen TurnSignal.age_band, so the plan is self-contained for the composer and the guards without a second read of the signal.",
              ),
            /**Section 13 part 1's own `complexity` dial, renamed and moved here (the coherence review, question 1: 'vocabulary_level replaces a forced complexity dial, one field'). `simple` forced on the child band; capped at `standard` on the teen band; the companion's own dial on adult, never above what the band allows.*/
            vocabulary_level: z
              .enum(["simple", "standard", "advanced"])
              .describe(
                "Section 13 part 1's own `complexity` dial, renamed and moved here (the coherence review, question 1: 'vocabulary_level replaces a forced complexity dial, one field'). `simple` forced on the child band; capped at `standard` on the teen band; the companion's own dial on adult, never above what the band allows.",
              ),
            /**Section 13 part 1: `concrete` on the child band (concrete words, no abstractions, no idioms a child cannot parse); `plain` on the teen band (no talking down); `full` on the adult band (the companion's own register). AGE-01/ACT-03's own field to build against; this shape is a starting point, not yet read by any engine code.*/
            explanation_style: z
              .enum(["concrete", "plain", "full"])
              .describe(
                "Section 13 part 1: `concrete` on the child band (concrete words, no abstractions, no idioms a child cannot parse); `plain` on the teen band (no talking down); `full` on the adult band (the companion's own register). AGE-01/ACT-03's own field to build against; this shape is a starting point, not yet read by any engine code.",
              ),
            /**Section 13 part 3: how the `defer` move, when present, should read. `name_adult`: name a trusted adult as the place for the answer. `offer_to_ask`: also offer to relay the child's question to them (queues an OpenQuestion of kind `relay`). `none` when `defer` is not `required` or `allowed` this turn. AGE-01/ACT-03's own field to build against; this shape is a starting point, not yet read by any engine code.*/
            trusted_adult_move: z
              .enum(["none", "name_adult", "offer_to_ask"])
              .describe(
                "Section 13 part 3: how the `defer` move, when present, should read. `name_adult`: name a trusted adult as the place for the answer. `offer_to_ask`: also offer to relay the child's question to them (queues an OpenQuestion of kind `relay`). `none` when `defer` is not `required` or `allowed` this turn. AGE-01/ACT-03's own field to build against; this shape is a starting point, not yet read by any engine code.",
              ),
            /**Section 13 part 2: whether every piece of evidence handed to the composer this turn was shown in full, or at least one item was summarized or withheld by the content ceiling or a household record's child_disclosure - so the reply can say so honestly ('some of what came back is for grown-ups') rather than pretending nothing was found. The per-item detail lives on the bench's own evidenceDisposition expectation, not here; this is the one summary bit the plan carries. AGE-01/ACT-03's own field to build against; this shape is a starting point, not yet read by any engine code.*/
            content_disclosure: z
              .enum(["full", "some_withheld"])
              .describe(
                "Section 13 part 2: whether every piece of evidence handed to the composer this turn was shown in full, or at least one item was summarized or withheld by the content ceiling or a household record's child_disclosure - so the reply can say so honestly ('some of what came back is for grown-ups') rather than pretending nothing was found. The per-item detail lives on the bench's own evidenceDisposition expectation, not here; this is the one summary bit the plan carries. AGE-01/ACT-03's own field to build against; this shape is a starting point, not yet read by any engine code.",
              ),
            /**Optional Pollen clip name for the react slot. It must appear in the optional PKG-MOVES-01 manifest; the primitive remains available when that pack is absent. Deterministic age, safety, consent, crisis, alarm, held and muted gates may suppress it.*/
            react_move: z
              .union([
                z
                  .string()
                  .min(1)
                  .describe(
                    "Optional Pollen clip name for the react slot. It must appear in the optional PKG-MOVES-01 manifest; the primitive remains available when that pack is absent. Deterministic age, safety, consent, crisis, alarm, held and muted gates may suppress it.",
                  ),
                z
                  .null()
                  .describe(
                    "Optional Pollen clip name for the react slot. It must appear in the optional PKG-MOVES-01 manifest; the primitive remains available when that pack is absent. Deterministic age, safety, consent, crisis, alarm, held and muted gates may suppress it.",
                  ),
              ])
              .describe(
                "Optional Pollen clip name for the react slot. It must appear in the optional PKG-MOVES-01 manifest; the primitive remains available when that pack is absent. Deterministic age, safety, consent, crisis, alarm, held and muted gates may suppress it.",
              )
              .default(null),
          })
          .strict()
          .describe(
            "SPEC-01 (dev.md section 12 part 3, amended by section 13 part 9 and the coherence review, question 1). A plan of permitted moves, not an order: the engine turns the signal, the protocol state, the surface, an explicit brevity request, the age band and the available evidence into this, and the composer realizes it in the companion's voice. Replaces the composer's earlier fixed 'react, pick, say, point' order (dev.md section 6 part 1, amended). A value shape, carried on conversation-turn.schema.json's own `plan` field, never synced independently. The move vocabulary is declared once, exactly here: react, care, say, pick, point, ask_back, close, defer, plus one optional ninth, `capture` (CAPTURE-REQ-01, owner ruling 2026-10-16: a plan may ask the robot for one camera picture during a turn; absent means forbidden, so every existing plan is unchanged). No item may add a tenth.\n\nWhat this deliberately does not carry (ACT-03 narrowed, the coherence review's over-design finding): no `claim_state` (section 14, deferred to CRED-01), no `credulity` block (section 15, deferred), no typed move fields on a streamed chat turn (those exist only on a composed/lookup turn's ComposedTurn, off the interactive path per the review's cost analysis - a streamed reply is checked against this plan at the guard boundary instead, by deterministic signs in the sentences).",
          ),
        z.null(),
      ])
      .default(null),
    /**CHAT-13's stack of what the conversation is about, as it stood after this turn.*/
    subjects: z
      .union([
        z
          .array(
            z
              .any()
              .superRefine((x, ctx) => {
                const schemas = [
                  z
                    .object({
                      type: z.literal("household"),
                      /**Authoritative: the turn resolved this to a real entity in the household's graph.*/
                      entity_id: z
                        .string()
                        .regex(new RegExp("^ent-[a-z0-9]{6,}$"))
                        .describe(
                          "Authoritative: the turn resolved this to a real entity in the household's graph.",
                        ),
                      /**CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.*/
                      carried_question: z
                        .union([
                          z
                            .string()
                            .describe(
                              "CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.",
                            ),
                          z
                            .null()
                            .describe(
                              "CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.",
                            ),
                        ])
                        .describe(
                          "CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.",
                        ),
                    })
                    .strict(),
                  z
                    .object({
                      type: z.literal("world"),
                      /**What sort of world thing this is (film, album, book, show, game, band, product, place, event, ...). Free text, not a closed enum: the space of things a household might ask about is far larger than entity.schema.json's own household kinds, and nothing downstream branches on it beyond display.*/
                      kind: z
                        .string()
                        .min(1)
                        .describe(
                          "What sort of world thing this is (film, album, book, show, game, band, product, place, event, ...). Free text, not a closed enum: the space of things a household might ask about is far larger than entity.schema.json's own household kinds, and nothing downstream branches on it beyond display.",
                        ),
                      display_name: z.string().min(1),
                      year: z.union([z.number().int(), z.null()]),
                      /**source.schema.json's own `kind` enum: which typed lookup answered, when one did. Null when nothing has answered yet (a subject named in the utterance before any lookup ran).*/
                      source_kind: z
                        .union([
                          z.literal("web"),
                          z.literal("wikidata"),
                          z.literal("wikipedia"),
                          z.literal("weather"),
                          z.literal("package"),
                          z.literal(null),
                        ])
                        .describe(
                          "source.schema.json's own `kind` enum: which typed lookup answered, when one did. Null when nothing has answered yet (a subject named in the utterance before any lookup ran).",
                        ),
                      /**The typed source's own stable identifier for this subject (a Wikidata QID, a Wikipedia page title), when source_kind is set. Null otherwise.*/
                      stable_key: z
                        .union([
                          z
                            .string()
                            .describe(
                              "The typed source's own stable identifier for this subject (a Wikidata QID, a Wikipedia page title), when source_kind is set. Null otherwise.",
                            ),
                          z
                            .null()
                            .describe(
                              "The typed source's own stable identifier for this subject (a Wikidata QID, a Wikipedia page title), when source_kind is set. Null otherwise.",
                            ),
                        ])
                        .describe(
                          "The typed source's own stable identifier for this subject (a Wikidata QID, a Wikipedia page title), when source_kind is set. Null otherwise.",
                        ),
                      /**`current` when the utterance's own words (new, upcoming, latest, this season, coming out, just dropped, the remake, the sequel) or a typed source date this within the last year; `dated` when a typed source dates it earlier; `unknown` otherwise. CHAT-13's rule: only a `dated` subject may take an exact field from the model's own knowledge.*/
                      recency: z
                        .enum(["current", "dated", "unknown"])
                        .describe(
                          "`current` when the utterance's own words (new, upcoming, latest, this season, coming out, just dropped, the remake, the sequel) or a typed source date this within the last year; `dated` when a typed source dates it earlier; `unknown` otherwise. CHAT-13's rule: only a `dated` subject may take an exact field from the model's own knowledge.",
                        ),
                      /**CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.*/
                      carried_question: z
                        .union([
                          z
                            .string()
                            .describe(
                              "CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.",
                            ),
                          z
                            .null()
                            .describe(
                              "CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.",
                            ),
                        ])
                        .describe(
                          "CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.",
                        ),
                    })
                    .strict(),
                  z
                    .object({
                      type: z.literal("unresolved"),
                      /**The name exactly as the person said it.*/
                      surface_form: z
                        .string()
                        .min(1)
                        .describe("The name exactly as the person said it."),
                      /**ASK-01's own hint: entity.schema.json kinds this name plausibly refers to, read from a relation phrase's noun via vocab/entity-kind-nouns.json. Empty when nothing hinted a kind.*/
                      candidate_kinds: z
                        .array(
                          z.enum([
                            "person",
                            "pet",
                            "place",
                            "organization",
                            "thing",
                          ]),
                        )
                        .min(0)
                        .describe(
                          "ASK-01's own hint: entity.schema.json kinds this name plausibly refers to, read from a relation phrase's noun via vocab/entity-kind-nouns.json. Empty when nothing hinted a kind.",
                        ),
                      /**Where this reference came from (a turn id, a conversation id): free-text, matching memory-record.schema.json's own `source` field's convention.*/
                      provenance: z
                        .string()
                        .min(1)
                        .describe(
                          "Where this reference came from (a turn id, a conversation id): free-text, matching memory-record.schema.json's own `source` field's convention.",
                        ),
                      confidence: z.number().gte(0).lte(1),
                      /**CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.*/
                      carried_question: z
                        .union([
                          z
                            .string()
                            .describe(
                              "CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.",
                            ),
                          z
                            .null()
                            .describe(
                              "CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.",
                            ),
                        ])
                        .describe(
                          "CHAT-13's rejected-subject rule (dev.md section 4): after a correction replaces the active subject, the unresolved question from before the correction is carried here (its text) so the engine re-asks it against the corrected subject on the next turn, or on a bare 'do it'/'go on', without the person repeating it. Null once answered, and always null outside a stack entry.",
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
                "SPEC-01, folded in from ASK-01 and CHAT-13's own design by the coherence review, 2026-09-14 (dev.md section 3 part 1, section 4's CHAT-13 amendment, 'Coherence review' question 1). One shape for what a conversation is about, shared by the hub, the robot and Go: a household reference (an authoritative entity_id - a world subject never becomes a household entity, on any path), a world reference (a real-world thing the household does not own an entity for: a film, an album, a place that is not the household's own), or an unresolved reference (a name the turn could not resolve yet). `TurnContext.subjects: SubjectRef[]` is the stack CHAT-13 keeps (depth two to start); `carried_question` is meaningful only on a stack entry, not on a SubjectRef embedded elsewhere (a TurnSignal clause's `subject`, MEM-06's grounding), where it is always null.",
              ),
          )
          .describe(
            "CHAT-13's stack of what the conversation is about, as it stood after this turn.",
          ),
        z
          .null()
          .describe(
            "CHAT-13's stack of what the conversation is about, as it stood after this turn.",
          ),
      ])
      .describe(
        "CHAT-13's stack of what the conversation is about, as it stood after this turn.",
      )
      .default(null),
    /**The typed outcomes of every package call this turn ran, parked, or rejected. Null for a turn that proposed none.*/
    outcomes: z
      .union([
        z
          .array(
            z
              .object({
                call_id: z.string().min(1),
                package_id: z.string().min(1),
                status: z.enum(["succeeded", "failed", "pending", "rejected"]),
                /**Only meaningful with status rejected.*/
                reason: z
                  .union([
                    z
                      .string()
                      .describe("Only meaningful with status rejected."),
                    z.null().describe("Only meaningful with status rejected."),
                  ])
                  .describe("Only meaningful with status rejected."),
                /**The exact arguments the call was bound to.*/
                args: z
                  .union([
                    z
                      .record(z.string(), z.any())
                      .describe("The exact arguments the call was bound to."),
                    z
                      .null()
                      .describe("The exact arguments the call was bound to."),
                  ])
                  .describe("The exact arguments the call was bound to."),
                /**Which path produced this outcome.*/
                via: z
                  .union([
                    z.literal("tool_call"),
                    z.literal("pattern"),
                    z.literal("confirm"),
                    z.literal("ask"),
                    z.literal("command"),
                    z.literal(null),
                  ])
                  .describe("Which path produced this outcome."),
                at: z.union([z.string().datetime({ offset: true }), z.null()]),
                result: z.union([
                  z
                    .object({
                      reply: z
                        .object({
                          text: z.string(),
                          speech: z.string().optional(),
                          /**BCP-47 tag of the language the reply's text and speech are written in ("es", "es-MX"). Optional; absent means the household's own language. The hub speaks the reply with an installed voice for this language, and says so plainly when none is installed (getmaipai/home#58).*/
                          language: z
                            .string()
                            .regex(
                              new RegExp("^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$"),
                            )
                            .describe(
                              'BCP-47 tag of the language the reply\'s text and speech are written in ("es", "es-MX"). Optional; absent means the household\'s own language. The hub speaks the reply with an installed voice for this language, and says so plainly when none is installed (getmaipai/home#58).',
                            )
                            .optional(),
                        })
                        .strict()
                        .optional(),
                      data: z.any().optional(),
                      synthesis_hint: z.string().optional(),
                      actions: z.array(z.record(z.string(), z.any())),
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
                          min_band: z
                            .enum(["child", "teen", "adult"])
                            .optional(),
                          fields: z
                            .array(
                              z
                                .object({
                                  name: z
                                    .string()
                                    .regex(new RegExp("^[a-z][a-z0-9_]*$")),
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
                          if (
                            value.fields !== undefined &&
                            value.min_band === undefined
                          ) {
                            ctx.addIssue({
                              code: "custom",
                              message:
                                "min_band is required when fields is present",
                              path: ["min_band"],
                            });
                          }
                        })
                        .describe(
                          "Lets a deterministic follow-up match without a model (4.5).",
                        )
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                              align: z
                                                .enum(["start", "end"])
                                                .optional(),
                                              minWidth: z
                                                .number()
                                                .gte(0)
                                                .optional(),
                                              sortable: z.boolean().optional(),
                                              format: z
                                                .any()
                                                .superRefine((x, ctx) => {
                                                  const schemas = [
                                                    z
                                                      .object({
                                                        kind: z.literal("text"),
                                                      })
                                                      .strict(),
                                                    z
                                                      .object({
                                                        kind: z.literal(
                                                          "number",
                                                        ),
                                                        decimals: z
                                                          .number()
                                                          .int()
                                                          .gte(0)
                                                          .lte(20)
                                                          .optional(),
                                                        compact: z
                                                          .boolean()
                                                          .optional(),
                                                        unit: z
                                                          .string()
                                                          .optional(),
                                                      })
                                                      .strict(),
                                                    z
                                                      .object({
                                                        kind: z.literal(
                                                          "currency",
                                                        ),
                                                        currency: z
                                                          .string()
                                                          .regex(
                                                            new RegExp(
                                                              "^[A-Z]{3}$",
                                                            ),
                                                          ),
                                                        decimals: z
                                                          .number()
                                                          .int()
                                                          .gte(0)
                                                          .lte(20)
                                                          .optional(),
                                                        compact: z
                                                          .boolean()
                                                          .optional(),
                                                      })
                                                      .strict(),
                                                    z
                                                      .object({
                                                        kind: z.literal(
                                                          "percent",
                                                        ),
                                                        decimals: z
                                                          .number()
                                                          .int()
                                                          .gte(0)
                                                          .lte(20)
                                                          .optional(),
                                                        basis: z
                                                          .enum([
                                                            "fraction",
                                                            "unit",
                                                          ])
                                                          .optional(),
                                                      })
                                                      .strict(),
                                                    z
                                                      .object({
                                                        kind: z.literal(
                                                          "delta",
                                                        ),
                                                        decimals: z
                                                          .number()
                                                          .int()
                                                          .gte(0)
                                                          .lte(20)
                                                          .optional(),
                                                        unit: z
                                                          .string()
                                                          .optional(),
                                                        upIsGood: z
                                                          .boolean()
                                                          .optional(),
                                                      })
                                                      .strict(),
                                                    z
                                                      .object({
                                                        kind: z.literal("date"),
                                                        style: z
                                                          .enum([
                                                            "date",
                                                            "datetime",
                                                            "relative",
                                                          ])
                                                          .optional(),
                                                      })
                                                      .strict(),
                                                    z
                                                      .object({
                                                        kind: z.literal(
                                                          "boolean",
                                                        ),
                                                        trueLabel: z
                                                          .string()
                                                          .optional(),
                                                        falseLabel: z
                                                          .string()
                                                          .optional(),
                                                      })
                                                      .strict(),
                                                    z
                                                      .object({
                                                        kind: z.literal("link"),
                                                        hrefKey: z
                                                          .string()
                                                          .optional(),
                                                      })
                                                      .strict(),
                                                    z
                                                      .object({
                                                        kind: z.literal(
                                                          "badge",
                                                        ),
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
                                                        max: z
                                                          .number()
                                                          .int()
                                                          .gte(1)
                                                          .optional(),
                                                      })
                                                      .strict(),
                                                  ];
                                                  const { errors, failed } =
                                                    schemas.reduce<{
                                                      errors: z.core.$ZodIssue[];
                                                      failed: number;
                                                    }>(
                                                      (
                                                        { errors, failed },
                                                        schema,
                                                      ) =>
                                                        ((result) =>
                                                          result.error
                                                            ? {
                                                                errors: [
                                                                  ...errors,
                                                                  ...result
                                                                    .error
                                                                    .issues,
                                                                ],
                                                                failed:
                                                                  failed + 1,
                                                              }
                                                            : {
                                                                errors,
                                                                failed,
                                                              })(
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
                                                direction: z.enum([
                                                  "asc",
                                                  "desc",
                                                ]),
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
                                                z
                                                  .object({
                                                    kind: z.literal("text"),
                                                  })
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
                                                    compact: z
                                                      .boolean()
                                                      .optional(),
                                                    unit: z.string().optional(),
                                                  })
                                                  .strict(),
                                                z
                                                  .object({
                                                    kind: z.literal("currency"),
                                                    currency: z
                                                      .string()
                                                      .regex(
                                                        new RegExp(
                                                          "^[A-Z]{3}$",
                                                        ),
                                                      ),
                                                    decimals: z
                                                      .number()
                                                      .int()
                                                      .gte(0)
                                                      .lte(20)
                                                      .optional(),
                                                    compact: z
                                                      .boolean()
                                                      .optional(),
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
                                                      .enum([
                                                        "fraction",
                                                        "unit",
                                                      ])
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
                                                    upIsGood: z
                                                      .boolean()
                                                      .optional(),
                                                  })
                                                  .strict(),
                                                z
                                                  .object({
                                                    kind: z.literal("date"),
                                                    style: z
                                                      .enum([
                                                        "date",
                                                        "datetime",
                                                        "relative",
                                                      ])
                                                      .optional(),
                                                  })
                                                  .strict(),
                                                z
                                                  .object({
                                                    kind: z.literal("boolean"),
                                                    trueLabel: z
                                                      .string()
                                                      .optional(),
                                                    falseLabel: z
                                                      .string()
                                                      .optional(),
                                                  })
                                                  .strict(),
                                                z
                                                  .object({
                                                    kind: z.literal("link"),
                                                    hrefKey: z
                                                      .string()
                                                      .optional(),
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
                                                    max: z
                                                      .number()
                                                      .int()
                                                      .gte(1)
                                                      .optional(),
                                                  })
                                                  .strict(),
                                              ];
                                              const { errors, failed } =
                                                schemas.reduce<{
                                                  errors: z.core.$ZodIssue[];
                                                  failed: number;
                                                }>(
                                                  (
                                                    { errors, failed },
                                                    schema,
                                                  ) =>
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                        points: z
                                          .array(z.number())
                                          .min(1)
                                          .max(500),
                                        variant: z
                                          .enum(["area", "line", "bars"])
                                          .optional(),
                                        trend: z
                                          .enum(["up", "down", "flat"])
                                          .optional(),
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                              when: z.enum([
                                                "past",
                                                "now",
                                                "future",
                                              ]),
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                              description: z
                                                .string()
                                                .optional(),
                                            })
                                            .strict(),
                                        ),
                                        title: z.string().optional(),
                                        description: z.string().optional(),
                                        maxVisible: z
                                          .number()
                                          .int()
                                          .gte(1)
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
                                    kind: z.literal("image_gallery"),
                                    schema_version: z.literal(1),
                                    /**The id of the package that returned the block.*/
                                    producer: z
                                      .string()
                                      .min(1)
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                                .describe(
                                                  "This picture's own text fallback.",
                                                ),
                                              caption: z.string().optional(),
                                              source: z
                                                .object({
                                                  label: z.string().optional(),
                                                  url: z
                                                    .string()
                                                    .url()
                                                    .optional(),
                                                })
                                                .strict()
                                                .optional(),
                                            })
                                            .strict(),
                                        ),
                                        maxVisible: z
                                          .number()
                                          .int()
                                          .gte(1)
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
                                    kind: z.literal("schedule_card"),
                                    schema_version: z.literal(1),
                                    /**The id of the package that returned the block.*/
                                    producer: z
                                      .string()
                                      .min(1)
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                                .array(
                                                  z.union([
                                                    z.string(),
                                                    z.literal(false),
                                                  ]),
                                                )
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                                  .describe(
                                                    "Chance of precipitation, percent.",
                                                  )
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
                                          .describe(
                                            "Rain amounts for the next 15-minute slots.",
                                          )
                                          .optional(),
                                        daily: z
                                          .array(
                                            z
                                              .object({
                                                /**Calendar date, YYYY-MM-DD.*/
                                                date: z
                                                  .string()
                                                  .regex(
                                                    new RegExp(
                                                      "^[0-9]{4}-[0-9]{2}-[0-9]{2}$",
                                                    ),
                                                  )
                                                  .describe(
                                                    "Calendar date, YYYY-MM-DD.",
                                                  ),
                                                high: z.number(),
                                                low: z.number(),
                                                /**WMO weather code.*/
                                                code: z
                                                  .number()
                                                  .int()
                                                  .gte(0)
                                                  .lte(99)
                                                  .describe(
                                                    "WMO weather code.",
                                                  ),
                                                /**Chance of precipitation, percent.*/
                                                pop: z
                                                  .number()
                                                  .int()
                                                  .gte(0)
                                                  .lte(100)
                                                  .describe(
                                                    "Chance of precipitation, percent.",
                                                  )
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
                                              .describe(
                                                'The phase name, e.g. "Waning Gibbous"',
                                              ),
                                            /**Percent of the disc lit.*/
                                            illumination: z
                                              .number()
                                              .int()
                                              .gte(0)
                                              .lte(100)
                                              .describe(
                                                "Percent of the disc lit.",
                                              ),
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
                                                tone: z
                                                  .enum(["info", "warn"])
                                                  .optional(),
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                        layout: z.enum([
                                          "today",
                                          "channel",
                                          "rows",
                                        ]),
                                        /**NEWS-SECTION-STYLES-01. The arrangement of a channel page, from the topic's section_style in spec/news/topics.json. Read only when layout is channel and ignored for any other layout. Absent draws the lead-and-list page.*/
                                        section_style: z
                                          .enum([
                                            "top_stories",
                                            "special",
                                            "todays_news",
                                          ])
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
                                                kind: z.enum([
                                                  "topic",
                                                  "source",
                                                ]),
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
                                                label: z
                                                  .string()
                                                  .min(1)
                                                  .max(40),
                                                selected: z
                                                  .boolean()
                                                  .optional(),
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
                                                  new RegExp(
                                                    "^[a-z][a-z0-9_-]*$",
                                                  ),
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
                                                    x: z
                                                      .number()
                                                      .gte(0)
                                                      .lte(100),
                                                    y: z
                                                      .number()
                                                      .gte(0)
                                                      .lte(100),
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
                                            open_url: z
                                              .string()
                                              .url()
                                              .optional(),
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
                                                      new RegExp(
                                                        "^[a-z][a-z0-9_-]*$",
                                                      ),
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
                                                        x: z
                                                          .number()
                                                          .gte(0)
                                                          .lte(100),
                                                        y: z
                                                          .number()
                                                          .gte(0)
                                                          .lte(100),
                                                        aspect: z
                                                          .number()
                                                          .gt(0),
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
                                                open_url: z
                                                  .string()
                                                  .url()
                                                  .optional(),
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
                                                        kind: z.enum([
                                                          "topic",
                                                          "source",
                                                        ]),
                                                        key: z.string().min(1),
                                                        label: z
                                                          .string()
                                                          .min(1),
                                                      })
                                                      .strict(),
                                                  )
                                                  .max(6)
                                                  .optional(),
                                                stories: z
                                                  .array(
                                                    z
                                                      .object({
                                                        story_id: z
                                                          .string()
                                                          .min(1),
                                                        item_id: z
                                                          .string()
                                                          .min(1),
                                                        title: z
                                                          .string()
                                                          .min(1),
                                                        dek: z
                                                          .string()
                                                          .optional(),
                                                        publisher: z
                                                          .string()
                                                          .min(1),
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
                                                          .datetime({
                                                            offset: true,
                                                          }),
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
                                                              new RegExp(
                                                                "^[a-z][a-z0-9_-]*$",
                                                              ),
                                                            ),
                                                        ),
                                                        image: z
                                                          .object({
                                                            w480: z
                                                              .string()
                                                              .min(1),
                                                            w1280: z
                                                              .string()
                                                              .min(1),
                                                            alt: z
                                                              .string()
                                                              .min(1),
                                                            /**Where the picture's subject sits, worked out once on the hub: x and y are percentages of the image, aspect is its width over its height. A client crops around this point and never analyses the picture itself.*/
                                                            focal: z
                                                              .object({
                                                                x: z
                                                                  .number()
                                                                  .gte(0)
                                                                  .lte(100),
                                                                y: z
                                                                  .number()
                                                                  .gte(0)
                                                                  .lte(100),
                                                                aspect: z
                                                                  .number()
                                                                  .gt(0),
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
                                                        open_url: z
                                                          .string()
                                                          .url()
                                                          .optional(),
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
                                                      new RegExp(
                                                        "^[a-z][a-z0-9_-]*$",
                                                      ),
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
                                                        x: z
                                                          .number()
                                                          .gte(0)
                                                          .lte(100),
                                                        y: z
                                                          .number()
                                                          .gte(0)
                                                          .lte(100),
                                                        aspect: z
                                                          .number()
                                                          .gt(0),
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
                                                open_url: z
                                                  .string()
                                                  .url()
                                                  .optional(),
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
                                        as_of: z
                                          .string()
                                          .datetime({ offset: true }),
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                          .regex(
                                            new RegExp(
                                              "^/api/favicon(?:[/?#].*)?$",
                                            ),
                                          )
                                          .optional(),
                                        byline: z
                                          .object({
                                            publisher: z.string().min(1),
                                            site: z.string().min(1),
                                            published_at: z
                                              .string()
                                              .datetime({ offset: true }),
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
                                            band: z.enum([
                                              "child",
                                              "teen",
                                              "adult",
                                            ]),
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
                                                    type: z.literal(
                                                      "paragraph",
                                                    ),
                                                    inlines: z.array(
                                                      z
                                                        .any()
                                                        .superRefine(
                                                          (x, ctx) => {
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
                                                                  type: z.literal(
                                                                    "link",
                                                                  ),
                                                                  text: z.string(),
                                                                  target: z
                                                                    .object({
                                                                      book: z
                                                                        .string()
                                                                        .min(1),
                                                                      path: z
                                                                        .string()
                                                                        .min(1),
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
                                                            const {
                                                              errors,
                                                              failed,
                                                            } = schemas.reduce<{
                                                              errors: z.core.$ZodIssue[];
                                                              failed: number;
                                                            }>(
                                                              (
                                                                {
                                                                  errors,
                                                                  failed,
                                                                },
                                                                schema,
                                                              ) =>
                                                                ((result) =>
                                                                  result.error
                                                                    ? {
                                                                        errors:
                                                                          [
                                                                            ...errors,
                                                                            ...result
                                                                              .error
                                                                              .issues,
                                                                          ],
                                                                        failed:
                                                                          failed +
                                                                          1,
                                                                      }
                                                                    : {
                                                                        errors,
                                                                        failed,
                                                                      })(
                                                                  schema.safeParse(
                                                                    x,
                                                                  ),
                                                                ),
                                                              {
                                                                errors: [],
                                                                failed: 0,
                                                              },
                                                            );
                                                            const passed =
                                                              schemas.length -
                                                              failed;
                                                            if (passed !== 1) {
                                                              ctx.addIssue(
                                                                errors.length
                                                                  ? {
                                                                      path: [],
                                                                      code: "invalid_union",
                                                                      errors: [
                                                                        errors,
                                                                      ],
                                                                      message:
                                                                        "Invalid input: Should pass single schema. Passed " +
                                                                        passed,
                                                                    }
                                                                  : {
                                                                      path: [],
                                                                      code: "custom",
                                                                      errors: [
                                                                        errors,
                                                                      ],
                                                                      message:
                                                                        "Invalid input: Should pass single schema. Passed " +
                                                                        passed,
                                                                    },
                                                              );
                                                            }
                                                          },
                                                        )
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
                                                          .superRefine(
                                                            (x, ctx) => {
                                                              const schemas = [
                                                                z
                                                                  .object({
                                                                    type: z.enum(
                                                                      [
                                                                        "text",
                                                                        "emphasis",
                                                                        "strong",
                                                                      ],
                                                                    ),
                                                                    text: z.string(),
                                                                  })
                                                                  .strict(),
                                                                z
                                                                  .object({
                                                                    type: z.literal(
                                                                      "link",
                                                                    ),
                                                                    text: z.string(),
                                                                    target: z
                                                                      .object({
                                                                        book: z
                                                                          .string()
                                                                          .min(
                                                                            1,
                                                                          ),
                                                                        path: z
                                                                          .string()
                                                                          .min(
                                                                            1,
                                                                          ),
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
                                                              const {
                                                                errors,
                                                                failed,
                                                              } =
                                                                schemas.reduce<{
                                                                  errors: z.core.$ZodIssue[];
                                                                  failed: number;
                                                                }>(
                                                                  (
                                                                    {
                                                                      errors,
                                                                      failed,
                                                                    },
                                                                    schema,
                                                                  ) =>
                                                                    ((
                                                                      result,
                                                                    ) =>
                                                                      result.error
                                                                        ? {
                                                                            errors:
                                                                              [
                                                                                ...errors,
                                                                                ...result
                                                                                  .error
                                                                                  .issues,
                                                                              ],
                                                                            failed:
                                                                              failed +
                                                                              1,
                                                                          }
                                                                        : {
                                                                            errors,
                                                                            failed,
                                                                          })(
                                                                      schema.safeParse(
                                                                        x,
                                                                      ),
                                                                    ),
                                                                  {
                                                                    errors: [],
                                                                    failed: 0,
                                                                  },
                                                                );
                                                              const passed =
                                                                schemas.length -
                                                                failed;
                                                              if (
                                                                passed !== 1
                                                              ) {
                                                                ctx.addIssue(
                                                                  errors.length
                                                                    ? {
                                                                        path: [],
                                                                        code: "invalid_union",
                                                                        errors:
                                                                          [
                                                                            errors,
                                                                          ],
                                                                        message:
                                                                          "Invalid input: Should pass single schema. Passed " +
                                                                          passed,
                                                                      }
                                                                    : {
                                                                        path: [],
                                                                        code: "custom",
                                                                        errors:
                                                                          [
                                                                            errors,
                                                                          ],
                                                                        message:
                                                                          "Invalid input: Should pass single schema. Passed " +
                                                                          passed,
                                                                      },
                                                                );
                                                              }
                                                            },
                                                          )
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
                                                    headers: z.array(
                                                      z.string(),
                                                    ),
                                                    rows: z.array(
                                                      z.array(z.string()),
                                                    ),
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
                                                        .superRefine(
                                                          (x, ctx) => {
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
                                                                  type: z.literal(
                                                                    "link",
                                                                  ),
                                                                  text: z.string(),
                                                                  target: z
                                                                    .object({
                                                                      book: z
                                                                        .string()
                                                                        .min(1),
                                                                      path: z
                                                                        .string()
                                                                        .min(1),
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
                                                            const {
                                                              errors,
                                                              failed,
                                                            } = schemas.reduce<{
                                                              errors: z.core.$ZodIssue[];
                                                              failed: number;
                                                            }>(
                                                              (
                                                                {
                                                                  errors,
                                                                  failed,
                                                                },
                                                                schema,
                                                              ) =>
                                                                ((result) =>
                                                                  result.error
                                                                    ? {
                                                                        errors:
                                                                          [
                                                                            ...errors,
                                                                            ...result
                                                                              .error
                                                                              .issues,
                                                                          ],
                                                                        failed:
                                                                          failed +
                                                                          1,
                                                                      }
                                                                    : {
                                                                        errors,
                                                                        failed,
                                                                      })(
                                                                  schema.safeParse(
                                                                    x,
                                                                  ),
                                                                ),
                                                              {
                                                                errors: [],
                                                                failed: 0,
                                                              },
                                                            );
                                                            const passed =
                                                              schemas.length -
                                                              failed;
                                                            if (passed !== 1) {
                                                              ctx.addIssue(
                                                                errors.length
                                                                  ? {
                                                                      path: [],
                                                                      code: "invalid_union",
                                                                      errors: [
                                                                        errors,
                                                                      ],
                                                                      message:
                                                                        "Invalid input: Should pass single schema. Passed " +
                                                                        passed,
                                                                    }
                                                                  : {
                                                                      path: [],
                                                                      code: "custom",
                                                                      errors: [
                                                                        errors,
                                                                      ],
                                                                      message:
                                                                        "Invalid input: Should pass single schema. Passed " +
                                                                        passed,
                                                                    },
                                                              );
                                                            }
                                                          },
                                                        )
                                                        .describe(
                                                          "One run of text inside a paragraph, list item or quote.",
                                                        ),
                                                    ),
                                                    cite: z.string().optional(),
                                                  })
                                                  .strict(),
                                              ];
                                              const { errors, failed } =
                                                schemas.reduce<{
                                                  errors: z.core.$ZodIssue[];
                                                  failed: number;
                                                }>(
                                                  (
                                                    { errors, failed },
                                                    schema,
                                                  ) =>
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
                                                      new RegExp(
                                                        "^[a-z][a-z0-9_-]*$",
                                                      ),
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
                                                        x: z
                                                          .number()
                                                          .gte(0)
                                                          .lte(100),
                                                        y: z
                                                          .number()
                                                          .gte(0)
                                                          .lte(100),
                                                        aspect: z
                                                          .number()
                                                          .gt(0),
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
                                                open_url: z
                                                  .string()
                                                  .url()
                                                  .optional(),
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                              .regex(
                                                new RegExp(
                                                  "^hubimg-[a-f0-9]{8,}$",
                                                ),
                                              )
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
                                          .array(
                                            z.enum([
                                              "open_app",
                                              "call",
                                              "play",
                                              "undo",
                                            ]),
                                          )
                                          .max(3)
                                          .refine(
                                            (arr) =>
                                              arr.every(
                                                (item, i) =>
                                                  arr.indexOf(item) == i,
                                              ),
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                        endsAt: z
                                          .string()
                                          .datetime({ offset: true }),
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                              .regex(
                                                new RegExp(
                                                  "^hubimg-[a-f0-9]{8,}$",
                                                ),
                                              )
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
                                              .regex(
                                                new RegExp(
                                                  "^hubimg-[a-f0-9]{8,}$",
                                                ),
                                              )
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
                                                      .regex(
                                                        new RegExp(
                                                          "^hubimg-[a-f0-9]{8,}$",
                                                        ),
                                                      ),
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
                                          .describe(
                                            "The first single to judge, once it is made.",
                                          )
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
                                              arr.every(
                                                (item, i) =>
                                                  arr.indexOf(item) == i,
                                              ),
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                          .describe(
                                            "The band's name (MadeArtist.name).",
                                          )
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
                                              .regex(
                                                new RegExp(
                                                  "^hubimg-[a-f0-9]{8,}$",
                                                ),
                                              )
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
                                        inspiredBy: z
                                          .string()
                                          .max(120)
                                          .optional(),
                                        tracks: z
                                          .array(
                                            z
                                              .object({
                                                /**The track's media-item id. Play, reorder and remove name tracks by it.*/
                                                media_id: z
                                                  .string()
                                                  .regex(
                                                    new RegExp(
                                                      "^media-[a-z0-9]{6,}$",
                                                    ),
                                                  )
                                                  .describe(
                                                    "The track's media-item id. Play, reorder and remove name tracks by it.",
                                                  ),
                                                title: z
                                                  .string()
                                                  .min(1)
                                                  .max(120),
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
                                              arr.every(
                                                (item, i) =>
                                                  arr.indexOf(item) == i,
                                              ),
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                        bpm: z
                                          .number()
                                          .int()
                                          .gte(30)
                                          .lte(300)
                                          .optional(),
                                        key: z.string().max(20).optional(),
                                        length_s: z
                                          .number()
                                          .int()
                                          .gte(5)
                                          .lte(600)
                                          .optional(),
                                        inspiredBy: z
                                          .string()
                                          .max(120)
                                          .optional(),
                                        /**True when the card may be edited inline. Saving emits the `edit_song_style` action with only the changed fields.*/
                                        editable: z
                                          .boolean()
                                          .describe(
                                            "True when the card may be edited inline. Saving emits the `edit_song_style` action with only the changed fields.",
                                          )
                                          .optional(),
                                        actions: z
                                          .array(
                                            z.enum([
                                              "make_song",
                                              "save",
                                              "discard",
                                              "open_app",
                                            ]),
                                          )
                                          .max(4)
                                          .refine(
                                            (arr) =>
                                              arr.every(
                                                (item, i) =>
                                                  arr.indexOf(item) == i,
                                              ),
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
                                      .describe(
                                        "The id of the package that returned the block.",
                                      ),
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
                                    created_at: z
                                      .string()
                                      .datetime({ offset: true }),
                                    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
                                    hlc: z
                                      .string()
                                      .regex(
                                        new RegExp(
                                          "^[0-9]+:[0-9]+:[a-z0-9]{6,}$",
                                        ),
                                      )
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
                                        date: z
                                          .string()
                                          .datetime({ offset: true }),
                                        preview: z.string().max(300),
                                        providerKind: z.string().min(1),
                                        messageIdHeader: z.string().optional(),
                                        originalLink: z
                                          .string()
                                          .url()
                                          .optional(),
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
                                              arr.every(
                                                (item, i) =>
                                                  arr.indexOf(item) == i,
                                              ),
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
                              "GENUI-01: one typed, renderable part of an answer, defined once here. A package returns blocks on `PluginResult.blocks`; the hub validates them, applies the output floor to each string by band, streams each as a `block` turn-stream event and stores them on the turn's `blocks`. Every client renders the same record: the web kit dispatches `kind` to the Element of the same name, Go renders it natively, the robot says `alt` when it has no screen. A client that does not know a `kind` falls back to `alt`. Envelope: `id`, `kind`, `schema_version`, `producer` (package id), `alt` (one plain sentence a screen reader, a TV fallback or the robot can say), optional `min_band`, `provenance`, `created_at`, `hlc` (the clock stamp every synced record carries) and `after_paragraph` (hub-stamped placement in the reply text), and the kind's `props`. Each kind's `props` mirror the props of the kit Element of the same name, so the web render is a pass-through; render-only Element props (visible counts, animation flags, callbacks, nodes) are not part of the record. Prop names are the Element's own (camelCase). Flat, never recursive: no block holds another block. The v1 kinds are a closed, additive list; a later kind is a new enum value and a new `props` shape, never a change to an existing one.",
                            ),
                        )
                        .describe(
                          "GENUI-01: typed answer blocks this call returns, in display order. Optional and additive. The hub validates each one, applies the output floor, drops an invalid one, and streams the rest as `block` events. A package may only return kinds its manifest lists in `returns_blocks`.",
                        ),
                      /**Fix B (docs/dev.md's 'Chat reliability: the 2026-09-07 incident' note): a handler's own typed report that it could not answer (an upstream fetch failure, say) - never present alongside `reply`. Distinct from a thrown exception (which the Tier 1 host maps to a strike and the manifest's fallback_reply already): this is a report of an EXPECTED failure mode a handler catches itself, so the caller can answer with the household-facing fallback without treating the package's own sandbox as unhealthy.*/
                      error: z
                        .object({
                          /**One of spec/errors/errors.json's own codes.*/
                          code: z
                            .string()
                            .describe(
                              "One of spec/errors/errors.json's own codes.",
                            ),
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
                    ),
                  z.null(),
                ]),
                error_code: z.union([z.string(), z.null()]),
                /**Safe for the household; never a developer diagnostic.*/
                user_message: z
                  .union([
                    z
                      .string()
                      .describe(
                        "Safe for the household; never a developer diagnostic.",
                      ),
                    z
                      .null()
                      .describe(
                        "Safe for the household; never a developer diagnostic.",
                      ),
                  ])
                  .describe(
                    "Safe for the household; never a developer diagnostic.",
                  ),
                source: z.union([
                  z
                    .object({
                      title: z.string(),
                      url: z.string().optional(),
                      site: z.string().optional(),
                      snippet: z.union([z.string(), z.null()]).optional(),
                    })
                    .strict(),
                  z.null(),
                ]),
              })
              .strict(),
          )
          .describe(
            "The typed outcomes of every package call this turn ran, parked, or rejected. Null for a turn that proposed none.",
          ),
        z
          .null()
          .describe(
            "The typed outcomes of every package call this turn ran, parked, or rejected. Null for a turn that proposed none.",
          ),
      ])
      .describe(
        "The typed outcomes of every package call this turn ran, parked, or rejected. Null for a turn that proposed none.",
      )
      .default(null),
    /**COMP-01: a linked document this turn produced or referenced, when that exists. Null until COMP-01.*/
    document: z
      .union([
        z
          .string()
          .describe(
            "COMP-01: a linked document this turn produced or referenced, when that exists. Null until COMP-01.",
          ),
        z
          .null()
          .describe(
            "COMP-01: a linked document this turn produced or referenced, when that exists. Null until COMP-01.",
          ),
      ])
      .describe(
        "COMP-01: a linked document this turn produced or referenced, when that exists. Null until COMP-01.",
      )
      .default(null),
    /**REVIEW-01's own TurnReview id, once one exists for this turn. Null until REVIEW-01.*/
    review_id: z
      .union([
        z
          .string()
          .min(1)
          .describe(
            "REVIEW-01's own TurnReview id, once one exists for this turn. Null until REVIEW-01.",
          ),
        z
          .null()
          .describe(
            "REVIEW-01's own TurnReview id, once one exists for this turn. Null until REVIEW-01.",
          ),
      ])
      .describe(
        "REVIEW-01's own TurnReview id, once one exists for this turn. Null until REVIEW-01.",
      )
      .default(null),
    /**AGE-02 (dev.md section 13 part 4, the outside review reconciled): the notification ids this turn raised, so a dedupe check and an audit trail both read the turn record rather than a separate index. Null until AGE-02.*/
    notice_ids: z
      .union([
        z
          .array(z.string().min(1))
          .describe(
            "AGE-02 (dev.md section 13 part 4, the outside review reconciled): the notification ids this turn raised, so a dedupe check and an audit trail both read the turn record rather than a separate index. Null until AGE-02.",
          ),
        z
          .null()
          .describe(
            "AGE-02 (dev.md section 13 part 4, the outside review reconciled): the notification ids this turn raised, so a dedupe check and an audit trail both read the turn record rather than a separate index. Null until AGE-02.",
          ),
      ])
      .describe(
        "AGE-02 (dev.md section 13 part 4, the outside review reconciled): the notification ids this turn raised, so a dedupe check and an audit trail both read the turn record rather than a separate index. Null until AGE-02.",
      )
      .default(null),
    /**GENUI-01: the answer blocks this turn showed, in tool-call order, as the hub validated and floored them. Optional and additive: an older record has none. Each block carries its own id, provenance and clock stamp. A screenless body stores them and speaks the prose (and each block's `alt` when no prose covers it).*/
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
        "GENUI-01: the answer blocks this turn showed, in tool-call order, as the hub validated and floored them. Optional and additive: an older record has none. Each block carries its own id, provenance and clock stamp. A screenless body stores them and speaks the prose (and each block's `alt` when no prose covers it).",
      )
      .default([]),
    /**What the body knows about who is speaking is evidence, typed on the turn.*/
    speaker_evidence: z
      .union([
        z
          .object({
            person: z.union([
              z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
              z.null(),
            ]),
            basis: z.enum([
              "signed_in",
              "voice",
              "face",
              "voice_and_face",
              "claimed",
              "unknown",
            ]),
            level: z.enum(["confirmed", "tentative", "unknown"]),
          })
          .strict()
          .describe(
            "What the body knows about who is speaking is evidence, typed on the turn.",
          ),
        z
          .null()
          .describe(
            "What the body knows about who is speaking is evidence, typed on the turn.",
          ),
      ])
      .describe(
        "What the body knows about who is speaking is evidence, typed on the turn.",
      )
      .default(null),
    /**Who answered this turn; null for a bare turn or an old row. Not speaker: speaker_evidence identifies the person who spoke.*/
    answered_by: z
      .union([
        z
          .object({
            /**Persona id; default is MaiPai itself.*/
            companion_id: z
              .string()
              .min(1)
              .describe("Persona id; default is MaiPai itself."),
            /**Display name at the moment of the turn.*/
            name: z
              .string()
              .min(1)
              .describe("Display name at the moment of the turn."),
            /**Approved animation version stamp, or null when none.*/
            look: z
              .union([
                z
                  .string()
                  .describe(
                    "Approved animation version stamp, or null when none.",
                  ),
                z
                  .null()
                  .describe(
                    "Approved animation version stamp, or null when none.",
                  ),
              ])
              .describe("Approved animation version stamp, or null when none."),
            via: z.enum(["conversation", "mention", "device", "fallback"]),
          })
          .strict()
          .describe(
            "Who answered this turn; null for a bare turn or an old row. Not speaker: speaker_evidence identifies the person who spoke.",
          ),
        z
          .null()
          .describe(
            "Who answered this turn; null for a bare turn or an old row. Not speaker: speaker_evidence identifies the person who spoke.",
          ),
      ])
      .describe(
        "Who answered this turn; null for a bare turn or an old row. Not speaker: speaker_evidence identifies the person who spoke.",
      )
      .default(null),
    /**The body's list of people with a fresh track or a fresh voice in the last thirty seconds, each at its own level.*/
    present: z
      .union([
        z
          .array(
            z
              .object({
                person: z.union([
                  z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
                  z.null(),
                ]),
                basis: z.enum([
                  "signed_in",
                  "voice",
                  "face",
                  "voice_and_face",
                  "claimed",
                  "unknown",
                ]),
                level: z.enum(["confirmed", "tentative", "unknown"]),
              })
              .strict(),
          )
          .describe(
            "The body's list of people with a fresh track or a fresh voice in the last thirty seconds, each at its own level.",
          ),
        z
          .null()
          .describe(
            "The body's list of people with a fresh track or a fresh voice in the last thirty seconds, each at its own level.",
          ),
      ])
      .describe(
        "The body's list of people with a fresh track or a fresh voice in the last thirty seconds, each at its own level.",
      )
      .default(null),
    created_at: z.string().datetime({ offset: true }),
    /**Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe(
        "Hybrid logical clock: wall_ms:counter:node (7.3), the same shape every other synced record type uses.",
      ),
  })
  .strict()
  .describe(
    "SPEC-01 (dev.md section 12, 'What exists today': 'conversation_turns is hub-internal while the conversation spec says robot turns sync through the hub: a shared turn record is a debt this item pays, because the signal has to live on it'). One completed turn, spec-shaped so the hub and the robot agree on its fields (backend/src/db/schema.ts's own conversationTurns table stays the hub's storage; this is the shape a sync payload and a fixture agree on, additive to what that table already carries - the fields this migration adds are signal, plan, subjects, outcomes typed, document, review_id and notice_ids; ACT-01 onward writes them, no writer yet). `signal` is required (ACT-01 computes it for every turn, package and command turns included, before routing); `plan`, `subjects`, `outcomes`, `document`, `review_id` and `notice_ids` stay null until the items that write them (ACT-03, CHAT-13, existing package handling, COMP-01, REVIEW-01, AGE-02) land.",
  );
export type ConversationTurn = z.infer<typeof ConversationTurn>;
