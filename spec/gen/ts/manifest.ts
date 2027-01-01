// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/manifest.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**One manifest format for every package kind (plugin, skill, app, companion, integration, model, wakeword, voice, theme, module). See platform plan 5.1 and .github's docs/PACKAGES.md.*/
export const PackageManifest = z
  .object({
    /**Unique in the catalog. No third-party name in it. Not one of the nine reserved settings area ids (the static legacy routes under /settings).*/
    id: z
      .string()
      .regex(new RegExp("^[a-z0-9][a-z0-9_-]{0,63}$"))
      .describe(
        "Unique in the catalog. No third-party name in it. Not one of the nine reserved settings area ids (the static legacy routes under /settings).",
      ),
    version: z.string().regex(new RegExp("^[0-9]+\\.[0-9]+\\.[0-9]+$")),
    /**A `plugin` is a self-contained, permissioned, installable capability (its own network access, its own recipe.json). A `skill` is plain instructions (a SKILL.md body, Claude-format-compatible) - no permissions, no recipe, composed into the chat model's system prompt when relevant, never runs on its own. See home/docs/dev.md's 'Naming: skill, plugin, command, connector' entry. A `reference` is a declarative offline knowledge archive (no code, like `model` and `voice`) - a Kiwix-style book a household installs and sizes before download; see `knowledge_source` below and home/docs/plans/knowledge-sources-2026-09-24.md. A `project` package declares a background project type: its body is `plan.json` (a `ProjectPlan`, this same file's own sibling `project.schema.json`'s `$defs/ProjectPlan`), never `recipe.json`.*/
    kind: z
      .enum([
        "plugin",
        "skill",
        "app",
        "companion",
        "integration",
        "model",
        "wakeword",
        "voice",
        "theme",
        "module",
        "reference",
        "project",
      ])
      .describe(
        "A `plugin` is a self-contained, permissioned, installable capability (its own network access, its own recipe.json). A `skill` is plain instructions (a SKILL.md body, Claude-format-compatible) - no permissions, no recipe, composed into the chat model's system prompt when relevant, never runs on its own. See home/docs/dev.md's 'Naming: skill, plugin, command, connector' entry. A `reference` is a declarative offline knowledge archive (no code, like `model` and `voice`) - a Kiwix-style book a household installs and sizes before download; see `knowledge_source` below and home/docs/plans/knowledge-sources-2026-09-24.md. A `project` package declares a background project type: its body is `plan.json` (a `ProjectPlan`, this same file's own sibling `project.schema.json`'s `$defs/ProjectPlan`), never `recipe.json`.",
      ),
    category: z.enum([
      "Home",
      "Family",
      "Info",
      "Fun",
      "Media",
      "Robot body",
      "Health",
      "Learning",
      "Utilities",
    ]),
    display: z.string().min(1).max(60),
    description: z.string().min(1).max(200),
    /**Optional (TOOL-EVENTS-01): the human label the turn stream's `tool_call` event carries while a package runs. Read from the manifest's own entry, so the label is the package's, not the route's. When it contains a `{place}` (or other `{arg}`) slot, the engine fills it from the call's `args` when that arg is present, else omits the slot entirely. Absent: the timeline falls back to the package's `display` name.*/
    tool_label: z
      .string()
      .min(1)
      .max(120)
      .describe(
        "Optional (TOOL-EVENTS-01): the human label the turn stream's `tool_call` event carries while a package runs. Read from the manifest's own entry, so the label is the package's, not the route's. When it contains a `{place}` (or other `{arg}`) slot, the engine fills it from the call's `args` when that arg is present, else omits the slot entirely. Absent: the timeline falls back to the package's `display` name.",
      )
      .optional(),
    /**TOOL-OFFER-01: whether this package tool may be offered to an adult written chat model. Home derives the live set from installed, enabled, smoke-healthy packages and the selected model's max_tools; absent means not measured and therefore not offered. `base` is part of the measured base set, `conditional` requires a declared gate and benchmark row, and `off` requires a reason.*/
    offer: z
      .object({
        mode: z.enum(["base", "conditional", "off"]),
        gate: z.string().min(1).optional(),
        bench_row: z.string().min(1).optional(),
        priority: z.number().int().gte(0).optional(),
        reason: z.string().min(1).max(200).optional(),
      })
      .strict()
      .describe(
        "TOOL-OFFER-01: whether this package tool may be offered to an adult written chat model. Home derives the live set from installed, enabled, smoke-healthy packages and the selected model's max_tools; absent means not measured and therefore not offered. `base` is part of the measured base set, `conditional` requires a declared gate and benchmark row, and `off` requires a reason.",
      )
      .optional(),
    author: z.string().min(1),
    license: z.string().min(1),
    homepage: z.string().url().optional(),
    routing: z
      .object({
        /**Five or more, required at bronze (docs/PACKAGES.md).*/
        examples: z
          .array(z.string().min(1))
          .min(5)
          .describe("Five or more, required at bronze (docs/PACKAGES.md).")
          .optional(),
        patterns: z.array(z.string().min(1)).optional(),
        /**Fix E (home/docs/dev.md, 'Chat reliability'): offered as a Tier 2 tool on every turn, regardless of this package's own embedding score against `examples` - never gated by the ambiguous-floor pre-filter (route()'s TIER2_AMBIGUOUS_FLOOR) that every other package still is. For a genuinely open-ended fallback capability (websearch is the first: no fixed vocabulary describes 'a question that needs a live lookup') where the pre-filter's own false negatives are common and costly, and native tool calling's own measured false-call rate (0% across the real corpus) makes the model's own judgment a better gate than a similarity score. Not a general escape from the floor: a package still needs a real role match and a manifest entry to be considered at all, and MAX_TIER2_TOOLS_OFFERED's own cap still bounds how many always-offered packages can exist before the prompt grows unbounded - use sparingly, for real fallback capabilities only, never as a way to skip tuning `examples`.*/
        always_offer: z
          .boolean()
          .describe(
            "Fix E (home/docs/dev.md, 'Chat reliability'): offered as a Tier 2 tool on every turn, regardless of this package's own embedding score against `examples` - never gated by the ambiguous-floor pre-filter (route()'s TIER2_AMBIGUOUS_FLOOR) that every other package still is. For a genuinely open-ended fallback capability (websearch is the first: no fixed vocabulary describes 'a question that needs a live lookup') where the pre-filter's own false negatives are common and costly, and native tool calling's own measured false-call rate (0% across the real corpus) makes the model's own judgment a better gate than a similarity score. Not a general escape from the floor: a package still needs a real role match and a manifest entry to be considered at all, and MAX_TIER2_TOOLS_OFFERED's own cap still bounds how many always-offered packages can exist before the prompt grows unbounded - use sparingly, for real fallback capabilities only, never as a way to skip tuning `examples`.",
          )
          .optional(),
        /**CHAT-13 chunk D (home/docs/dev.md section 16 part 3, rule 3): the small vocabulary of entity kinds a package declares it answers, one field, read by routeSemantic's canFire(). A semantic winner whose captured argument carries an entity kind the manifest does not list is refused the win (the utterance goes on to the model, Tier 2, or the Tier 1 compute) instead of the fixed-answer package answering it - a weekday or relative date ('what date is next Friday') is not a holiday, so the holiday package (which declares []) cannot win it. The kinds are the kinds the deterministic tiers already extract (weekday, relative_date, clock_time, number, proper_noun), not the record entity kinds (person, pet, place, organization, thing).*/
        answers: z
          .array(
            z.enum([
              "weekday",
              "relative_date",
              "clock_time",
              "number",
              "proper_noun",
            ]),
          )
          .describe(
            "CHAT-13 chunk D (home/docs/dev.md section 16 part 3, rule 3): the small vocabulary of entity kinds a package declares it answers, one field, read by routeSemantic's canFire(). A semantic winner whose captured argument carries an entity kind the manifest does not list is refused the win (the utterance goes on to the model, Tier 2, or the Tier 1 compute) instead of the fixed-answer package answering it - a weekday or relative date ('what date is next Friday') is not a holiday, so the holiday package (which declares []) cannot win it. The kinds are the kinds the deterministic tiers already extract (weekday, relative_date, clock_time, number, proper_noun), not the record entity kinds (person, pet, place, organization, thing).",
          )
          .optional(),
      })
      .strict()
      .optional(),
    /**Required when kind is "companion" (session-a-intelligence.md step 8), unused otherwise. Composed by home/backend/src/lib/persona.ts into the turn engine's identity line and system-prompt fragment: display_name replaces the hardcoded "MaiPai" in "You are {display_name}, ...", the four style dials are the same ones lib/persona.ts already had before companions were packages, and examples is a short few-shot block (legacy's own finding: "the single biggest lever for small-model voice fidelity").*/
    companion: z
      .object({
        display_name: z.string().min(1).max(40),
        pronouns: z.string().min(1).max(20).optional(),
        tagline: z.string().min(1).max(80).optional(),
        /**Short by design: no authoring UI exists yet to keep a longer one consistent with itself turn to turn (docs/dev.md's persona research).*/
        backstory: z
          .string()
          .min(1)
          .max(400)
          .describe(
            "Short by design: no authoring UI exists yet to keep a longer one consistent with itself turn to turn (docs/dev.md's persona research).",
          )
          .optional(),
        interests: z.array(z.string().min(1)).max(8).optional(),
        /**DYNAMIC-COMPANION-01: who this companion is for. "all" is a dynamic companion: it adapts its words, topics and tone to the age band of whoever it speaks to, and may be used on any robot. "teen" and "adult" are explicit companions: their own style may be edgier, and a robot can use one only when its controls are at or above that level. A companion never loosens a filter: the band of a turn is the person's or robot's own, whatever the companion. Absent: read from the manifest's min_role (child or guest: all, teen: teen, anything higher: adult).*/
        audience: z
          .enum(["all", "teen", "adult"])
          .describe(
            'DYNAMIC-COMPANION-01: who this companion is for. "all" is a dynamic companion: it adapts its words, topics and tone to the age band of whoever it speaks to, and may be used on any robot. "teen" and "adult" are explicit companions: their own style may be edgier, and a robot can use one only when its controls are at or above that level. A companion never loosens a filter: the band of a turn is the person\'s or robot\'s own, whatever the companion. Absent: read from the manifest\'s min_role (child or guest: all, teen: teen, anything higher: adult).',
          )
          .optional(),
        /**DYNAMIC-COMPANION-01: short style rules in the character's own terms, composed after the style dials. Used for what the dials cannot say (for example: react before asking, never invent a memory).*/
        behavior: z
          .array(z.string().min(1).max(200))
          .max(6)
          .describe(
            "DYNAMIC-COMPANION-01: short style rules in the character's own terms, composed after the style dials. Used for what the dials cannot say (for example: react before asking, never invent a memory).",
          )
          .optional(),
        /**DYNAMIC-COMPANION-01: few-shot lines used first when the turn's age band is child (simple words, gentle). Fewer than `examples`, then topped up from `examples`.*/
        examples_child: z
          .array(z.string().min(1))
          .min(2)
          .max(5)
          .describe(
            "DYNAMIC-COMPANION-01: few-shot lines used first when the turn's age band is child (simple words, gentle). Fewer than `examples`, then topped up from `examples`.",
          )
          .optional(),
        /**DYNAMIC-COMPANION-01: few-shot lines used first when the turn's age band is teen.*/
        examples_teen: z
          .array(z.string().min(1))
          .min(2)
          .max(5)
          .describe(
            "DYNAMIC-COMPANION-01: few-shot lines used first when the turn's age band is teen.",
          )
          .optional(),
        /**DYNAMIC-COMPANION-01: few-shot lines used first when the turn's age band is adult.*/
        examples_adult: z
          .array(z.string().min(1))
          .min(2)
          .max(5)
          .describe(
            "DYNAMIC-COMPANION-01: few-shot lines used first when the turn's age band is adult.",
          )
          .optional(),
        /**3 to 5 lines in the character's own voice, composed as a few-shot block.*/
        examples: z
          .array(z.string().min(1))
          .min(3)
          .max(5)
          .describe(
            "3 to 5 lines in the character's own voice, composed as a few-shot block.",
          )
          .optional(),
        voice_id: z.string().min(1).optional(),
        formality: z.enum(["casual", "neutral", "formal"]),
        complexity: z.enum(["simple", "standard", "advanced"]),
        engagement: z.enum(["brief", "balanced", "curious"]),
        filler_density: z.enum(["none", "light", "frequent"]),
        /**COMP-19: how this companion's written replies sound, one word from a closed list (vocab/speech-flavors.json). Optional: absent means plain. Never free text; the chat voice block maps each value to one fixed short phrase.*/
        speech_flavor: z
          .enum([
            "plain",
            "warm",
            "playful",
            "dry",
            "gentle",
            "upbeat",
            "calm",
            "formal",
          ])
          .describe(
            "COMP-19: how this companion's written replies sound, one word from a closed list (vocab/speech-flavors.json). Optional: absent means plain. Never free text; the chat voice block maps each value to one fixed short phrase.",
          )
          .optional(),
        /**SPEECH-STYLE-01 (home docs/design/companion-speech-style-2026-10-25.md): how often this companion adds spoken-only sounds (fillers, interjections, nonverbal tags) and which ones. Optional: a companion with no style speaks exactly as written. It never changes filler_density, which is the written register. The household setting voice.hesitations stays the master cap, and a child or teen listener never hears any of it.*/
        speech_style: z
          .object({
            rate: z
              .enum(["none", "sparse", "light", "natural", "lively"])
              .optional(),
            /**References into the master list spec/voice/speech-sounds.json by id, each with a weight.*/
            sounds: z
              .array(
                z
                  .object({
                    id: z
                      .string()
                      .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                      .max(40),
                    weight: z.number().int().gte(1).lte(10),
                  })
                  .strict(),
              )
              .max(16)
              .describe(
                "References into the master list spec/voice/speech-sounds.json by id, each with a weight.",
              )
              .optional(),
            /**Household-added fillers and interjections for this companion only, never tags. Checked against the output floor for every band when saved; never logged and never shared.*/
            custom: z
              .array(
                z
                  .object({
                    id: z
                      .string()
                      .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                      .max(40),
                    kind: z.enum(["filler", "interjection"]),
                    text: z.string().min(1).max(40),
                    where: z
                      .array(z.enum(["start", "inline", "before", "after"]))
                      .min(1)
                      .max(2),
                    on: z
                      .array(
                        z.enum([
                          "any",
                          "surprise",
                          "agreement",
                          "humor",
                          "sympathy",
                          "excitement",
                        ]),
                      )
                      .max(5)
                      .optional(),
                  })
                  .strict(),
              )
              .max(8)
              .describe(
                "Household-added fillers and interjections for this companion only, never tags. Checked against the output floor for every band when saved; never logged and never shared.",
              )
              .optional(),
          })
          .strict()
          .describe(
            "SPEECH-STYLE-01 (home docs/design/companion-speech-style-2026-10-25.md): how often this companion adds spoken-only sounds (fillers, interjections, nonverbal tags) and which ones. Optional: a companion with no style speaks exactly as written. It never changes filler_density, which is the written register. The household setting voice.hesitations stays the master cap, and a child or teen listener never hears any of it.",
          )
          .optional(),
        /**NAT-06: how this companion says a clock time aloud. formal keeps the part of day and says "four P M"; plain says "four o'clock"; loose is read by the prompt as "like four". Absent means plain on a spoken turn, today's behavior for a companion that sets nothing. The normalizer never rounds; loose maps to timeStyle plain.*/
        clock_style: z
          .enum(["formal", "plain", "loose"])
          .describe(
            'NAT-06: how this companion says a clock time aloud. formal keeps the part of day and says "four P M"; plain says "four o\'clock"; loose is read by the prompt as "like four". Absent means plain on a spoken turn, today\'s behavior for a companion that sets nothing. The normalizer never rounds; loose maps to timeStyle plain.',
          )
          .optional(),
        /**NAT-06: how often a hedge ("probably", "I think") appears when the evidence's certainty band is below sure. Absent means medium.*/
        hedging: z
          .enum(["low", "medium", "high"])
          .describe(
            'NAT-06: how often a hedge ("probably", "I think") appears when the evidence\'s certainty band is below sure. Absent means medium.',
          )
          .optional(),
        /**NAT-06: three baselines the turn's signal can override (a joke is dropped when the person is upset). Three steps, not percentages. Absent fields mean medium.*/
        social: z
          .object({
            humor: z.enum(["low", "medium", "high"]).optional(),
            warmth: z.enum(["low", "medium", "high"]).optional(),
            initiative: z.enum(["low", "medium", "high"]).optional(),
          })
          .strict()
          .describe(
            "NAT-06: three baselines the turn's signal can override (a joke is dropped when the person is upset). Three steps, not percentages. Absent fields mean medium.",
          )
          .optional(),
        /**STATUS-PHRASES-01: this companion's own waiting-line phrases, replacing status-phrases/default.json's set one moment at a time - a moment left out here falls back to the default set for that moment. `thinking` shows before the first token, `searching` while a lookup or tool runs (a tool's own real label, TOOL-EVENTS-01/02, wins over any of these), `checking` during the phrasing round after a tool. Written chat only; the spoken surface keeps its own thinking-cue mechanism unchanged. Each property inlines the identical array shape rather than a same-file $ref - gen-ts.ts's own header warns that $RefParser.dereference() has corrupted an internal oneOf here before (recipe.schema.json's own steps); not worth risking on three short arrays.*/
        status_phrases: z
          .object({
            thinking: z
              .array(z.string().regex(new RegExp("…$")).min(1).max(40))
              .min(1)
              .optional(),
            searching: z
              .array(z.string().regex(new RegExp("…$")).min(1).max(40))
              .min(1)
              .optional(),
            checking: z
              .array(z.string().regex(new RegExp("…$")).min(1).max(40))
              .min(1)
              .optional(),
          })
          .strict()
          .describe(
            "STATUS-PHRASES-01: this companion's own waiting-line phrases, replacing status-phrases/default.json's set one moment at a time - a moment left out here falls back to the default set for that moment. `thinking` shows before the first token, `searching` while a lookup or tool runs (a tool's own real label, TOOL-EVENTS-01/02, wins over any of these), `checking` during the phrasing round after a tool. Written chat only; the spoken surface keeps its own thinking-cue mechanism unchanged. Each property inlines the identical array shape rather than a same-file $ref - gen-ts.ts's own header warns that $RefParser.dereference() has corrupted an internal oneOf here before (recipe.schema.json's own steps); not worth risking on three short arrays.",
          )
          .optional(),
        /**Trained per-companion voice adapters by base model, as designed in the EVAL-03 design pass.*/
        style_adapters: z
          .array(
            z
              .object({
                base_model: z.string(),
                format: z.literal("gguf-lora"),
                url: z.string().regex(new RegExp("^https://")),
                sha256: z.string().regex(new RegExp("^[a-f0-9]{64}$")),
                approx_bytes: z.number().int().gte(1),
                corpus_sha256: z.string().regex(new RegExp("^[a-f0-9]{64}$")),
              })
              .strict(),
          )
          .max(8)
          .describe(
            "Trained per-companion voice adapters by base model, as designed in the EVAL-03 design pass.",
          )
          .optional(),
        /**The words the image and video tools start from for this character.*/
        look_prompt: z
          .string()
          .min(1)
          .max(600)
          .describe(
            "The words the image and video tools start from for this character.",
          )
          .optional(),
        /**PERCEPT-09: how this companion holds attention in a room - which mode it points its eyes at, how fast it moves, how often it remarks on what it sees. Optional: a package with no presence block inherits vocab/attention-modes.json's default_presence.*/
        presence: z
          .object({
            /**The mode held and the speed it is held at. Mode names one of the five keys in vocab/attention-modes.json; pace is how much ground the companion covers inside that mode, independent of which mode it is.*/
            attention: z
              .object({
                /**Which attention mode the companion holds. See vocab/attention-modes.json for what each one looks for and where it rests.*/
                mode: z
                  .enum(["company", "watch", "viewing", "find", "quiet"])
                  .describe(
                    "Which attention mode the companion holds. See vocab/attention-modes.json for what each one looks for and where it rests.",
                  ),
                /**How much ground the companion covers while holding the mode: calm stays put, normal moves between rooms as called, lively patrols on its own.*/
                pace: z
                  .enum(["calm", "normal", "lively"])
                  .describe(
                    "How much ground the companion covers while holding the mode: calm stays put, normal moves between rooms as called, lively patrols on its own.",
                  ),
              })
              .strict()
              .describe(
                "The mode held and the speed it is held at. Mode names one of the five keys in vocab/attention-modes.json; pace is how much ground the companion covers inside that mode, independent of which mode it is.",
              ),
            /**How often the companion comments on what it notices without being asked. 'none' is silent unless spoken to, 'rare' is one remark per stretch of attention, 'some' narrates more of what it sees.*/
            remarks: z
              .enum(["none", "rare", "some"])
              .describe(
                "How often the companion comments on what it notices without being asked. 'none' is silent unless spoken to, 'rare' is one remark per stretch of attention, 'some' narrates more of what it sees.",
              ),
            /**How readily the companion offers help while present: quietly waits to be asked, readily steps in with what it noticed.*/
            helps: z
              .enum(["quietly", "readily"])
              .describe(
                "How readily the companion offers help while present: quietly waits to be asked, readily steps in with what it noticed.",
              ),
            /**What the companion pays attention to inside its mode beyond people and movement - a hobby, a kind of object, a corner of the house. Free text, read alongside the persona's own interests rather than replacing them.*/
            interests: z
              .array(z.string().min(1))
              .describe(
                "What the companion pays attention to inside its mode beyond people and movement - a hobby, a kind of object, a corner of the house. Free text, read alongside the persona's own interests rather than replacing them.",
              )
              .optional(),
          })
          .strict()
          .describe(
            "PERCEPT-09: how this companion holds attention in a room - which mode it points its eyes at, how fast it moves, how often it remarks on what it sees. Optional: a package with no presence block inherits vocab/attention-modes.json's default_presence.",
          )
          .optional(),
        /**Absent means ready.*/
        status: z
          .enum(["draft", "rendering", "needs_review", "ready"])
          .describe("Absent means ready.")
          .optional(),
        review: z
          .object({
            confirmed_by: z.string().min(1),
            confirmed_at: z.string().datetime({ offset: true }),
          })
          .strict()
          .optional(),
        animation: z
          .object({
            kind: z.literal("video"),
            spec_version: z.number().int().gte(1),
            key: z.string().regex(new RegExp("^#[0-9A-Fa-f]{6}$")),
            sheet: z
              .object({
                rest: z
                  .string()
                  .regex(
                    new RegExp("^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}$"),
                  ),
                card: z
                  .string()
                  .regex(
                    new RegExp("^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}$"),
                  ),
              })
              .strict()
              .optional(),
            states: z
              .object({
                idle: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict(),
                researching: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                writing: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                done: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                laughing: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                surprised: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                sad: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                confused: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                idle_look: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                listening: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                thinking: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                working: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                speaking: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                needs_you: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                greeting: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                happy: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                oops: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                celebrate: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
                sleeping: z
                  .object({
                    h264: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    av1: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.mp4$",
                        ),
                      )
                      .optional(),
                    still: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    loop: z.boolean(),
                    keyframe: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      )
                      .optional(),
                  })
                  .strict()
                  .optional(),
              })
              .strict(),
            provenance: z
              .object({
                tool: z.string().optional(),
                model_sha256: z
                  .string()
                  .regex(new RegExp("^[0-9A-Fa-f]{64}$"))
                  .optional(),
                prompt_hash: z
                  .string()
                  .regex(new RegExp("^[0-9A-Fa-f]{64}$"))
                  .optional(),
                seed: z.number().int().optional(),
                approved_by: z.string().optional(),
                approved_at: z.string().datetime({ offset: true }).optional(),
              })
              .strict()
              .optional(),
            /**Optional TALK-04 mouth crops. The anchor is fractions of the rest picture; x+w and y+h must be at most 1.*/
            mouth: z
              .object({
                /**Fractions of the rest picture; x+w and y+h must each be at most 1.*/
                anchor: z
                  .object({
                    x: z.number().gte(0).lte(1),
                    y: z.number().gte(0).lte(1),
                    w: z.number().gte(0).lte(1),
                    h: z.number().gte(0).lte(1),
                  })
                  .strict()
                  .describe(
                    "Fractions of the rest picture; x+w and y+h must each be at most 1.",
                  ),
                shapes: z
                  .object({
                    A: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    B: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    C: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    D: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    E: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                    F: z
                      .string()
                      .regex(
                        new RegExp(
                          "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                        ),
                      ),
                  })
                  .strict(),
              })
              .strict()
              .describe(
                "Optional TALK-04 mouth crops. The anchor is fractions of the rest picture; x+w and y+h must be at most 1.",
              )
              .optional(),
            /**Optional TALK-04 eye crops for blinking.*/
            eyes: z
              .object({
                /**Fractions of the rest picture; x+w and y+h must each be at most 1.*/
                anchor: z
                  .object({
                    x: z.number().gte(0).lte(1),
                    y: z.number().gte(0).lte(1),
                    w: z.number().gte(0).lte(1),
                    h: z.number().gte(0).lte(1),
                  })
                  .strict()
                  .describe(
                    "Fractions of the rest picture; x+w and y+h must each be at most 1.",
                  ),
                closed: z
                  .string()
                  .regex(
                    new RegExp(
                      "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                    ),
                  ),
                half: z
                  .string()
                  .regex(
                    new RegExp(
                      "^(?!.*\\.\\.)[A-Za-z0-9][A-Za-z0-9._-]{0,63}\\.png$",
                    ),
                  )
                  .optional(),
              })
              .strict()
              .describe("Optional TALK-04 eye crops for blinking.")
              .optional(),
          })
          .strict()
          .optional(),
      })
      .strict()
      .describe(
        'Required when kind is "companion" (session-a-intelligence.md step 8), unused otherwise. Composed by home/backend/src/lib/persona.ts into the turn engine\'s identity line and system-prompt fragment: display_name replaces the hardcoded "MaiPai" in "You are {display_name}, ...", the four style dials are the same ones lib/persona.ts already had before companions were packages, and examples is a short few-shot block (legacy\'s own finding: "the single biggest lever for small-model voice fidelity").',
      )
      .optional(),
    /**Required when kind is "reference" (an offline archive), and for a live plugin package that is one of the household's knowledge sources for `lookup()`'s federation (home/docs/plans/knowledge-sources-2026-09-24.md, "Routing: one lookup, not one tool per source" - the resident model chooses badly between one tool per source, home#150, dev.md PHRASE-02 and DOC-TOOL-01, so every source is reached behind the one search tool instead); unused otherwise. Declares what this source is and, for an archive, every size a person could install, so Home's sizing wizard ("proposed, never fixed": it measures the chosen drive's free space and the hardware tier, recommends a flavour and bundle, and shows the size impact) reads `flavours[].approx_bytes` straight from the manifest, never a live network call.*/
    knowledge_source: z
      .object({
        /**"archive": a local, offline snapshot (a Kiwix ZIM or similar), searched with nothing sent out. "live": a network source, reached at call time.*/
        origin: z
          .enum(["archive", "live"])
          .describe(
            '"archive": a local, offline snapshot (a Kiwix ZIM or similar), searched with nothing sent out. "live": a network source, reached at call time.',
          ),
        /**The underlying work's own id (Kiwix's own naming, e.g. "wikipedia", "wiktionary", "ifixit"). Required for an archive; a live source names what it queries in its own `description` instead.*/
        book: z
          .string()
          .min(1)
          .describe(
            'The underlying work\'s own id (Kiwix\'s own naming, e.g. "wikipedia", "wiktionary", "ifixit"). Required for an archive; a live source names what it queries in its own `description` instead.',
          )
          .optional(),
        /**ISO 639 codes for the language(s) this source's content is in.*/
        languages: z
          .array(z.string().regex(new RegExp("^[a-z]{2,3}$")))
          .min(1)
          .describe(
            "ISO 639 codes for the language(s) this source's content is in.",
          )
          .optional(),
        /**Every installable size/date combination for an archive source, one entry per flavour; empty or absent for a live source.*/
        flavours: z
          .array(
            z
              .object({
                /**The archive's own flavour id (Kiwix: e.g. "maxi", "nopic", "mini").*/
                id: z
                  .string()
                  .min(1)
                  .describe(
                    'The archive\'s own flavour id (Kiwix: e.g. "maxi", "nopic", "mini").',
                  ),
                /**The sizing input Home's wizard shows before a person picks a flavour - measured against the publisher's own catalog, never computed.*/
                approx_bytes: z
                  .number()
                  .int()
                  .gte(1)
                  .describe(
                    "The sizing input Home's wizard shows before a person picks a flavour - measured against the publisher's own catalog, never computed.",
                  ),
                /**The date this flavour's own content was captured; an archive knows nothing after it (the design's own "why": a stale answer is labelled by this date, never presented as current).*/
                snapshot_date: z
                  .string()
                  .date()
                  .describe(
                    "The date this flavour's own content was captured; an archive knows nothing after it (the design's own \"why\": a stale answer is labelled by this date, never presented as current).",
                  ),
              })
              .strict(),
          )
          .describe(
            "Every installable size/date combination for an archive source, one entry per flavour; empty or absent for a live source.",
          )
          .optional(),
        /**"snapshot": as of the installed flavour's own `snapshot_date`, nothing newer - the phrasing round labels a row from this source with that date. "live": minutes old, fetched at call time. Mirrors `origin` today (an archive is always a snapshot, a live source is always live) but stated as its own field since a future cached or scheduled-refresh live source could report a snapshot without changing what `origin` it is.*/
        freshness: z
          .enum(["snapshot", "live"])
          .describe(
            '"snapshot": as of the installed flavour\'s own `snapshot_date`, nothing newer - the phrasing round labels a row from this source with that date. "live": minutes old, fetched at call time. Mirrors `origin` today (an archive is always a snapshot, a live source is always live) but stated as its own field since a future cached or scheduled-refresh live source could report a snapshot without changing what `origin` it is.',
          ),
        /**Required when `origin` is "live": the id of one of this package's own `exposes.queries[]` entries (5.4's typed-read mechanism, already generic) that `lookup()`'s host machinery calls to search this source - `{query: string}` args, a `Source[]`-shaped array (source.schema.json) returned. The one thing Home's own federation needs to know about a live source's code; everything else (the request, the parsing, the rate limiting) is the package's own, per "Home stays lean" (home/docs/plans/feeds-and-archive-2026-09-24.md) - a live knowledge source is a catalog plugin like any other, never source-specific code in Home. Absent for an archive: `origin: "archive"` sources are searched through the shared kiwix-serve sidecar (host machinery, no package code involved), never through a query of their own.*/
        query_id: z
          .string()
          .min(1)
          .describe(
            "Required when `origin` is \"live\": the id of one of this package's own `exposes.queries[]` entries (5.4's typed-read mechanism, already generic) that `lookup()`'s host machinery calls to search this source - `{query: string}` args, a `Source[]`-shaped array (source.schema.json) returned. The one thing Home's own federation needs to know about a live source's code; everything else (the request, the parsing, the rate limiting) is the package's own, per \"Home stays lean\" (home/docs/plans/feeds-and-archive-2026-09-24.md) - a live knowledge source is a catalog plugin like any other, never source-specific code in Home. Absent for an archive: `origin: \"archive\"` sources are searched through the shared kiwix-serve sidecar (host machinery, no package code involved), never through a query of their own.",
          )
          .optional(),
      })
      .strict()
      .describe(
        'Required when kind is "reference" (an offline archive), and for a live plugin package that is one of the household\'s knowledge sources for `lookup()`\'s federation (home/docs/plans/knowledge-sources-2026-09-24.md, "Routing: one lookup, not one tool per source" - the resident model chooses badly between one tool per source, home#150, dev.md PHRASE-02 and DOC-TOOL-01, so every source is reached behind the one search tool instead); unused otherwise. Declares what this source is and, for an archive, every size a person could install, so Home\'s sizing wizard ("proposed, never fixed": it measures the chosen drive\'s free space and the hardware tier, recommends a flavour and bundle, and shows the size impact) reads `flavours[].approx_bytes` straight from the manifest, never a live network call.',
      )
      .optional(),
    /**A JSON Schema for this package's call arguments.*/
    args: z
      .any()
      .describe("A JSON Schema for this package's call arguments.")
      .optional(),
    /**INCOGNITO-04: this package's behavior while Incognito is on. Required, never defaulted - a manifest that omits it fails validation the same way a manifest missing any other required field does, enforced by the one shared reader every route/install check calls (loadManifestOnly()/loadPackage(), lib/plugins.ts). "blocked": unavailable while Incognito is on (sharing, CHANNELS-01, anything that publishes for the family). "ephemeral": works normally, nothing it writes persists past the session (chat, a generation app's own generated-content tab). "unaffected": no personal data touched, nothing to gate.*/
    incognito: z
      .enum(["blocked", "ephemeral", "unaffected"])
      .describe(
        'INCOGNITO-04: this package\'s behavior while Incognito is on. Required, never defaulted - a manifest that omits it fails validation the same way a manifest missing any other required field does, enforced by the one shared reader every route/install check calls (loadManifestOnly()/loadPackage(), lib/plugins.ts). "blocked": unavailable while Incognito is on (sharing, CHANNELS-01, anything that publishes for the family). "ephemeral": works normally, nothing it writes persists past the session (chat, a generation app\'s own generated-content tab). "unaffected": no personal data touched, nothing to gate.',
      ),
    /**Capabilities from the capability vocabulary (spec/vocab/capabilities.json) this package cannot run without.*/
    requires: z
      .array(z.string())
      .describe(
        "Capabilities from the capability vocabulary (spec/vocab/capabilities.json) this package cannot run without.",
      )
      .optional(),
    /**Capabilities that add behavior but are not required.*/
    optional: z
      .array(z.string())
      .describe("Capabilities that add behavior but are not required.")
      .optional(),
    /**GENUI-01: the answer-block kinds this package may return on `PluginResult.blocks`, so the host and the store card know what it can emit. Optional; absent means none. The host drops a returned block whose kind is not listed.*/
    returns_blocks: z
      .array(
        z
          .enum([
            "spec_sheet",
            "data_table",
            "chart",
            "timeline",
            "todo_list",
            "image_gallery",
            "schedule_card",
            "comparison",
            "weather_card",
            "story_feed",
            "article",
            "media_card",
            "confirmation",
            "countdown",
            "band",
            "album",
            "song_style",
            "email_message",
          ])
          .describe(
            "The v1 answer-block kinds. Closed and additive: a later kind (series_chart, stat, split_bar, media_list, place_cards, map, swatches, tabs, filter_chips, calculator) lands with its kit Element and is appended here.",
          ),
      )
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .describe(
        "GENUI-01: the answer-block kinds this package may return on `PluginResult.blocks`, so the host and the store card know what it can emit. Optional; absent means none. The host drops a returned block whose kind is not listed.",
      )
      .optional(),
    platforms: z.array(z.enum(["home", "bot", "web"])).min(1),
    /**The floor role a person needs to invoke this package.*/
    min_role: z
      .enum(["owner", "admin", "adult", "teen", "child", "guest"])
      .describe("The floor role a person needs to invoke this package."),
    /**True only when every call to this tool just reads: it changes no data, sends nothing and spends nothing. A host may run such calls in parallel. Absent means not read-only. Never together with consequential.*/
    read_only: z
      .boolean()
      .describe(
        "True only when every call to this tool just reads: it changes no data, sends nothing and spends nothing. A host may run such calls in parallel. Absent means not read-only. Never together with consequential.",
      )
      .optional(),
    /**Raises the routing bar (4.5): a consequential plugin needs more confidence before it fires - the model must propose it, gated on the household's own confirmation, never a deterministic auto-fire. A consequential package must never also declare `routing.patterns`: turnEngine.ts's route() only enforces the raised bar on the fuzzy/Tier 2 path, so a literal pattern match would fire it immediately, bypassing confirmation entirely (a real gap found and fixed, session-d-packages-and-store.md step 9 - route() itself now also refuses to treat a consequential manifest's own patterns as live, so a manifest bug here can no longer be the only thing standing between a security domain and skipping confirmation, but the manifest still shouldn't declare one).*/
    consequential: z
      .boolean()
      .describe(
        "Raises the routing bar (4.5): a consequential plugin needs more confidence before it fires - the model must propose it, gated on the household's own confirmation, never a deterministic auto-fire. A consequential package must never also declare `routing.patterns`: turnEngine.ts's route() only enforces the raised bar on the fuzzy/Tier 2 path, so a literal pattern match would fire it immediately, bypassing confirmation entirely (a real gap found and fixed, session-d-packages-and-store.md step 9 - route() itself now also refuses to treat a consequential manifest's own patterns as live, so a manifest bug here can no longer be the only thing standing between a security domain and skipping confirmation, but the manifest still shouldn't declare one).",
      ),
    /**Stated offline behavior, required at bronze.*/
    offline: z
      .enum(["full", "degraded", "unavailable"])
      .describe("Stated offline behavior, required at bronze."),
    config: z
      .array(
        z
          .object({
            key: z
              .string()
              .regex(new RegExp("^[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+$")),
            scope: z.enum(["household", "person", "device"]),
            /**Home Assistant's selector names (3.2).*/
            selector: z
              .enum([
                "number",
                "select",
                "text",
                "boolean",
                "duration",
                "time",
                "entity",
                "area",
                "person",
                "media",
                "location",
              ])
              .describe("Home Assistant's selector names (3.2)."),
            /**Selector-specific: min/max for number, a duration unit, an option list for select, and so on. Shape depends on selector.*/
            range: z
              .object({
                options: z.array(z.string()).optional(),
                options_from: z.string().min(1).optional(),
                multiple: z.boolean().optional(),
                allow_current: z.boolean().optional(),
              })
              .catchall(z.any())
              .describe(
                "Selector-specific: min/max for number, a duration unit, an option list for select, and so on. Shape depends on selector.",
              )
              .optional(),
            /**SETTINGS-LAYERS-01. The scopes a row of this key may be stored at, lowest to highest precedence: band = user defaults (Kids, Teens, Adults), household = global defaults, person = user overrides. Absent means the key is stored at its own scope only and nothing is layered.*/
            layers: z
              .array(z.enum(["band", "household", "person"]))
              .min(1)
              .refine(
                (arr) => arr.every((item, i) => arr.indexOf(item) == i),
                "All items must be unique!",
              )
              .describe(
                "SETTINGS-LAYERS-01. The scopes a row of this key may be stored at, lowest to highest precedence: band = user defaults (Kids, Teens, Adults), household = global defaults, person = user overrides. Absent means the key is stored at its own scope only and nothing is layered.",
              )
              .optional(),
            /**How layers combine. override: the most specific layer that has a value wins. union: a list key; each layer adds entries and a more specific layer may remove an entry it can see, and each entry carries who set it (spec/schemas/settings-delta.schema.json). Absent means override.*/
            merge: z
              .enum(["override", "union"])
              .describe(
                "How layers combine. override: the most specific layer that has a value wins. union: a list key; each layer adds entries and a more specific layer may remove an entry it can see, and each entry carries who set it (spec/schemas/settings-delta.schema.json). Absent means override.",
              )
              .optional(),
            /**EASE-OF-USE-01. Absent means false. True means a person may change their own value at any age, including a child, unless an admin has locked the key for them. Declared once here for the write gate. Only comfort keys (ease.*) carry it; a safety, consent, privacy or credentials key never does (a spec test holds that).*/
            self_service: z
              .boolean()
              .describe(
                "EASE-OF-USE-01. Absent means false. True means a person may change their own value at any age, including a child, unless an admin has locked the key for them. Declared once here for the write gate. Only comfort keys (ease.*) carry it; a safety, consent, privacy or credentials key never does (a spec test holds that).",
              )
              .optional(),
            /**Transitional. Where the user defaults for each audience are stored today, as band-named household keys, until they move to band:<name> rows. Each named key must exist.*/
            user_defaults_keys: z
              .object({
                child: z
                  .string()
                  .regex(new RegExp("^[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+$"))
                  .optional(),
                teen: z
                  .string()
                  .regex(new RegExp("^[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+$"))
                  .optional(),
                adult: z
                  .string()
                  .regex(new RegExp("^[a-z][a-z0-9_]*(\\.[a-z][a-z0-9_]*)+$"))
                  .optional(),
              })
              .strict()
              .describe(
                "Transitional. Where the user defaults for each audience are stored today, as band-named household keys, until they move to band:<name> rows. Each named key must exist.",
              )
              .optional(),
            default: z.any(),
            label: z.string().min(1),
            help: z.string().optional(),
            /**Divide the stored numeric value by this factor for display and multiply edits by it before storage.*/
            display_scale: z
              .number()
              .gt(0)
              .describe(
                "Divide the stored numeric value by this factor for display and multiply edits by it before storage.",
              )
              .optional(),
            /**Confirmation shown before a boolean setting is turned off.*/
            confirm_off: z
              .object({
                title: z.string().min(1),
                body: z.string().min(1),
                action: z.string().min(1),
              })
              .strict()
              .describe(
                "Confirmation shown before a boolean setting is turned off.",
              )
              .optional(),
            copy: z
              .object({
                does: z.string().min(1),
                does_child: z.string().min(1).optional(),
                does_teen: z.string().min(1).optional(),
                title: z.string().min(1).optional(),
                what_is_stored: z.string().min(1).optional(),
                consent_adult_self: z.string().min(1).optional(),
                consent_teen_self: z.string().min(1).optional(),
                consent_child_parent: z.string().min(1).optional(),
                consent_guest: z.string().min(1).optional(),
                options: z.record(z.string(), z.string().min(1)).optional(),
                /**Display name for each option of a select, when the raw token is not a readable name (searxng -> SearXNG).*/
                option_labels: z
                  .record(z.string(), z.string().min(1))
                  .describe(
                    "Display name for each option of a select, when the raw token is not a readable name (searxng -> SearXNG).",
                  )
                  .optional(),
              })
              .strict()
              .optional(),
            control: z
              .object({
                child: z.enum(["self", "guardian"]),
                teen: z.enum(["self", "guardian"]),
                adult: z.enum(["self", "guardian"]),
              })
              .strict()
              .optional(),
            band_default: z
              .object({ child: z.any(), teen: z.any(), adult: z.any() })
              .strict()
              .optional(),
            section: z
              .object({
                id: z.string().optional(),
                collapsed: z.boolean().default(false),
                order: z.number().int().optional(),
              })
              .strict()
              .optional(),
            level: z.enum(["basic", "advanced", "expert"]),
            secret: z.boolean().default(false),
            /**Capabilities required for this key to apply.*/
            needs: z
              .array(z.string())
              .describe("Capabilities required for this key to apply.")
              .optional(),
            /**The package, companion, integration, or central page id that renders this key.*/
            lives_in: z
              .string()
              .describe(
                "The package, companion, integration, or central page id that renders this key.",
              ),
            honoured_by: z.array(z.enum(["home", "bot"])).min(1),
          })
          .strict()
          .superRefine((value, ctx) => {
            if (
              value.confirm_off !== undefined &&
              value.selector !== "boolean"
            ) {
              ctx.addIssue({
                code: "custom",
                message:
                  'confirm_off is allowed only when selector is "boolean"',
                path: ["confirm_off"],
              });
            }
          })
          .describe(
            "One entry in the settings registry (spec/settings/keys.json) or a package manifest's config[]. See platform plan 3.2 and .github's docs/SETTINGS.md.",
          ),
      )
      .optional(),
    /**Feeds the generated privacy row (docs/ENGINEERING.md > Privacy). The shape is @maipai/standards' PrivacyRow, imported by $ref (std-v0.3.2).*/
    data_sources: z
      .array(
        z
          .object({
            id: z.string().min(1),
            /**The host or service this connects to, named descriptively (docs/PACKAGES.md, the org's Trademarks rule).*/
            destination: z
              .string()
              .describe(
                "The host or service this connects to, named descriptively (docs/PACKAGES.md, the org's Trademarks rule).",
              ),
            /**The trigger, in plain language: 'on package install', 'each time the family asks for weather', 'once a day at the update check'.*/
            when: z
              .string()
              .describe(
                "The trigger, in plain language: 'on package install', 'each time the family asks for weather', 'once a day at the update check'.",
              ),
            /**What this connection carries, in plain language.*/
            what: z
              .string()
              .describe("What this connection carries, in plain language."),
            /**Who receives it: the named third-party service, or 'nobody, this stays on the LAN'.*/
            who: z
              .string()
              .describe(
                "Who receives it: the named third-party service, or 'nobody, this stays on the LAN'.",
              ),
            /**False only for the handful of core, always-on connections (update checks, the store's signed index); every integration is opt_in: true.*/
            opt_in: z
              .boolean()
              .describe(
                "False only for the handful of core, always-on connections (update checks, the store's signed index); every integration is opt_in: true.",
              ),
            /**How long the destination keeps it, in plain language, or 'unknown, see the service's own policy' when the household does not control it.*/
            retention: z
              .string()
              .describe(
                "How long the destination keeps it, in plain language, or 'unknown, see the service's own policy' when the household does not control it.",
              ),
            /**The exact credit line to show with data from this source, when the service asks for one.*/
            attribution: z
              .string()
              .min(1)
              .describe(
                "The exact credit line to show with data from this source, when the service asks for one.",
              )
              .optional(),
            /**Bare lower-case hosts covered by this row; each must already appear as a net: permission in the same manifest.*/
            hosts: z
              .array(z.string().min(1))
              .min(1)
              .refine(
                (arr) => arr.every((item, i) => arr.indexOf(item) == i),
                "All items must be unique!",
              )
              .describe(
                "Bare lower-case hosts covered by this row; each must already appear as a net: permission in the same manifest.",
              )
              .optional(),
          })
          .strict()
          .describe(
            "One row of a 'what leaves the house' table: one outbound connection a package declares in its manifest's data_sources[]. The generated privacy page (docs/ENGINEERING.md > Privacy, CLAUDE.md > Privacy architecture) is built entirely from these declarations, never hand-maintained.",
          ),
      )
      .describe(
        "Feeds the generated privacy row (docs/ENGINEERING.md > Privacy). The shape is @maipai/standards' PrivacyRow, imported by $ref (std-v0.3.2).",
      )
      .optional(),
    /**The capabilities this package needs for health derivation.*/
    needs: z
      .array(
        z
          .object({
            kind: z.enum(["engine", "service", "internet"]),
            id: z
              .string()
              .regex(new RegExp("^[a-z0-9][a-z0-9_-]*$"))
              .min(1)
              .max(64),
            name: z.string().min(1).max(80),
            purpose: z.string().min(1).max(200),
            required: z.boolean(),
            /**Daily request caps and the shortest gap between requests for this need. Optional.*/
            budget: z
              .object({
                foreground_per_day: z.number().int().gte(0),
                background_per_day: z.number().int().gte(0),
                min_interval_ms: z.number().int().gte(0),
              })
              .strict()
              .describe(
                "Daily request caps and the shortest gap between requests for this need. Optional.",
              )
              .optional(),
          })
          .strict(),
      )
      .describe("The capabilities this package needs for health derivation.")
      .optional(),
    /**From the fixed permissions enum (spec/vocab/permissions.json).*/
    permissions: z
      .array(z.string())
      .describe(
        "From the fixed permissions enum (spec/vocab/permissions.json).",
      )
      .optional(),
    /**Notification types this package declares, per docs/NOTIFICATIONS.md - registered into home/backend/src/lib/notificationTypes.ts's shared registry at load (registerPackageNotificationTypes()).*/
    notifications: z
      .array(
        z
          .object({
            /**Namespaced by the package's own id (e.g. `weather.severe_alert`) so two packages can never collide in F's shared registry.*/
            id: z
              .string()
              .regex(new RegExp("^[a-z0-9_.-]+$"))
              .describe(
                "Namespaced by the package's own id (e.g. `weather.severe_alert`) so two packages can never collide in F's shared registry.",
              ),
            level: z.enum(["immediate", "time_sensitive", "passive"]),
            audience: z.enum(["person", "household", "adults"]),
            /**`{var}`-interpolated, per docs/NOTIFICATIONS.md.*/
            template: z
              .string()
              .min(1)
              .describe("`{var}`-interpolated, per docs/NOTIFICATIONS.md."),
            configurable: z.boolean(),
            /**Whether the notification is private. If absent, consumers must treat it as private.*/
            privacy: z
              .boolean()
              .describe(
                "Whether the notification is private. If absent, consumers must treat it as private.",
              )
              .optional(),
            default_channels: z
              .array(z.enum(["in_app", "telegram", "robot"]))
              .min(1),
            /**Actions available for the safety.alarm notification type.*/
            actions: z
              .array(z.enum(["acknowledge", "quiet_here", "false_alarm"]))
              .refine(
                (arr) => arr.every((item, i) => arr.indexOf(item) == i),
                "All items must be unique!",
              )
              .describe(
                "Actions available for the safety.alarm notification type.",
              )
              .optional(),
          })
          .strict(),
      )
      .describe(
        "Notification types this package declares, per docs/NOTIFICATIONS.md - registered into home/backend/src/lib/notificationTypes.ts's shared registry at load (registerPackageNotificationTypes()).",
      )
      .optional(),
    /**How lib/packageCache.ts (session-d-packages-and-store.md step 3) keys and bounds this package's own cache. `additionalProperties: true` on purpose: a package's `host.fetch` call sites decide their own extra per-entry hints (4.10), this just fixes the ones the cache mechanism itself reads.*/
    cache: z
      .object({
        /**A `{arg}`-interpolated template (e.g. `weather:{place}`) naming one cache entry per distinct call.*/
        key_template: z
          .string()
          .min(1)
          .describe(
            "A `{arg}`-interpolated template (e.g. `weather:{place}`) naming one cache entry per distinct call.",
          )
          .optional(),
        /**Fresh for this long; served straight from cache with no fetch.*/
        ttl_s: z
          .number()
          .int()
          .gte(1)
          .describe(
            "Fresh for this long; served straight from cache with no fetch.",
          )
          .optional(),
        /**Beyond ttl_s but within this, served immediately while a revalidation fetch runs in the background (stale-while-revalidate).*/
        stale_ok_s: z
          .number()
          .int()
          .gte(0)
          .describe(
            "Beyond ttl_s but within this, served immediately while a revalidation fetch runs in the background (stale-while-revalidate).",
          )
          .optional(),
        /**Per-entry size ceiling; a fetch response over this is never cached.*/
        max_bytes: z
          .number()
          .int()
          .gte(1)
          .describe(
            "Per-entry size ceiling; a fetch response over this is never cached.",
          )
          .optional(),
      })
      .catchall(z.any())
      .describe(
        "How lib/packageCache.ts (session-d-packages-and-store.md step 3) keys and bounds this package's own cache. `additionalProperties: true` on purpose: a package's `host.fetch` call sites decide their own extra per-entry hints (4.10), this just fixes the ones the cache mechanism itself reads.",
      )
      .optional(),
    /**A scheduled job that pre-populates this package's cache before anyone asks, so a common answer (the household's own weather) never waits on a live fetch.*/
    warm: z
      .object({
        /**The same `every:<n><m|h|d>` grammar lib/scheduler.ts's core jobs already use.*/
        schedule: z
          .string()
          .regex(new RegExp("^every:[0-9]+(m|h|d)$"))
          .describe(
            "The same `every:<n><m|h|d>` grammar lib/scheduler.ts's core jobs already use.",
          )
          .optional(),
        /**The recipe inputs to warm with, one object per cache entry (e.g. `[{ "place": "household's home place" }]`); resolved against household settings/state at warm time, not stored as literal values here.*/
        keys: z
          .array(z.record(z.string(), z.any()))
          .describe(
            'The recipe inputs to warm with, one object per cache entry (e.g. `[{ "place": "household\'s home place" }]`); resolved against household settings/state at warm time, not stored as literal values here.',
          )
          .optional(),
      })
      .catchall(z.any())
      .describe(
        "A scheduled job that pre-populates this package's cache before anyone asks, so a common answer (the household's own weather) never waits on a live fetch.",
      )
      .optional(),
    /**Setting keys (spec/settings/keys.json ids) whose change should trigger an immediate warm outside `warm.schedule` - e.g. `household.home` changing re-warms `weather` right away instead of waiting for the next scheduled tick.*/
    warm_on: z
      .array(z.string().min(1))
      .describe(
        "Setting keys (spec/settings/keys.json ids) whose change should trigger an immediate warm outside `warm.schedule` - e.g. `household.home` changing re-warms `weather` right away instead of waiting for the next scheduled tick.",
      )
      .optional(),
    backup: z.enum(["hot", "cold", "exclude"]).optional(),
    background: z.boolean().default(false),
    /**Shell blueprints (6.1), keyed by blueprint kind: nav entries, pages, right-pane panels, settings sections, commands, quick actions, player hooks, admin sections. `additionalProperties: true` since most of 6.1's own blueprint kinds have no bundled package using them yet (Wave 1's `contributes: []` was a placeholder no package had populated); `widgets` and `pages` below are the two sub-fields session-d-packages-and-store.md steps 2/10 fix a real shape for. `pages` replaces a redundant top-level `pages: string[]` field (Session E flagged it 2026-09-06 as incompatible with this object shape and confirmed nothing in backend/src or frontend/src read it) - a package declaring a page uses `contributes.pages[]` now, never a second, competing field.*/
    contributes: z
      .object({
        /**This package's own settings area (SPEC-SETAREA-01): an app's settings page, drawn by the one settings shell and opened from the app's gear. Same record as spec/settings/areas.json. The manifest lint (spec/settings/areas-check.ts) refuses an area id that is a reserved legacy route id or a central area (account, home, chat).*/
        settings_area: z
          .object({
            /**Route segment: /settings/<id>/<section>. Unique. The nine ids in $defs.reservedIds are static legacy routes that already own those paths; areas-check.ts refuses them (a JSON Schema `not` would drop this pattern from the generated models).*/
            id: z
              .string()
              .regex(new RegExp("^[a-z][a-z0-9-]{0,31}$"))
              .describe(
                "Route segment: /settings/<id>/<section>. Unique. The nine ids in $defs.reservedIds are static legacy routes that already own those paths; areas-check.ts refuses them (a JSON Schema `not` would drop this pattern from the generated models).",
              ),
            /**The settings column's heading.*/
            title: z
              .string()
              .min(1)
              .max(40)
              .describe("The settings column's heading."),
            /**The nav entry that owns this area, so the app's header gets a gear. Absent for Account and Home settings.*/
            app: z
              .string()
              .regex(new RegExp("^/[A-Za-z0-9/_-]*$"))
              .describe(
                "The nav entry that owns this area, so the app's header gets a gear. Absent for Account and Home settings.",
              )
              .optional(),
            /**Who sees the area at all.*/
            audience: z
              .object({
                /**The role ladder, most to least privileged. min_role is the lowest role that may see the thing.*/
                min_role: z
                  .enum(["owner", "admin", "adult", "teen", "child", "guest"])
                  .describe(
                    "The role ladder, most to least privileged. min_role is the lowest role that may see the thing.",
                  ),
              })
              .strict()
              .describe("Who sees the area at all."),
            /**Sidebar groups, in order. Every section is listed in exactly one.*/
            groups: z
              .array(
                z
                  .object({
                    label: z.string().min(1).max(40),
                    sections: z.array(z.string()).min(1),
                  })
                  .strict(),
              )
              .min(1)
              .describe(
                "Sidebar groups, in order. Every section is listed in exactly one.",
              ),
            sections: z
              .array(
                z
                  .object({
                    /**Unique within its area.*/
                    id: z
                      .string()
                      .regex(new RegExp("^[a-z][a-z0-9-]{0,31}$"))
                      .describe("Unique within its area."),
                    label: z.string().min(1).max(40),
                    icon: z.string().regex(new RegExp("^[a-z][a-z0-9-]*$")),
                    /**keys draws cards; view draws one named Home view; link draws an arrow row that navigates.*/
                    kind: z
                      .enum(["keys", "view", "link"])
                      .describe(
                        "keys draws cards; view draws one named Home view; link draws an arrow row that navigates.",
                      ),
                    cards: z
                      .array(
                        z
                          .object({
                            /**The card's heading; the one place a group's title is written.*/
                            label: z
                              .string()
                              .min(1)
                              .max(60)
                              .describe(
                                "The card's heading; the one place a group's title is written.",
                              ),
                            /**A registry group: SettingsKey lives_in.*/
                            group: z
                              .string()
                              .min(1)
                              .describe(
                                "A registry group: SettingsKey lives_in.",
                              )
                              .optional(),
                            /**Several registry groups one view draws together (a card with a view and a scope, never with group).*/
                            groups: z
                              .array(z.string().min(1))
                              .min(2)
                              .describe(
                                "Several registry groups one view draws together (a card with a view and a scope, never with group).",
                              )
                              .optional(),
                            /**The section tab that contains this card. Omitted cards appear in the summary strip above the tabs.*/
                            tab: z
                              .string()
                              .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                              .describe(
                                "The section tab that contains this card. Omitted cards appear in the summary strip above the tabs.",
                              )
                              .optional(),
                            scope: z
                              .enum(["household", "person", "device"])
                              .optional(),
                            /**Which key levels this card draws. Absent means basic and advanced. Expert keys are drawn only by a card in a section with id developer, whose levels are exactly [expert].*/
                            levels: z
                              .array(z.enum(["basic", "advanced", "expert"]))
                              .min(1)
                              .refine(
                                (arr) =>
                                  arr.every(
                                    (item, i) => arr.indexOf(item) == i,
                                  ),
                                "All items must be unique!",
                              )
                              .describe(
                                "Which key levels this card draws. Absent means basic and advanced. Expert keys are drawn only by a card in a section with id developer, whose levels are exactly [expert].",
                              )
                              .optional(),
                            /**A card of link rows to existing pages instead of keys.*/
                            links: z
                              .array(
                                z
                                  .object({
                                    label: z.string().min(1).max(60),
                                    /**An in-app path. {self} is the only placeholder, resolved on the client to the viewer's own id; no other person id can appear.*/
                                    href: z
                                      .string()
                                      .regex(
                                        new RegExp("^/([^{}]|\\{self\\})*$"),
                                      )
                                      .describe(
                                        "An in-app path. {self} is the only placeholder, resolved on the client to the viewer's own id; no other person id can appear.",
                                      ),
                                    icon: z
                                      .string()
                                      .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                                      .optional(),
                                    /**The role ladder, most to least privileged. min_role is the lowest role that may see the thing.*/
                                    min_role: z
                                      .enum([
                                        "owner",
                                        "admin",
                                        "adult",
                                        "teen",
                                        "child",
                                        "guest",
                                      ])
                                      .describe(
                                        "The role ladder, most to least privileged. min_role is the lowest role that may see the thing.",
                                      )
                                      .optional(),
                                  })
                                  .strict(),
                              )
                              .min(1)
                              .describe(
                                "A card of link rows to existing pages instead of keys.",
                              )
                              .optional(),
                            /**A view that is this card's body, drawn in place of the group's default rows. With a group and scope the view draws that group's keys; without them it draws no keys.*/
                            view: z
                              .enum([
                                "account.profile",
                                "account.voice",
                                "account.likeness",
                                "account.device_appearance",
                                "chat.skills",
                                "chat.shortcuts",
                                "home.commands",
                                "home.voice_catalog",
                                "home.engine_admin",
                                "stack.general",
                                "stack.monitor",
                                "stack.engines",
                                "stack.maintain",
                                "home.devices_admin",
                                "home.routing_stats",
                                "home.reference_library",
                                "home.pictures_library",
                                "home.media_library",
                                "home.media_pictures",
                                "home.media_kids",
                                "home.media_videos",
                                "home.media_music",
                                "home.media_styles",
                                "account.coding_keys",
                                "account.connected_accounts",
                                "ai.job_choices",
                                "ai.always_on",
                                "ai.glance",
                              ])
                              .describe(
                                "A view that is this card's body, drawn in place of the group's default rows. With a group and scope the view draws that group's keys; without them it draws no keys.",
                              )
                              .optional(),
                            /**One plain sentence under the card heading, for a view card. The one place that sentence is written.*/
                            description: z
                              .string()
                              .min(1)
                              .max(160)
                              .describe(
                                "One plain sentence under the card heading, for a view card. The one place that sentence is written.",
                              )
                              .optional(),
                            /**A view card's choices that set no setting (a switch that installs or removes a part): the one place their label and description are written.*/
                            choices: z
                              .array(
                                z
                                  .object({
                                    id: z
                                      .string()
                                      .regex(new RegExp("^[a-z][a-z0-9_-]*$")),
                                    label: z.string().min(1).max(60),
                                    description: z.string().min(1).max(160),
                                  })
                                  .strict(),
                              )
                              .min(1)
                              .describe(
                                "A view card's choices that set no setting (a switch that installs or removes a part): the one place their label and description are written.",
                              )
                              .optional(),
                            collapsed: z.boolean().default(false),
                            order: z.number().int().optional(),
                            /**The role ladder, most to least privileged. min_role is the lowest role that may see the thing.*/
                            min_role: z
                              .enum([
                                "owner",
                                "admin",
                                "adult",
                                "teen",
                                "child",
                                "guest",
                              ])
                              .describe(
                                "The role ladder, most to least privileged. min_role is the lowest role that may see the thing.",
                              )
                              .optional(),
                            bands: z
                              .array(z.enum(["child", "teen", "adult"]))
                              .min(1)
                              .refine(
                                (arr) =>
                                  arr.every(
                                    (item, i) => arr.indexOf(item) == i,
                                  ),
                                "All items must be unique!",
                              )
                              .optional(),
                            needs: z
                              .array(z.string().min(1))
                              .refine(
                                (arr) =>
                                  arr.every(
                                    (item, i) => arr.indexOf(item) == i,
                                  ),
                                "All items must be unique!",
                              )
                              .optional(),
                            /**Draw the card's list-choice keys as one checkbox grid: a row per list, a column per user type. The rows come from the named policy file (one definition); each column is the existing multi-select key for that user type, so the grid reads and writes the same values and keeps no second store. Those keys are hidden from the card's ordinary rows (each key is drawn once). The card's other keys still draw as rows under the grid.*/
                            matrix: z
                              .object({
                                /**The policy file the rows come from (spec/search/blocklists.json or spec/news/feed-lists.json). house/exposure has no spec file: the host supplies the rows at run time from the household's Home Assistant exposure list. A list in its locked_for for a column's band shows checked and disabled. A list whose offered_for leaves a column's band out shows unchecked and disabled, with the unavailable_note.*/
                                rows: z
                                  .enum([
                                    "search/blocklists",
                                    "news/feed-lists",
                                    "house/exposure",
                                  ])
                                  .describe(
                                    "The policy file the rows come from (spec/search/blocklists.json or spec/news/feed-lists.json). house/exposure has no spec file: the host supplies the rows at run time from the household's Home Assistant exposure list. A list in its locked_for for a column's band shows checked and disabled. A list whose offered_for leaves a column's band out shows unchecked and disabled, with the unavailable_note.",
                                  ),
                                /**The heading over the row labels. Omitted, the renderer says Kind of site.*/
                                rows_label: z
                                  .string()
                                  .min(1)
                                  .max(40)
                                  .describe(
                                    "The heading over the row labels. Omitted, the renderer says Kind of site.",
                                  )
                                  .optional(),
                                columns: z
                                  .array(
                                    z
                                      .object({
                                        label: z.string().min(1).max(20),
                                        /**A select key with range.multiple in this card's group and scope.*/
                                        key: z
                                          .string()
                                          .min(1)
                                          .describe(
                                            "A select key with range.multiple in this card's group and scope.",
                                          ),
                                        band: z.enum([
                                          "child",
                                          "teen",
                                          "adult",
                                        ]),
                                      })
                                      .strict(),
                                  )
                                  .min(1)
                                  .max(3),
                                /**The plain reason shown under the grid when any cell is locked.*/
                                locked_note: z
                                  .string()
                                  .min(1)
                                  .describe(
                                    "The plain reason shown under the grid when any cell is locked.",
                                  )
                                  .optional(),
                                /**The plain reason shown under the grid when a list is not offered to a column's user type.*/
                                unavailable_note: z
                                  .string()
                                  .min(1)
                                  .describe(
                                    "The plain reason shown under the grid when a list is not offered to a column's user type.",
                                  )
                                  .optional(),
                                /**What the person sees when a tick does not save: what happened and what to do.*/
                                save_error: z
                                  .string()
                                  .min(1)
                                  .describe(
                                    "What the person sees when a tick does not save: what happened and what to do.",
                                  )
                                  .optional(),
                              })
                              .strict()
                              .describe(
                                "Draw the card's list-choice keys as one checkbox grid: a row per list, a column per user type. The rows come from the named policy file (one definition); each column is the existing multi-select key for that user type, so the grid reads and writes the same values and keeps no second store. Those keys are hidden from the card's ordinary rows (each key is drawn once). The card's other keys still draw as rows under the grid.",
                              )
                              .optional(),
                            /**Named sentences a view card draws (banners, counters, badges, dialog and confirm text): the one place they are written. Placeholders in braces, such as {count}, are filled by the view.*/
                            copy: z
                              .record(z.string(), z.string().min(1).max(200))
                              .describe(
                                "Named sentences a view card draws (banners, counters, badges, dialog and confirm text): the one place they are written. Placeholders in braces, such as {count}, are filled by the view.",
                              )
                              .optional(),
                          })
                          .strict()
                          .describe(
                            "One card: either a registry group at one scope (group and scope together) or a list of link rows (links), or a view (view), never links with the others. areas-check.ts enforces the pairing.",
                          ),
                      )
                      .min(1)
                      .optional(),
                    /**keys only: a view drawn above the cards.*/
                    lead_view: z
                      .enum([
                        "account.profile",
                        "account.voice",
                        "account.likeness",
                        "account.device_appearance",
                        "chat.skills",
                        "chat.shortcuts",
                        "home.commands",
                        "home.voice_catalog",
                        "home.engine_admin",
                        "stack.general",
                        "stack.monitor",
                        "stack.engines",
                        "stack.maintain",
                        "home.devices_admin",
                        "home.routing_stats",
                        "home.reference_library",
                        "home.pictures_library",
                        "home.media_library",
                        "home.media_pictures",
                        "home.media_kids",
                        "home.media_videos",
                        "home.media_music",
                        "home.media_styles",
                        "account.coding_keys",
                        "account.connected_accounts",
                        "ai.job_choices",
                        "ai.always_on",
                        "ai.glance",
                      ])
                      .describe("keys only: a view drawn above the cards.")
                      .optional(),
                    /**keys only: a view drawn below the cards.*/
                    trail_view: z
                      .enum([
                        "account.profile",
                        "account.voice",
                        "account.likeness",
                        "account.device_appearance",
                        "chat.skills",
                        "chat.shortcuts",
                        "home.commands",
                        "home.voice_catalog",
                        "home.engine_admin",
                        "stack.general",
                        "stack.monitor",
                        "stack.engines",
                        "stack.maintain",
                        "home.devices_admin",
                        "home.routing_stats",
                        "home.reference_library",
                        "home.pictures_library",
                        "home.media_library",
                        "home.media_pictures",
                        "home.media_kids",
                        "home.media_videos",
                        "home.media_music",
                        "home.media_styles",
                        "account.coding_keys",
                        "account.connected_accounts",
                        "ai.job_choices",
                        "ai.always_on",
                        "ai.glance",
                      ])
                      .describe("keys only: a view drawn below the cards.")
                      .optional(),
                    /**A named view in Home's view table. The list is closed so a package cannot name one Home does not have.*/
                    view: z
                      .enum([
                        "account.profile",
                        "account.voice",
                        "account.likeness",
                        "account.device_appearance",
                        "chat.skills",
                        "chat.shortcuts",
                        "home.commands",
                        "home.voice_catalog",
                        "home.engine_admin",
                        "stack.general",
                        "stack.monitor",
                        "stack.engines",
                        "stack.maintain",
                        "home.devices_admin",
                        "home.routing_stats",
                        "home.reference_library",
                        "home.pictures_library",
                        "home.media_library",
                        "home.media_pictures",
                        "home.media_kids",
                        "home.media_videos",
                        "home.media_music",
                        "home.media_styles",
                        "account.coding_keys",
                        "account.connected_accounts",
                        "ai.job_choices",
                        "ai.always_on",
                        "ai.glance",
                      ])
                      .describe(
                        "A named view in Home's view table. The list is closed so a package cannot name one Home does not have.",
                      )
                      .optional(),
                    /**An in-app path. {self} is the only placeholder, resolved on the client to the viewer's own id; no other person id can appear.*/
                    href: z
                      .string()
                      .regex(new RegExp("^/([^{}]|\\{self\\})*$"))
                      .describe(
                        "An in-app path. {self} is the only placeholder, resolved on the client to the viewer's own id; no other person id can appear.",
                      )
                      .optional(),
                    /**Extra words the area's own search matches.*/
                    keywords: z
                      .array(z.string().min(1))
                      .refine(
                        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
                        "All items must be unique!",
                      )
                      .describe("Extra words the area's own search matches.")
                      .optional(),
                    order: z.number().int().optional(),
                    /**The role ladder, most to least privileged. min_role is the lowest role that may see the thing.*/
                    min_role: z
                      .enum([
                        "owner",
                        "admin",
                        "adult",
                        "teen",
                        "child",
                        "guest",
                      ])
                      .describe(
                        "The role ladder, most to least privileged. min_role is the lowest role that may see the thing.",
                      )
                      .optional(),
                    bands: z
                      .array(z.enum(["child", "teen", "adult"]))
                      .min(1)
                      .refine(
                        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
                        "All items must be unique!",
                      )
                      .optional(),
                    needs: z
                      .array(z.string().min(1))
                      .refine(
                        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
                        "All items must be unique!",
                      )
                      .optional(),
                    /**Subtopics in declaration order; the shell persists the open tab in ?tab=.*/
                    tabs: z
                      .array(
                        z
                          .object({
                            id: z
                              .string()
                              .regex(new RegExp("^[a-z][a-z0-9-]*$")),
                            label: z.string().min(1).max(40),
                            /**A named view drawn after this tab’s cards.*/
                            view: z
                              .enum([
                                "account.profile",
                                "account.voice",
                                "account.likeness",
                                "account.device_appearance",
                                "chat.skills",
                                "chat.shortcuts",
                                "home.commands",
                                "home.voice_catalog",
                                "home.engine_admin",
                                "stack.general",
                                "stack.monitor",
                                "stack.engines",
                                "stack.maintain",
                                "home.devices_admin",
                                "home.routing_stats",
                                "home.reference_library",
                                "home.pictures_library",
                                "home.media_library",
                                "home.media_pictures",
                                "home.media_kids",
                                "home.media_videos",
                                "home.media_music",
                                "home.media_styles",
                                "account.coding_keys",
                                "account.connected_accounts",
                                "ai.job_choices",
                                "ai.always_on",
                                "ai.glance",
                              ])
                              .describe(
                                "A named view drawn after this tab’s cards.",
                              )
                              .optional(),
                            /**The role ladder, most to least privileged. min_role is the lowest role that may see the thing.*/
                            min_role: z
                              .enum([
                                "owner",
                                "admin",
                                "adult",
                                "teen",
                                "child",
                                "guest",
                              ])
                              .describe(
                                "The role ladder, most to least privileged. min_role is the lowest role that may see the thing.",
                              )
                              .optional(),
                            bands: z
                              .array(z.enum(["child", "teen", "adult"]))
                              .min(1)
                              .refine(
                                (arr) =>
                                  arr.every(
                                    (item, i) => arr.indexOf(item) == i,
                                  ),
                                "All items must be unique!",
                              )
                              .optional(),
                            needs: z
                              .array(z.string().min(1))
                              .refine(
                                (arr) =>
                                  arr.every(
                                    (item, i) => arr.indexOf(item) == i,
                                  ),
                                "All items must be unique!",
                              )
                              .optional(),
                          })
                          .strict()
                          .describe(
                            "A settings page tab with optional view and audience constraints.",
                          ),
                      )
                      .min(1)
                      .max(6)
                      .describe(
                        "Subtopics in declaration order; the shell persists the open tab in ?tab=.",
                      )
                      .optional(),
                    /**Tab id for a section view, lead_view or trail_view.*/
                    view_tab: z
                      .string()
                      .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                      .describe(
                        "Tab id for a section view, lead_view or trail_view.",
                      )
                      .optional(),
                    /**A record detail screen at /settings/<area>/<section>/<id>; it is not an additional page.*/
                    detail: z
                      .object({
                        param: z
                          .string()
                          .regex(new RegExp("^[a-z][a-z0-9_]*$")),
                        /**A named view in Home's view table. The list is closed so a package cannot name one Home does not have.*/
                        view: z
                          .enum([
                            "account.profile",
                            "account.voice",
                            "account.likeness",
                            "account.device_appearance",
                            "chat.skills",
                            "chat.shortcuts",
                            "home.commands",
                            "home.voice_catalog",
                            "home.engine_admin",
                            "stack.general",
                            "stack.monitor",
                            "stack.engines",
                            "stack.maintain",
                            "home.devices_admin",
                            "home.routing_stats",
                            "home.reference_library",
                            "home.pictures_library",
                            "home.media_library",
                            "home.media_pictures",
                            "home.media_kids",
                            "home.media_videos",
                            "home.media_music",
                            "home.media_styles",
                            "account.coding_keys",
                            "account.connected_accounts",
                            "ai.job_choices",
                            "ai.always_on",
                            "ai.glance",
                          ])
                          .describe(
                            "A named view in Home's view table. The list is closed so a package cannot name one Home does not have.",
                          ),
                        tabs: z
                          .array(
                            z
                              .object({
                                id: z
                                  .string()
                                  .regex(new RegExp("^[a-z][a-z0-9-]*$")),
                                label: z.string().min(1).max(40),
                                /**A named view drawn after this tab’s cards.*/
                                view: z
                                  .enum([
                                    "account.profile",
                                    "account.voice",
                                    "account.likeness",
                                    "account.device_appearance",
                                    "chat.skills",
                                    "chat.shortcuts",
                                    "home.commands",
                                    "home.voice_catalog",
                                    "home.engine_admin",
                                    "stack.general",
                                    "stack.monitor",
                                    "stack.engines",
                                    "stack.maintain",
                                    "home.devices_admin",
                                    "home.routing_stats",
                                    "home.reference_library",
                                    "home.pictures_library",
                                    "home.media_library",
                                    "home.media_pictures",
                                    "home.media_kids",
                                    "home.media_videos",
                                    "home.media_music",
                                    "home.media_styles",
                                    "account.coding_keys",
                                    "account.connected_accounts",
                                    "ai.job_choices",
                                    "ai.always_on",
                                    "ai.glance",
                                  ])
                                  .describe(
                                    "A named view drawn after this tab’s cards.",
                                  )
                                  .optional(),
                                /**The role ladder, most to least privileged. min_role is the lowest role that may see the thing.*/
                                min_role: z
                                  .enum([
                                    "owner",
                                    "admin",
                                    "adult",
                                    "teen",
                                    "child",
                                    "guest",
                                  ])
                                  .describe(
                                    "The role ladder, most to least privileged. min_role is the lowest role that may see the thing.",
                                  )
                                  .optional(),
                                bands: z
                                  .array(z.enum(["child", "teen", "adult"]))
                                  .min(1)
                                  .refine(
                                    (arr) =>
                                      arr.every(
                                        (item, i) => arr.indexOf(item) == i,
                                      ),
                                    "All items must be unique!",
                                  )
                                  .optional(),
                                needs: z
                                  .array(z.string().min(1))
                                  .refine(
                                    (arr) =>
                                      arr.every(
                                        (item, i) => arr.indexOf(item) == i,
                                      ),
                                    "All items must be unique!",
                                  )
                                  .optional(),
                              })
                              .strict()
                              .describe(
                                "A settings page tab with optional view and audience constraints.",
                              ),
                          )
                          .min(2)
                          .max(5)
                          .optional(),
                      })
                      .strict()
                      .describe(
                        "A record detail screen at /settings/<area>/<section>/<id>; it is not an additional page.",
                      )
                      .optional(),
                    /**Nested settings pages listed after the section's cards. The host owns their route.*/
                    pages: z
                      .array(
                        z
                          .object({
                            id: z
                              .string()
                              .regex(new RegExp("^[a-z][a-z0-9-]{0,31}$")),
                            label: z.string().min(1).max(40),
                            /**The id of the page in the same section this page opens from. Absent: the page opens from the section.*/
                            parent: z
                              .string()
                              .regex(new RegExp("^[a-z][a-z0-9-]{0,31}$"))
                              .describe(
                                "The id of the page in the same section this page opens from. Absent: the page opens from the section.",
                              )
                              .optional(),
                            summary: z.string().min(1).max(160).optional(),
                            cards: z
                              .array(
                                z
                                  .object({
                                    /**The card's heading; the one place a group's title is written.*/
                                    label: z
                                      .string()
                                      .min(1)
                                      .max(60)
                                      .describe(
                                        "The card's heading; the one place a group's title is written.",
                                      ),
                                    /**A registry group: SettingsKey lives_in.*/
                                    group: z
                                      .string()
                                      .min(1)
                                      .describe(
                                        "A registry group: SettingsKey lives_in.",
                                      )
                                      .optional(),
                                    /**Several registry groups one view draws together (a card with a view and a scope, never with group).*/
                                    groups: z
                                      .array(z.string().min(1))
                                      .min(2)
                                      .describe(
                                        "Several registry groups one view draws together (a card with a view and a scope, never with group).",
                                      )
                                      .optional(),
                                    /**The section tab that contains this card. Omitted cards appear in the summary strip above the tabs.*/
                                    tab: z
                                      .string()
                                      .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                                      .describe(
                                        "The section tab that contains this card. Omitted cards appear in the summary strip above the tabs.",
                                      )
                                      .optional(),
                                    scope: z
                                      .enum(["household", "person", "device"])
                                      .optional(),
                                    /**Which key levels this card draws. Absent means basic and advanced. Expert keys are drawn only by a card in a section with id developer, whose levels are exactly [expert].*/
                                    levels: z
                                      .array(
                                        z.enum(["basic", "advanced", "expert"]),
                                      )
                                      .min(1)
                                      .refine(
                                        (arr) =>
                                          arr.every(
                                            (item, i) => arr.indexOf(item) == i,
                                          ),
                                        "All items must be unique!",
                                      )
                                      .describe(
                                        "Which key levels this card draws. Absent means basic and advanced. Expert keys are drawn only by a card in a section with id developer, whose levels are exactly [expert].",
                                      )
                                      .optional(),
                                    /**A card of link rows to existing pages instead of keys.*/
                                    links: z
                                      .array(
                                        z
                                          .object({
                                            label: z.string().min(1).max(60),
                                            /**An in-app path. {self} is the only placeholder, resolved on the client to the viewer's own id; no other person id can appear.*/
                                            href: z
                                              .string()
                                              .regex(
                                                new RegExp(
                                                  "^/([^{}]|\\{self\\})*$",
                                                ),
                                              )
                                              .describe(
                                                "An in-app path. {self} is the only placeholder, resolved on the client to the viewer's own id; no other person id can appear.",
                                              ),
                                            icon: z
                                              .string()
                                              .regex(
                                                new RegExp("^[a-z][a-z0-9-]*$"),
                                              )
                                              .optional(),
                                            /**The role ladder, most to least privileged. min_role is the lowest role that may see the thing.*/
                                            min_role: z
                                              .enum([
                                                "owner",
                                                "admin",
                                                "adult",
                                                "teen",
                                                "child",
                                                "guest",
                                              ])
                                              .describe(
                                                "The role ladder, most to least privileged. min_role is the lowest role that may see the thing.",
                                              )
                                              .optional(),
                                          })
                                          .strict(),
                                      )
                                      .min(1)
                                      .describe(
                                        "A card of link rows to existing pages instead of keys.",
                                      )
                                      .optional(),
                                    /**A view that is this card's body, drawn in place of the group's default rows. With a group and scope the view draws that group's keys; without them it draws no keys.*/
                                    view: z
                                      .enum([
                                        "account.profile",
                                        "account.voice",
                                        "account.likeness",
                                        "account.device_appearance",
                                        "chat.skills",
                                        "chat.shortcuts",
                                        "home.commands",
                                        "home.voice_catalog",
                                        "home.engine_admin",
                                        "stack.general",
                                        "stack.monitor",
                                        "stack.engines",
                                        "stack.maintain",
                                        "home.devices_admin",
                                        "home.routing_stats",
                                        "home.reference_library",
                                        "home.pictures_library",
                                        "home.media_library",
                                        "home.media_pictures",
                                        "home.media_kids",
                                        "home.media_videos",
                                        "home.media_music",
                                        "home.media_styles",
                                        "account.coding_keys",
                                        "account.connected_accounts",
                                        "ai.job_choices",
                                        "ai.always_on",
                                        "ai.glance",
                                      ])
                                      .describe(
                                        "A view that is this card's body, drawn in place of the group's default rows. With a group and scope the view draws that group's keys; without them it draws no keys.",
                                      )
                                      .optional(),
                                    /**One plain sentence under the card heading, for a view card. The one place that sentence is written.*/
                                    description: z
                                      .string()
                                      .min(1)
                                      .max(160)
                                      .describe(
                                        "One plain sentence under the card heading, for a view card. The one place that sentence is written.",
                                      )
                                      .optional(),
                                    /**A view card's choices that set no setting (a switch that installs or removes a part): the one place their label and description are written.*/
                                    choices: z
                                      .array(
                                        z
                                          .object({
                                            id: z
                                              .string()
                                              .regex(
                                                new RegExp(
                                                  "^[a-z][a-z0-9_-]*$",
                                                ),
                                              ),
                                            label: z.string().min(1).max(60),
                                            description: z
                                              .string()
                                              .min(1)
                                              .max(160),
                                          })
                                          .strict(),
                                      )
                                      .min(1)
                                      .describe(
                                        "A view card's choices that set no setting (a switch that installs or removes a part): the one place their label and description are written.",
                                      )
                                      .optional(),
                                    collapsed: z.boolean().default(false),
                                    order: z.number().int().optional(),
                                    /**The role ladder, most to least privileged. min_role is the lowest role that may see the thing.*/
                                    min_role: z
                                      .enum([
                                        "owner",
                                        "admin",
                                        "adult",
                                        "teen",
                                        "child",
                                        "guest",
                                      ])
                                      .describe(
                                        "The role ladder, most to least privileged. min_role is the lowest role that may see the thing.",
                                      )
                                      .optional(),
                                    bands: z
                                      .array(z.enum(["child", "teen", "adult"]))
                                      .min(1)
                                      .refine(
                                        (arr) =>
                                          arr.every(
                                            (item, i) => arr.indexOf(item) == i,
                                          ),
                                        "All items must be unique!",
                                      )
                                      .optional(),
                                    needs: z
                                      .array(z.string().min(1))
                                      .refine(
                                        (arr) =>
                                          arr.every(
                                            (item, i) => arr.indexOf(item) == i,
                                          ),
                                        "All items must be unique!",
                                      )
                                      .optional(),
                                    /**Draw the card's list-choice keys as one checkbox grid: a row per list, a column per user type. The rows come from the named policy file (one definition); each column is the existing multi-select key for that user type, so the grid reads and writes the same values and keeps no second store. Those keys are hidden from the card's ordinary rows (each key is drawn once). The card's other keys still draw as rows under the grid.*/
                                    matrix: z
                                      .object({
                                        /**The policy file the rows come from (spec/search/blocklists.json or spec/news/feed-lists.json). house/exposure has no spec file: the host supplies the rows at run time from the household's Home Assistant exposure list. A list in its locked_for for a column's band shows checked and disabled. A list whose offered_for leaves a column's band out shows unchecked and disabled, with the unavailable_note.*/
                                        rows: z
                                          .enum([
                                            "search/blocklists",
                                            "news/feed-lists",
                                            "house/exposure",
                                          ])
                                          .describe(
                                            "The policy file the rows come from (spec/search/blocklists.json or spec/news/feed-lists.json). house/exposure has no spec file: the host supplies the rows at run time from the household's Home Assistant exposure list. A list in its locked_for for a column's band shows checked and disabled. A list whose offered_for leaves a column's band out shows unchecked and disabled, with the unavailable_note.",
                                          ),
                                        /**The heading over the row labels. Omitted, the renderer says Kind of site.*/
                                        rows_label: z
                                          .string()
                                          .min(1)
                                          .max(40)
                                          .describe(
                                            "The heading over the row labels. Omitted, the renderer says Kind of site.",
                                          )
                                          .optional(),
                                        columns: z
                                          .array(
                                            z
                                              .object({
                                                label: z
                                                  .string()
                                                  .min(1)
                                                  .max(20),
                                                /**A select key with range.multiple in this card's group and scope.*/
                                                key: z
                                                  .string()
                                                  .min(1)
                                                  .describe(
                                                    "A select key with range.multiple in this card's group and scope.",
                                                  ),
                                                band: z.enum([
                                                  "child",
                                                  "teen",
                                                  "adult",
                                                ]),
                                              })
                                              .strict(),
                                          )
                                          .min(1)
                                          .max(3),
                                        /**The plain reason shown under the grid when any cell is locked.*/
                                        locked_note: z
                                          .string()
                                          .min(1)
                                          .describe(
                                            "The plain reason shown under the grid when any cell is locked.",
                                          )
                                          .optional(),
                                        /**The plain reason shown under the grid when a list is not offered to a column's user type.*/
                                        unavailable_note: z
                                          .string()
                                          .min(1)
                                          .describe(
                                            "The plain reason shown under the grid when a list is not offered to a column's user type.",
                                          )
                                          .optional(),
                                        /**What the person sees when a tick does not save: what happened and what to do.*/
                                        save_error: z
                                          .string()
                                          .min(1)
                                          .describe(
                                            "What the person sees when a tick does not save: what happened and what to do.",
                                          )
                                          .optional(),
                                      })
                                      .strict()
                                      .describe(
                                        "Draw the card's list-choice keys as one checkbox grid: a row per list, a column per user type. The rows come from the named policy file (one definition); each column is the existing multi-select key for that user type, so the grid reads and writes the same values and keeps no second store. Those keys are hidden from the card's ordinary rows (each key is drawn once). The card's other keys still draw as rows under the grid.",
                                      )
                                      .optional(),
                                    /**Named sentences a view card draws (banners, counters, badges, dialog and confirm text): the one place they are written. Placeholders in braces, such as {count}, are filled by the view.*/
                                    copy: z
                                      .record(
                                        z.string(),
                                        z.string().min(1).max(200),
                                      )
                                      .describe(
                                        "Named sentences a view card draws (banners, counters, badges, dialog and confirm text): the one place they are written. Placeholders in braces, such as {count}, are filled by the view.",
                                      )
                                      .optional(),
                                  })
                                  .strict()
                                  .describe(
                                    "One card: either a registry group at one scope (group and scope together) or a list of link rows (links), or a view (view), never links with the others. areas-check.ts enforces the pairing.",
                                  ),
                              )
                              .min(1)
                              .optional(),
                            /**A named view in Home's view table. The list is closed so a package cannot name one Home does not have.*/
                            view: z
                              .enum([
                                "account.profile",
                                "account.voice",
                                "account.likeness",
                                "account.device_appearance",
                                "chat.skills",
                                "chat.shortcuts",
                                "home.commands",
                                "home.voice_catalog",
                                "home.engine_admin",
                                "stack.general",
                                "stack.monitor",
                                "stack.engines",
                                "stack.maintain",
                                "home.devices_admin",
                                "home.routing_stats",
                                "home.reference_library",
                                "home.pictures_library",
                                "home.media_library",
                                "home.media_pictures",
                                "home.media_kids",
                                "home.media_videos",
                                "home.media_music",
                                "home.media_styles",
                                "account.coding_keys",
                                "account.connected_accounts",
                                "ai.job_choices",
                                "ai.always_on",
                                "ai.glance",
                              ])
                              .describe(
                                "A named view in Home's view table. The list is closed so a package cannot name one Home does not have.",
                              )
                              .optional(),
                            /**The role ladder, most to least privileged. min_role is the lowest role that may see the thing.*/
                            min_role: z
                              .enum([
                                "owner",
                                "admin",
                                "adult",
                                "teen",
                                "child",
                                "guest",
                              ])
                              .describe(
                                "The role ladder, most to least privileged. min_role is the lowest role that may see the thing.",
                              )
                              .optional(),
                            bands: z
                              .array(z.enum(["child", "teen", "adult"]))
                              .min(1)
                              .refine(
                                (arr) =>
                                  arr.every(
                                    (item, i) => arr.indexOf(item) == i,
                                  ),
                                "All items must be unique!",
                              )
                              .optional(),
                            needs: z
                              .array(z.string().min(1))
                              .refine(
                                (arr) =>
                                  arr.every(
                                    (item, i) => arr.indexOf(item) == i,
                                  ),
                                "All items must be unique!",
                              )
                              .optional(),
                          })
                          .strict(),
                      )
                      .min(1)
                      .describe(
                        "Nested settings pages listed after the section's cards. The host owns their route.",
                      )
                      .optional(),
                    /**Whether the page edits the viewer’s own settings or household settings.*/
                    scope: z
                      .enum(["person", "household"])
                      .describe(
                        "Whether the page edits the viewer’s own settings or household settings.",
                      )
                      .optional(),
                  })
                  .strict()
                  .describe(
                    "One section. kind keys needs cards, view needs a view, link needs an href. areas-check.ts refuses fields that belong to another kind.",
                  ),
              )
              .min(1),
          })
          .strict()
          .describe(
            "This package's own settings area (SPEC-SETAREA-01): an app's settings page, drawn by the one settings shell and opened from the app's gear. Same record as spec/settings/areas.json. The manifest lint (spec/settings/areas-check.ts) refuses an area id that is a reserved legacy route id or a central area (account, home, chat).",
          )
          .optional(),
        /**MEDIA-HEADER-01. What this app puts in the shell's one header row (design rule S2): the app's own buttons, left of the companion avatar, in this order. `search` is a field-shaped trigger that opens the app's own scoped search (the `contributes.sidebar.search` node); it searches only this app's records and never offers a whole-home scope, because global Search lives only in the rail (S1). `modes` is a segmented control; the chosen mode is the URL, remembered per person, and a mode the viewer may not use is not drawn. `actions` is at most one primary button and an overflow menu. Below 900 px the search trigger collapses to an icon, and on a phone the shell's bar and drawer carry the same entries. The manifest lint (spec/ui/app-check.ts) checks every page, action and the search against the package.*/
        header: z
          .object({
            /**Draw the search trigger. Needs `contributes.sidebar.search`, which supplies the search node, its recents and its submit.*/
            search: z
              .object({
                /**The trigger's words, such as Search music.*/
                label: z
                  .string()
                  .min(1)
                  .max(40)
                  .describe("The trigger's words, such as Search music.")
                  .optional(),
              })
              .strict()
              .describe(
                "Draw the search trigger. Needs `contributes.sidebar.search`, which supplies the search node, its recents and its submit.",
              )
              .optional(),
            /**The segmented control, in order; the first is the default mode. A `contributes.sidebar` group with a `mode` is drawn only in that mode; a group with none is drawn in every mode.*/
            modes: z
              .array(
                z
                  .object({
                    id: z
                      .string()
                      .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                      .max(40),
                    label: z.string().min(1).max(40),
                    /**A lucide icon name.*/
                    icon: z
                      .string()
                      .min(1)
                      .max(40)
                      .describe("A lucide icon name.")
                      .optional(),
                    /**The page this mode lands on; a `contributes.pages` id.*/
                    page: z
                      .string()
                      .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                      .max(40)
                      .describe(
                        "The page this mode lands on; a `contributes.pages` id.",
                      ),
                  })
                  .strict(),
              )
              .min(2)
              .max(3)
              .describe(
                "The segmented control, in order; the first is the default mode. A `contributes.sidebar` group with a `mode` is drawn only in that mode; a group with none is drawn in every mode.",
              )
              .optional(),
            /**At most one primary button and an overflow menu.*/
            actions: z
              .object({
                primary: z
                  .object({
                    label: z.string().min(1).max(40),
                    /**A lucide icon name.*/
                    icon: z
                      .string()
                      .min(1)
                      .max(40)
                      .describe("A lucide icon name.")
                      .optional(),
                    /**A spec/ui/schema.json `action`, usually a `navigate` inside this app.*/
                    open: z
                      .record(z.string(), z.any())
                      .describe(
                        "A spec/ui/schema.json `action`, usually a `navigate` inside this app.",
                      ),
                  })
                  .strict()
                  .optional(),
                /**The overflow menu, in order.*/
                more: z
                  .array(
                    z
                      .object({
                        label: z.string().min(1).max(40),
                        /**A lucide icon name.*/
                        icon: z
                          .string()
                          .min(1)
                          .max(40)
                          .describe("A lucide icon name.")
                          .optional(),
                        /**A spec/ui/schema.json `action`.*/
                        open: z
                          .record(z.string(), z.any())
                          .describe("A spec/ui/schema.json `action`."),
                      })
                      .strict(),
                  )
                  .min(1)
                  .max(6)
                  .describe("The overflow menu, in order.")
                  .optional(),
              })
              .strict()
              .describe("At most one primary button and an overflow menu.")
              .optional(),
          })
          .strict()
          .describe(
            "MEDIA-HEADER-01. What this app puts in the shell's one header row (design rule S2): the app's own buttons, left of the companion avatar, in this order. `search` is a field-shaped trigger that opens the app's own scoped search (the `contributes.sidebar.search` node); it searches only this app's records and never offers a whole-home scope, because global Search lives only in the rail (S1). `modes` is a segmented control; the chosen mode is the URL, remembered per person, and a mode the viewer may not use is not drawn. `actions` is at most one primary button and an overflow menu. Below 900 px the search trigger collapses to an icon, and on a phone the shell's bar and drawer carry the same entries. The manifest lint (spec/ui/app-check.ts) checks every page, action and the search against the package.",
          )
          .optional(),
        /**NEWS-SIDEBAR-01. This app's own sidebar column on wide screens: the app's search box and ordered groups of entries, drawn by the one kit sidebar beside the main rail (design rules S1, S2). The search is the same `search` node a page uses, a row group binds a `contributes.data` list the way a `list` node does, and an entry opens its target with the same `navigate` action, so no shape is spelled twice: those three objects are defined by spec/ui/schema.json (`search`, `package_binding`, `action`) and the hub validates them against it when the package loads, as it does a page. A page entry takes its label, icon and visibility from the page it names (the page's own `min_role` and the app's own switches), so no floor is repeated here. An entry, a `manage` row or a search box whose target page the viewer cannot open is not drawn, and a group left with no entries is not drawn. The manifest lint (spec/ui/app-check.ts) checks every page id, data id, action and field against the package. On a phone the shell's drawer lists the same entries.*/
        sidebar: z
          .object({
            /**The app's search box: a spec/ui/schema.json `search` node (`type: "search"`, `state`, `placeholder`, `recents` binding, `submit`, `clear_recents`).*/
            search: z
              .record(z.string(), z.any())
              .describe(
                'The app\'s search box: a spec/ui/schema.json `search` node (`type: "search"`, `state`, `placeholder`, `recents` binding, `submit`, `clear_recents`).',
              )
              .optional(),
            groups: z
              .array(
                z
                  .object({
                    id: z
                      .string()
                      .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                      .max(40),
                    title: z.string().min(1).max(40).optional(),
                    /**Entries that are this package's own pages, in this order. A group has exactly one of `pages` and `rows`; the manifest lint enforces it, because the generated models cannot say it.*/
                    pages: z
                      .array(
                        z
                          .string()
                          .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                          .max(40),
                      )
                      .min(1)
                      .max(8)
                      .refine(
                        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
                        "All items must be unique!",
                      )
                      .describe(
                        "Entries that are this package's own pages, in this order. A group has exactly one of `pages` and `rows`; the manifest lint enforces it, because the generated models cannot say it.",
                      )
                      .optional(),
                    rows: z
                      .object({
                        /**A spec/ui/schema.json `package_binding`: a `contributes.data` id with `rows: "list"`, bound as a `list` node binds it.*/
                        bind: z
                          .record(z.string(), z.any())
                          .describe(
                            'A spec/ui/schema.json `package_binding`: a `contributes.data` id with `rows: "list"`, bound as a `list` node binds it.',
                          ),
                        /**The row field that identifies it, as on a `list` node.*/
                        item_key_field: z
                          .string()
                          .min(1)
                          .max(40)
                          .describe(
                            "The row field that identifies it, as on a `list` node.",
                          )
                          .optional(),
                        /**The row field drawn as the entry's label, as on a `list` node.*/
                        item_label_field: z
                          .string()
                          .min(1)
                          .max(40)
                          .describe(
                            "The row field drawn as the entry's label, as on a `list` node.",
                          )
                          .optional(),
                        /**A dotted path to a lucide icon name or a same-origin image path (starting with `/`), as on a `list` node; never an address.*/
                        item_media_field: z
                          .string()
                          .min(1)
                          .max(40)
                          .describe(
                            "A dotted path to a lucide icon name or a same-origin image path (starting with `/`), as on a `list` node; never an address.",
                          )
                          .optional(),
                        /**Draw only the rows whose `followed` field is true.*/
                        only_followed: z
                          .boolean()
                          .describe(
                            "Draw only the rows whose `followed` field is true.",
                          )
                          .optional(),
                        /**A spec/ui/schema.json `action` run when an entry is chosen, usually a `navigate`; `{field}` placeholders in its state fill from the row.*/
                        open: z
                          .record(z.string(), z.any())
                          .describe(
                            "A spec/ui/schema.json `action` run when an entry is chosen, usually a `navigate`; `{field}` placeholders in its state fill from the row.",
                          ),
                        /**A last entry after the rows that opens a management page, such as Manage.*/
                        manage: z
                          .object({
                            label: z.string().min(1).max(40),
                            /**A spec/ui/schema.json `action`, usually a `navigate` to the management page.*/
                            open: z
                              .record(z.string(), z.any())
                              .describe(
                                "A spec/ui/schema.json `action`, usually a `navigate` to the management page.",
                              ),
                          })
                          .strict()
                          .describe(
                            "A last entry after the rows that opens a management page, such as Manage.",
                          )
                          .optional(),
                      })
                      .strict()
                      .optional(),
                    /**MEDIA-HEADER-01. Draw this group only in the named `contributes.header.modes` mode; no value draws it in every mode.*/
                    mode: z
                      .string()
                      .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                      .max(40)
                      .describe(
                        "MEDIA-HEADER-01. Draw this group only in the named `contributes.header.modes` mode; no value draws it in every mode.",
                      )
                      .optional(),
                  })
                  .strict(),
              )
              .min(1)
              .max(6),
          })
          .strict()
          .describe(
            "NEWS-SIDEBAR-01. This app's own sidebar column on wide screens: the app's search box and ordered groups of entries, drawn by the one kit sidebar beside the main rail (design rules S1, S2). The search is the same `search` node a page uses, a row group binds a `contributes.data` list the way a `list` node does, and an entry opens its target with the same `navigate` action, so no shape is spelled twice: those three objects are defined by spec/ui/schema.json (`search`, `package_binding`, `action`) and the hub validates them against it when the package loads, as it does a page. A page entry takes its label, icon and visibility from the page it names (the page's own `min_role` and the app's own switches), so no floor is repeated here. An entry, a `manage` row or a search box whose target page the viewer cannot open is not drawn, and a group left with no entries is not drawn. The manifest lint (spec/ui/app-check.ts) checks every page id, data id, action and field against the package. On a phone the shell's drawer lists the same entries.",
          )
          .optional(),
        /**wave-2.md's D-to-E contract: `GET /api/widgets` and `GET /api/widgets/:package/:id/data` list and serve these.*/
        widgets: z
          .array(
            z
              .object({
                id: z.string().min(1),
                title: z.string().min(1).max(40),
                size: z.enum(["card", "row", "tiles"]),
                /**How often Home should re-fetch this widget's data; the data itself still only ever comes from lib/packageCache.ts (step 3's own rule: never a live fetch in the request path).*/
                refresh_s: z
                  .number()
                  .int()
                  .gte(1)
                  .describe(
                    "How often Home should re-fetch this widget's data; the data itself still only ever comes from lib/packageCache.ts (step 3's own rule: never a live fetch in the request path).",
                  ),
                /**The floor role a person needs to see this widget; optional, and may only raise the package's own floor.*/
                min_role: z
                  .enum(["owner", "admin", "adult", "teen", "child", "guest"])
                  .describe(
                    "The floor role a person needs to see this widget; optional, and may only raise the package's own floor.",
                  )
                  .optional(),
                /**Home ordering priority; higher values come first.*/
                priority: z
                  .number()
                  .int()
                  .gte(0)
                  .lte(100)
                  .describe("Home ordering priority; higher values come first.")
                  .default(50),
                /**Whether this widget may be selected for Home's single hero position.*/
                hero: z
                  .boolean()
                  .describe(
                    "Whether this widget may be selected for Home's single hero position.",
                  )
                  .optional(),
                /**The id of an entry in this manifest's contributes.data array.*/
                data: z
                  .string()
                  .describe(
                    "The id of an entry in this manifest's contributes.data array.",
                  )
                  .optional(),
                /**Surfaces where this widget may appear.*/
                surfaces: z
                  .array(z.enum(["home", "tv", "robot"]))
                  .refine(
                    (arr) => arr.every((item, i) => arr.indexOf(item) == i),
                    "All items must be unique!",
                  )
                  .describe("Surfaces where this widget may appear.")
                  .default(["home"]),
                /**Resolved the same way `warm.keys` are - against household settings/state, not literal values in the manifest.*/
                inputs: z
                  .record(z.string(), z.any())
                  .describe(
                    "Resolved the same way `warm.keys` are - against household settings/state, not literal values in the manifest.",
                  )
                  .optional(),
              })
              .strict(),
          )
          .describe(
            "wave-2.md's D-to-E contract: `GET /api/widgets` and `GET /api/widgets/:package/:id/data` list and serve these.",
          )
          .optional(),
        /**6.2's own package-declared pages: the `app` kind (docs/plans/app-kind-2026-10-16.md). A package with pages is a launchable app at `/apps/<package id>`; its access (role, enabled, capabilities, platforms, Incognito) is the package's own, one definition.*/
        pages: z
          .array(
            z
              .object({
                /**Derives this page's own route: `/apps/<package id>/<page id>`, or bare `/apps/<package id>` when this is exactly "index". An app (a package with any page) needs exactly one page with id "index"; spec/ui/app-check.ts lints that, since JSON Schema cannot say it through the generated model.*/
                id: z
                  .string()
                  .regex(new RegExp("^[a-z][a-z0-9-]*$"))
                  .max(40)
                  .describe(
                    'Derives this page\'s own route: `/apps/<package id>/<page id>`, or bare `/apps/<package id>` when this is exactly "index". An app (a package with any page) needs exactly one page with id "index"; spec/ui/app-check.ts lints that, since JSON Schema cannot say it through the generated model.',
                  ),
                icon: z.string().optional(),
                /**Extra search words for the app launcher and command palette (APP-KIND-01). Read on the "index" page only; the app's name, description and category come from the manifest's `display`, `description` and `category`.*/
                keywords: z
                  .array(z.string().min(1).max(24))
                  .max(8)
                  .describe(
                    "Extra search words for the app launcher and command palette (APP-KIND-01). Read on the \"index\" page only; the app's name, description and category come from the manifest's `display`, `description` and `category`.",
                  )
                  .optional(),
                label: z.string().min(1).max(40),
                /**On the page with id "index", true makes the app a launcher, search and pin entry (it reaches the left rail only as a pin: the person's own, or this page's `pinned_by_default`). On any other page, true makes it one of the app's own sections, drawn by the shell as in-app tabs on wide screens and in the phone drawer (design rules S1, S2); false leaves it reachable only by a link. A package never draws its own chrome.*/
                nav: z
                  .boolean()
                  .describe(
                    "On the page with id \"index\", true makes the app a launcher, search and pin entry (it reaches the left rail only as a pin: the person's own, or this page's `pinned_by_default`). On any other page, true makes it one of the app's own sections, drawn by the shell as in-app tabs on wide screens and in the phone drawer (design rules S1, S2); false leaves it reachable only by a link. A package never draws its own chrome.",
                  ),
                /**Read on the "index" page only. true pins the app in the left rail for every person who may open it and has never chosen their own pins (a person's saved `ui.pinned_apps` always wins). The hub already hides the app from anyone its role, age band, surface or Incognito rules refuse, so a default pin never shows a blocked app.*/
                pinned_by_default: z
                  .boolean()
                  .describe(
                    'Read on the "index" page only. true pins the app in the left rail for every person who may open it and has never chosen their own pins (a person\'s saved `ui.pinned_apps` always wins). The hub already hides the app from anyone its role, age band, surface or Incognito rules refuse, so a default pin never shows a blocked app.',
                  )
                  .optional(),
                /**Read on the "index" page only. Where a default pin sits among the other default pins, lowest first (ties break by app name). Without it the app sorts last.*/
                pin_order: z
                  .number()
                  .int()
                  .gte(0)
                  .lte(99)
                  .describe(
                    'Read on the "index" page only. Where a default pin sits among the other default pins, lowest first (ties break by app name). Without it the app sorts last.',
                  )
                  .optional(),
                /**NEWS-00: the floor role a person needs to see and open this page, its data ids and its actions. Optional; absent means the package's own `min_role`. A page may only raise the floor, never lower it below the package's (spec/ui/app-check.ts lints that, since JSON Schema cannot compare two fields). The hub hides the page from a person below it, answers 404 on its page route, and refuses its data and action routes. A role floor only; age still comes from the output floor and the answer-block filter.*/
                min_role: z
                  .enum(["owner", "admin", "adult", "teen", "child", "guest"])
                  .describe(
                    "NEWS-00: the floor role a person needs to see and open this page, its data ids and its actions. Optional; absent means the package's own `min_role`. A page may only raise the floor, never lower it below the package's (spec/ui/app-check.ts lints that, since JSON Schema cannot compare two fields). The hub hides the page from a person below it, answers 404 on its page route, and refuses its data and action routes. A role floor only; age still comes from the output floor and the answer-block filter.",
                  )
                  .optional(),
                /**"schema": spec/ui/schema.json document, rendered by the shared shell. The old "web" escape hatch is refused outright (design rule S2, owner-confirmed 2026-10-16): a page a native Go/SwiftUI client can't render would break the platform's own "one UI schema, every client" promise.*/
                kind: z
                  .literal("schema")
                  .describe(
                    '"schema": spec/ui/schema.json document, rendered by the shared shell. The old "web" escape hatch is refused outright (design rule S2, owner-confirmed 2026-10-16): a page a native Go/SwiftUI client can\'t render would break the platform\'s own "one UI schema, every client" promise.',
                  ),
                /**Names `pages/<module>.json` in the package directory: the schema document (kind: "schema") this page renders, served from GET /api/plugins/:id/pages/:pageId. A plain file stem, never a path.*/
                module: z
                  .string()
                  .regex(new RegExp("^[a-z][a-z0-9_-]*$"))
                  .max(40)
                  .describe(
                    'Names `pages/<module>.json` in the package directory: the schema document (kind: "schema") this page renders, served from GET /api/plugins/:id/pages/:pageId. A plain file stem, never a path.',
                  ),
              })
              .strict(),
          )
          .describe(
            "6.2's own package-declared pages: the `app` kind (docs/plans/app-kind-2026-10-16.md). A package with pages is a launchable app at `/apps/<package id>`; its access (role, enabled, capabilities, platforms, Incognito) is the package's own, one definition.",
          )
          .optional(),
        /**App page data (APP-KIND-01): what `POST /api/plugins/:id/data/:dataId` serves to a page binding of source "package". An entry with `surface` runs the package recipe with the host-resolved place and returns {as_of, blocks, degraded?}; blocks pass the manifest's `returns_blocks`, the person's band and the output floor.*/
        data: z
          .array(
            z
              .object({
                id: z.string().regex(new RegExp("^[a-z][a-z0-9-]*$")).max(40),
                /**A place surface (PLACE-WEATHER-01). The host, never the model or the page, resolves the chosen place for this surface and injects its coordinates into the package recipe call; coordinates are consumed in that call and never stored, logged or cached by text.*/
                surface: z
                  .enum(["weather", "maps"])
                  .describe(
                    "A place surface (PLACE-WEATHER-01). The host, never the model or the page, resolves the chosen place for this surface and injects its coordinates into the package recipe call; coordinates are consumed in that call and never stored, logged or cached by text.",
                  )
                  .optional(),
                /**This entry returns rows (not blocks) for a picker or a list: "places" is the asking person's saved places for `surface`, as {id, label}; "list" (NEWS-00) is a bare array of row objects the package's own hub route builds for a `list` node (no `surface`). An entry with `rows` runs no recipe.*/
                rows: z
                  .enum(["places", "list"])
                  .describe(
                    'This entry returns rows (not blocks) for a picker or a list: "places" is the asking person\'s saved places for `surface`, as {id, label}; "list" (NEWS-00) is a bare array of row objects the package\'s own hub route builds for a `list` node (no `surface`). An entry with `rows` runs no recipe.',
                  )
                  .optional(),
                /**Literal recipe inputs, the same shape as a widget's `inputs`.*/
                inputs: z
                  .record(z.string(), z.any())
                  .describe(
                    "Literal recipe inputs, the same shape as a widget's `inputs`.",
                  )
                  .optional(),
                /**How long the shell treats a data call as fresh before re-asking; the package cache still decides what the recipe itself fetches.*/
                refresh_s: z
                  .number()
                  .int()
                  .gte(1)
                  .describe(
                    "How long the shell treats a data call as fresh before re-asking; the package cache still decides what the recipe itself fetches.",
                  )
                  .optional(),
              })
              .strict(),
          )
          .max(16)
          .describe(
            "App page data (APP-KIND-01): what `POST /api/plugins/:id/data/:dataId` serves to a page binding of source \"package\". An entry with `surface` runs the package recipe with the host-resolved place and returns {as_of, blocks, degraded?}; blocks pass the manifest's `returns_blocks`, the person's band and the output floor.",
          )
          .optional(),
        /**SPEC-TOUR-01: package-declared guided tours, validated by the shared Tour schema.*/
        tours: z
          .array(
            z
              .object({
                id: z.string().min(1),
                version: z.number().int().gte(1),
                title: z.string().min(1).max(80),
                starts_on: z.string().min(1).optional(),
                audience: z
                  .array(z.enum(["adult", "teen", "child"]))
                  .min(1)
                  .refine(
                    (arr) => arr.every((item, i) => arr.indexOf(item) == i),
                    "All items must be unique!",
                  ),
                steps: z
                  .array(
                    z
                      .object({
                        id: z.string().min(1).optional(),
                        target: z.string().min(1).optional(),
                        hero_slide: z.string().min(1).optional(),
                        media: z
                          .object({
                            src: z
                              .string()
                              .regex(new RegExp("^(?:/api/plugins/|[^/])"))
                              .min(1),
                            poster: z
                              .string()
                              .regex(new RegExp("^(?:/api/plugins/|[^/])"))
                              .min(1),
                            alt: z.string().min(1),
                          })
                          .strict()
                          .optional(),
                        try_it: z
                          .object({
                            label: z.string().min(1),
                            navigate: z
                              .string()
                              .regex(new RegExp("^/"))
                              .optional(),
                            state: z.record(z.string(), z.any()).optional(),
                          })
                          .strict()
                          .optional(),
                        title: z
                          .string()
                          .regex(new RegExp("^[^—]*$"))
                          .min(1)
                          .max(40)
                          .optional(),
                        body: z
                          .string()
                          .regex(new RegExp("^[^—]*$"))
                          .min(1)
                          .max(140)
                          .optional(),
                        title_by_audience: z
                          .object({
                            teen: z
                              .string()
                              .regex(new RegExp("^[^—]*$"))
                              .min(1)
                              .max(140)
                              .optional(),
                            child: z
                              .string()
                              .regex(new RegExp("^[^—]*$"))
                              .min(1)
                              .max(140)
                              .optional(),
                          })
                          .strict()
                          .optional(),
                        body_by_audience: z
                          .object({
                            teen: z
                              .string()
                              .regex(new RegExp("^[^—]*$"))
                              .min(1)
                              .max(140)
                              .optional(),
                            child: z
                              .string()
                              .regex(new RegExp("^[^—]*$"))
                              .min(1)
                              .max(140)
                              .optional(),
                          })
                          .strict()
                          .optional(),
                        placement: z
                          .enum([
                            "top",
                            "bottom",
                            "left",
                            "right",
                            "auto",
                            "center",
                          ])
                          .optional(),
                        order: z.number().int().gte(0).optional(),
                        condition: z
                          .object({
                            roles: z
                              .array(
                                z.enum([
                                  "owner",
                                  "admin",
                                  "adult",
                                  "teen",
                                  "child",
                                  "guest",
                                ]),
                              )
                              .min(1)
                              .refine(
                                (arr) =>
                                  arr.every(
                                    (item, i) => arr.indexOf(item) == i,
                                  ),
                                "All items must be unique!",
                              )
                              .optional(),
                            setting: z
                              .object({
                                key: z.string().min(1),
                                value: z.any(),
                              })
                              .strict()
                              .optional(),
                            capability: z.string().min(1).optional(),
                            surface: z.enum(["desktop", "phone"]).optional(),
                          })
                          .strict()
                          .optional(),
                      })
                      .strict(),
                  )
                  .min(1)
                  .max(5),
              })
              .strict()
              .describe(
                "A short, package-declared guided tour. Cross-field child-copy and hero-slide existence checks are enforced by the spec tour validator; hero_slide lookup may also be performed by Home's validator when slide data is available.",
              ),
          )
          .describe(
            "SPEC-TOUR-01: package-declared guided tours, validated by the shared Tour schema.",
          )
          .optional(),
      })
      .catchall(z.any())
      .describe(
        "Shell blueprints (6.1), keyed by blueprint kind: nav entries, pages, right-pane panels, settings sections, commands, quick actions, player hooks, admin sections. `additionalProperties: true` since most of 6.1's own blueprint kinds have no bundled package using them yet (Wave 1's `contributes: []` was a placeholder no package had populated); `widgets` and `pages` below are the two sub-fields session-d-packages-and-store.md steps 2/10 fix a real shape for. `pages` replaces a redundant top-level `pages: string[]` field (Session E flagged it 2026-09-06 as incompatible with this object shape and confirmed nothing in backend/src or frontend/src read it) - a package declaring a page uses `contributes.pages[]` now, never a second, competing field.",
      )
      .optional(),
    /**A declared setup flow, the one escape hatch beyond a plain settings form (docs/SETTINGS.md rule 1).*/
    setup: z
      .record(z.string(), z.any())
      .describe(
        "A declared setup flow, the one escape hatch beyond a plain settings form (docs/SETTINGS.md rule 1).",
      )
      .optional(),
    /**For integrations: what this package makes available to others (5.4).*/
    provides: z
      .array(z.string())
      .describe(
        "For integrations: what this package makes available to others (5.4).",
      )
      .optional(),
    /**Minimum hub/robot version this package needs.*/
    min_app: z
      .string()
      .regex(new RegExp("^[0-9]+\\.[0-9]+\\.[0-9]+$"))
      .describe("Minimum hub/robot version this package needs."),
    /**The @maipai/ui ui-v tag this package's UI was built against, if it ships one.*/
    kit_version: z
      .string()
      .describe(
        "The @maipai/ui ui-v tag this package's UI was built against, if it ships one.",
      )
      .optional(),
    /**Default reply shape hints for the router, if any.*/
    reply: z
      .record(z.string(), z.any())
      .describe("Default reply shape hints for the router, if any.")
      .optional(),
    /**Bounds handle(). Defaults per 4.9: 4000 on the robot, 8000 on the hub.*/
    timeout_ms: z
      .number()
      .int()
      .gte(1)
      .describe(
        "Bounds handle(). Defaults per 4.9: 4000 on the robot, 8000 on the hub.",
      )
      .optional(),
    /**A Tier 1 package's own answer when its Deno process crashes or times out (session-d-packages-and-store.md step 5) - required practically, not just structurally, for a Tier 1 package to clear bronze, since a crash with nothing to say is a dead end for whoever asked.*/
    fallback_reply: z
      .object({ text: z.string().min(1), speech: z.string().min(1).optional() })
      .strict()
      .describe(
        "A Tier 1 package's own answer when its Deno process crashes or times out (session-d-packages-and-store.md step 5) - required practically, not just structurally, for a Tier 1 package to clear bronze, since a crash with nothing to say is a dead end for whoever asked.",
      )
      .optional(),
    /**0: declarative (a recipe or prompt body). 1: Deno code.*/
    tier: z
      .union([z.literal(0), z.literal(1)])
      .describe("0: declarative (a recipe or prompt body). 1: Deno code."),
    /**The smoke test entry, run at install, update, and on a schedule (lib/smoke.ts). `kind: "static"` (loads only), `"recipe_fixture"` + `fixture` (a Tier 0 plugin's own recipe run against a fixture-seeded HostEmulator), or `"deno_test"` (Tier 1, session-d step 5).*/
    smoke: z
      .object({
        kind: z.enum(["static", "recipe_fixture", "deno_test"]),
        /**Path, relative to the package's own directory, to its smoke fixture. Required when kind is "recipe_fixture".*/
        fixture: z
          .string()
          .min(1)
          .describe(
            'Path, relative to the package\'s own directory, to its smoke fixture. Required when kind is "recipe_fixture".',
          )
          .optional(),
      })
      .catchall(z.any())
      .describe(
        'The smoke test entry, run at install, update, and on a schedule (lib/smoke.ts). `kind: "static"` (loads only), `"recipe_fixture"` + `fixture` (a Tier 0 plugin\'s own recipe run against a fixture-seeded HostEmulator), or `"deno_test"` (Tier 1, session-d step 5).',
      )
      .optional(),
    /**wave-2.md's C-to-D contract: typed read queries a package offers beyond its own recipe, for C's Tier 2 tool-calling router to call directly rather than routing a whole turn through this package's `handle`.*/
    exposes: z
      .object({
        queries: z
          .array(
            z
              .object({
                id: z.string().min(1),
                description: z.string().min(1).max(200),
                /**A JSON Schema for this query's arguments.*/
                args: z
                  .any()
                  .describe("A JSON Schema for this query's arguments."),
                /**A JSON Schema for this query's result.*/
                returns: z
                  .any()
                  .describe("A JSON Schema for this query's result."),
              })
              .strict(),
          )
          .optional(),
      })
      .strict()
      .describe(
        "wave-2.md's C-to-D contract: typed read queries a package offers beyond its own recipe, for C's Tier 2 tool-calling router to call directly rather than routing a whole turn through this package's `handle`.",
      )
      .optional(),
    quality_scale: z.enum(["bronze", "silver", "gold"]).optional(),
    /**The release channel this manifest version was published under (session-d step 6's store). A household's own per-package channel *choice* is store-side state, not this field - this is the publisher's declaration of what the version itself is.*/
    channel: z
      .enum(["stable", "beta"])
      .describe(
        "The release channel this manifest version was published under (session-d step 6's store). A household's own per-package channel *choice* is store-side state, not this field - this is the publisher's declaration of what the version itself is.",
      )
      .default("stable"),
    content_sha256: z.string().regex(new RegExp("^[a-f0-9]{64}$")).optional(),
    signature: z.string().optional(),
    signer: z.string().optional(),
    /**For a package that graduated to its own repo (5.1).*/
    source: z
      .object({
        repo: z.string().optional(),
        ref: z.string().optional(),
        sha: z.string().optional(),
      })
      .strict()
      .describe("For a package that graduated to its own repo (5.1).")
      .optional(),
    synth: z
      .object({
        based_on: z
          .object({
            kind: z.enum(["none", "household_member", "real_person"]),
            /**Required when kind is household_member.*/
            person_id: z
              .union([
                z
                  .string()
                  .regex(new RegExp("^person-[a-z0-9]{6,}$"))
                  .describe("Required when kind is household_member."),
                z.null().describe("Required when kind is household_member."),
              ])
              .describe("Required when kind is household_member.")
              .default(null),
            /**The real name when kind is real_person; always shown as Based on <name>. persona.display_name defaults to it and may differ (Donnie for a synth based on Donald Trump).*/
            name: z
              .union([
                z
                  .string()
                  .max(120)
                  .describe(
                    "The real name when kind is real_person; always shown as Based on <name>. persona.display_name defaults to it and may differ (Donnie for a synth based on Donald Trump).",
                  ),
                z
                  .null()
                  .describe(
                    "The real name when kind is real_person; always shown as Based on <name>. persona.display_name defaults to it and may differ (Donnie for a synth based on Donald Trump).",
                  ),
              ])
              .describe(
                "The real name when kind is real_person; always shown as Based on <name>. persona.display_name defaults to it and may differ (Donnie for a synth based on Donald Trump).",
              )
              .default(null),
            /**How often the researcher refreshes a real person's history; null means never after the first run.*/
            refresh: z
              .union([z.literal("1d"), z.literal("7d"), z.literal(null)])
              .describe(
                "How often the researcher refreshes a real person's history; null means never after the first run.",
              )
              .default("7d"),
            /**Set by the researcher when a real person's dated birth fact makes them under 18; carried into the CSAM check (rule 10). Never set by hand.*/
            minor: z
              .boolean()
              .describe(
                "Set by the researcher when a real person's dated birth fact makes them under 18; carried into the CSAM check (rule 10). Never set by hand.",
              )
              .default(false),
          })
          .strict(),
        life: z
          .object({
            /**False keeps the synth static. Always false when based_on.kind is not none.*/
            enabled: z
              .boolean()
              .describe(
                "False keeps the synth static. Always false when based_on.kind is not none.",
              ),
            seed: z.string().max(200).default(""),
          })
          .strict(),
        /**The saved subject that is this synth's look for pictures and films; null until one is made.*/
        subject_id: z
          .union([
            z
              .string()
              .regex(new RegExp("^msub-[a-z0-9]{6,}$"))
              .describe(
                "The saved subject that is this synth's look for pictures and films; null until one is made.",
              ),
            z
              .null()
              .describe(
                "The saved subject that is this synth's look for pictures and films; null until one is made.",
              ),
          ])
          .describe(
            "The saved subject that is this synth's look for pictures and films; null until one is made.",
          ),
        /**What the researcher must not overwrite (TALENT-13, TALENT-14).*/
        pins: z
          .object({
            dials: z.array(z.string()).default([]),
            examples: z.array(z.string()).default([]),
          })
          .strict()
          .describe(
            "What the researcher must not overwrite (TALENT-13, TALENT-14).",
          )
          .default({ dials: [], examples: [] }),
        /**For a synth based on a real person: each known phrase in persona.examples to the page it came from (TALENT-14).*/
        phrase_sources: z
          .record(z.string(), z.string().url())
          .describe(
            "For a synth based on a real person: each known phrase in persona.examples to the page it came from (TALENT-14).",
          )
          .default({}),
        /**The base synth this one was copied from when a person made it their companion (design 2.3). Null for a base.*/
        forked_from: z
          .union([
            z
              .string()
              .regex(new RegExp("^[a-z0-9][a-z0-9-]{0,39}$"))
              .describe(
                "The base synth this one was copied from when a person made it their companion (design 2.3). Null for a base.",
              ),
            z
              .null()
              .describe(
                "The base synth this one was copied from when a person made it their companion (design 2.3). Null for a base.",
              ),
          ])
          .describe(
            "The base synth this one was copied from when a person made it their companion (design 2.3). Null for a base.",
          )
          .default(null),
        /**Set on a companion fork: only this person (and a parent or admin for a minor) may see or use it. Null means household-wide by audience.*/
        private_to: z
          .union([
            z
              .string()
              .regex(new RegExp("^person-[a-z0-9]{6,}$"))
              .describe(
                "Set on a companion fork: only this person (and a parent or admin for a minor) may see or use it. Null means household-wide by audience.",
              ),
            z
              .null()
              .describe(
                "Set on a companion fork: only this person (and a parent or admin for a minor) may see or use it. Null means household-wide by audience.",
              ),
          ])
          .describe(
            "Set on a companion fork: only this person (and a parent or admin for a minor) may see or use it. Null means household-wide by audience.",
          )
          .default(null),
        owner_person_id: z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
        provenance: z.string(),
        created_at: z.string().datetime({ offset: true }),
        updated_at: z.string().datetime({ offset: true }),
        hlc: z.string().regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$")),
      })
      .strict()
      .optional(),
  })
  .strict()
  .describe(
    "One manifest format for every package kind (plugin, skill, app, companion, integration, model, wakeword, voice, theme, module). See platform plan 5.1 and .github's docs/PACKAGES.md.",
  );
export type PackageManifest = z.infer<typeof PackageManifest>;
