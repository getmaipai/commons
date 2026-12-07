// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/voice-library-entry.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**VOICES-10: one voice a person can browse, hear and pick, in one shape whatever its source (a catalog voice package, a community corpus, the engine's own presets). A source adapter turns its own labels into this shape; the Voices browser reads only this shape, so a new corpus never changes the browser. `name` is a short plain name built from gender, accent and tone ('Warm, calm - US woman'), unique within a list, never a file id, a reader name or any real person's name; the corpus and `source.speaker_id` are shown only in the attribution view. `accent.verified` is true when the source states the accent as recorded fact (a studio corpus's speaker table) or an independent accent check agreed with its label; it is false when the label is only a guess, or the check disagreed or was unsure. The browser then says 'accent unverified' and keeps the voice. `clip.address` is where the source keeps the audio (a path inside its package); `clip.url` is the hub path the browser plays, filled in by the hub when it lists the entry. `render` says how the voice speaks once picked: `clip` clones the packaged clip through the installed engine into an ordinary HouseholdVoice record (no second store, no second clone path); `engine_preset` names a voice the engine already has. `recommended` is the source manifest's flag for the rows that sort first and carry the Recommended tag.*/
export const VoiceLibraryEntry = z
  .object({
    /**`<source id>/<local id>`, stable across package versions; the value the browser sends back to pick or play the voice.*/
    id: z
      .string()
      .regex(
        new RegExp("^[a-z0-9][a-z0-9_.-]{0,40}/[a-z0-9][a-z0-9_.-]{0,80}$"),
      )
      .describe(
        "`<source id>/<local id>`, stable across package versions; the value the browser sends back to pick or play the voice.",
      ),
    /**The plain name the person sees. Never a file id, a reader name or a real person's name.*/
    name: z
      .string()
      .min(1)
      .max(60)
      .describe(
        "The plain name the person sees. Never a file id, a reader name or a real person's name.",
      ),
    /**Optional second line, such as 'Woman, United States'.*/
    detail: z
      .string()
      .max(120)
      .describe("Optional second line, such as 'Woman, United States'.")
      .optional(),
    gender: z.enum(["woman", "man", "neutral"]),
    /**BCP 47 language tag, such as 'en'.*/
    language: z
      .string()
      .regex(new RegExp("^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$"))
      .describe("BCP 47 language tag, such as 'en'."),
    language_name: z.string().min(1).max(40).optional(),
    /**ISO 3166 code of the accent's country, or null when unknown.*/
    country: z
      .union([
        z
          .string()
          .regex(new RegExp("^[A-Z]{2}(-[A-Z]{3})?$"))
          .describe(
            "ISO 3166 code of the accent's country, or null when unknown.",
          ),
        z
          .null()
          .describe(
            "ISO 3166 code of the accent's country, or null when unknown.",
          ),
      ])
      .describe("ISO 3166 code of the accent's country, or null when unknown.")
      .default(null),
    country_name: z.union([z.string().max(60), z.null()]).default(null),
    accent: z
      .object({
        /**The accent as the source labels it, such as 'American' or 'British'.*/
        label: z
          .string()
          .min(1)
          .max(40)
          .describe(
            "The accent as the source labels it, such as 'American' or 'British'.",
          ),
        /**True when the source records the accent as fact or an independent accent check agreed with the label; false for a guess or a disagreement.*/
        verified: z
          .boolean()
          .describe(
            "True when the source records the accent as fact or an independent accent check agreed with the label; false for a guess or a disagreement.",
          ),
      })
      .strict(),
    /**Plain tone words (warm, calm, bright, deep, clear, lively) the browser can filter by. Measured or declared by the source; may be empty.*/
    tone_tags: z
      .array(z.string().regex(new RegExp("^[a-z][a-z-]{1,23}$")))
      .max(6)
      .refine(
        (arr) => arr.every((item, i) => arr.indexOf(item) == i),
        "All items must be unique!",
      )
      .describe(
        "Plain tone words (warm, calm, bright, deep, clear, lively) the browser can filter by. Measured or declared by the source; may be empty.",
      ),
    /**Optional recording quality; sources that do not rate it leave it out.*/
    quality: z
      .enum(["good", "great", "best"])
      .describe(
        "Optional recording quality; sources that do not rate it leave it out.",
      )
      .optional(),
    /**The source manifest's flag for the Recommended row. Changing it is a manifest edit, never a code change.*/
    recommended: z
      .boolean()
      .describe(
        "The source manifest's flag for the Recommended row. Changing it is a manifest edit, never a code change.",
      )
      .default(false),
    source: z
      .object({
        /**The source adapter or package id, such as 'voice-zero'.*/
        id: z
          .string()
          .regex(new RegExp("^[a-z0-9][a-z0-9-]{0,40}$"))
          .describe("The source adapter or package id, such as 'voice-zero'."),
        /**The collection's public name, shown in the attribution view.*/
        corpus: z
          .string()
          .min(1)
          .max(120)
          .describe(
            "The collection's public name, shown in the attribution view.",
          ),
        /**The corpus's own speaker id, shown only in the attribution view.*/
        speaker_id: z
          .union([
            z
              .string()
              .max(80)
              .describe(
                "The corpus's own speaker id, shown only in the attribution view.",
              ),
            z
              .null()
              .describe(
                "The corpus's own speaker id, shown only in the attribution view.",
              ),
          ])
          .describe(
            "The corpus's own speaker id, shown only in the attribution view.",
          )
          .default(null),
      })
      .strict(),
    /**SPDX id such as 'CC0-1.0' or 'CC-BY-4.0'; never a non-commercial or no-derivatives licence.*/
    licence: z
      .string()
      .min(1)
      .max(40)
      .describe(
        "SPDX id such as 'CC0-1.0' or 'CC-BY-4.0'; never a non-commercial or no-derivatives licence.",
      ),
    /**The credit line the attribution view shows.*/
    attribution: z
      .string()
      .min(1)
      .max(400)
      .describe("The credit line the attribution view shows."),
    clip: z
      .object({
        /**Where the source keeps the audio, relative to the source (for a package, a path inside it).*/
        address: z
          .string()
          .min(1)
          .max(200)
          .describe(
            "Where the source keeps the audio, relative to the source (for a package, a path inside it).",
          )
          .optional(),
        /**The hub path the browser plays; filled in by the hub, never by a package.*/
        url: z
          .string()
          .regex(new RegExp("^/"))
          .max(400)
          .describe(
            "The hub path the browser plays; filled in by the hub, never by a package.",
          )
          .optional(),
        media_type: z.enum(["audio/wav", "audio/flac", "audio/mpeg"]),
        duration_seconds: z.number().gt(0).lte(600).optional(),
        bytes: z.number().int().gte(1).optional(),
      })
      .strict(),
    render: z
      .object({
        kind: z.enum(["clip", "engine_preset"]),
        /**For `engine_preset`: the engine's own voice id.*/
        voice_id: z
          .string()
          .min(1)
          .max(120)
          .describe("For `engine_preset`: the engine's own voice id.")
          .optional(),
      })
      .strict(),
  })
  .strict()
  .describe(
    "VOICES-10: one voice a person can browse, hear and pick, in one shape whatever its source (a catalog voice package, a community corpus, the engine's own presets). A source adapter turns its own labels into this shape; the Voices browser reads only this shape, so a new corpus never changes the browser. `name` is a short plain name built from gender, accent and tone ('Warm, calm - US woman'), unique within a list, never a file id, a reader name or any real person's name; the corpus and `source.speaker_id` are shown only in the attribution view. `accent.verified` is true when the source states the accent as recorded fact (a studio corpus's speaker table) or an independent accent check agreed with its label; it is false when the label is only a guess, or the check disagreed or was unsure. The browser then says 'accent unverified' and keeps the voice. `clip.address` is where the source keeps the audio (a path inside its package); `clip.url` is the hub path the browser plays, filled in by the hub when it lists the entry. `render` says how the voice speaks once picked: `clip` clones the packaged clip through the installed engine into an ordinary HouseholdVoice record (no second store, no second clone path); `engine_preset` names a voice the engine already has. `recommended` is the source manifest's flag for the rows that sort first and carry the Recommended tag.",
  );
export type VoiceLibraryEntry = z.infer<typeof VoiceLibraryEntry>;
