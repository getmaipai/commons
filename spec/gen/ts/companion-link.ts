// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/companion-link.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**A person's companion: a customizable link to one shared synth, never a copy (LINK-01, owner decision 2026-12-22). The link holds that person's own overrides and keys that person's own memories, conversations, tasks and per-companion settings by its id. Whatever it does not override follows the synth live. A link never changes the synth and is never listed as a synth. One link per person per synth.*/
export const CompanionLink = z
  .object({
    /**The companion id every store keys on; unique across synths and links.*/
    id: z
      .string()
      .regex(new RegExp("^hc-[a-z0-9]+(?:-[a-z0-9]+)*$"))
      .max(40)
      .describe(
        "The companion id every store keys on; unique across synths and links.",
      ),
    /**The owner. Only this person (and a manager of a minor owner) may see the link.*/
    person_id: z
      .string()
      .regex(new RegExp("^person-[a-z0-9]{6,}$"))
      .describe(
        "The owner. Only this person (and a manager of a minor owner) may see the link.",
      ),
    /**The base synth: a bundled companion or a household synth that is not itself a link.*/
    synth_id: z
      .string()
      .regex(new RegExp("^[a-z0-9][a-z0-9-]{0,39}$"))
      .describe(
        "The base synth: a bundled companion or a household synth that is not itself a link.",
      ),
    /**Sparse. A key that is absent follows the synth live; removing a key resets it.*/
    overrides: z
      .object({
        /**Companion fields this person changed.*/
        persona: z
          .object({
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            display_name: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            pronouns: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            tagline: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            backstory: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            interests: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            formality: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            complexity: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            engagement: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            filler_density: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            clock_style: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            hedging: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            social: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            behavior: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            examples: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            examples_child: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            examples_teen: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            examples_adult: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
            /**Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.*/
            look_prompt: z
              .any()
              .describe(
                "Same type as the field of the same name on the package manifest's companion block; the resolved companion is validated against that schema.",
              )
              .optional(),
          })
          .strict()
          .describe("Companion fields this person changed.")
          .optional(),
        voice: z
          .object({ voice_id: z.string().max(120).optional() })
          .strict()
          .optional(),
        look: z
          .object({
            /**True when this person made their own look; its files live in the link folder. Absent or false means the synth's look.*/
            own: z
              .boolean()
              .describe(
                "True when this person made their own look; its files live in the link folder. Absent or false means the synth's look.",
              )
              .optional(),
          })
          .strict()
          .optional(),
        speech: z
          .object({
            /**Same shape as companion.speech_style in the package manifest; checked against the output floor on save.*/
            speech_style: z
              .record(z.string(), z.any())
              .describe(
                "Same shape as companion.speech_style in the package manifest; checked against the output floor on save.",
              )
              .optional(),
          })
          .strict()
          .optional(),
      })
      .strict()
      .describe(
        "Sparse. A key that is absent follows the synth live; removing a key resets it.",
      )
      .default({}),
    provenance: z.string().max(80),
    created_at: z.string().datetime({ offset: true }),
    updated_at: z.string().datetime({ offset: true }),
    hlc: z.string(),
  })
  .strict()
  .describe(
    "A person's companion: a customizable link to one shared synth, never a copy (LINK-01, owner decision 2026-12-22). The link holds that person's own overrides and keys that person's own memories, conversations, tasks and per-companion settings by its id. Whatever it does not override follows the synth live. A link never changes the synth and is never listed as a synth. One link per person per synth.",
  );
export type CompanionLink = z.infer<typeof CompanionLink>;
