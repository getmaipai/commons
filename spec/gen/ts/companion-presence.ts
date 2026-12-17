// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/companion-presence.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**PERCEPT-10: how a companion is present in a room, as opposed to how it sounds. A persona's style dials say what comes out of its mouth; this block says where its attention already is before anyone speaks - which of the five attention modes in vocab/attention-modes.json it holds, how fast it moves through the house while holding it, how often it comments unprompted, and how readily it offers help. Optional on a persona: a manifest with no presence block reads as vocab/attention-modes.json's own default_presence (Company, normal pace, rare remarks, readily offered help), so an older package keeps behaving exactly as it did before this block existed.*/
export const CompanionPresence = z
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
    "PERCEPT-10: how a companion is present in a room, as opposed to how it sounds. A persona's style dials say what comes out of its mouth; this block says where its attention already is before anyone speaks - which of the five attention modes in vocab/attention-modes.json it holds, how fast it moves through the house while holding it, how often it comments unprompted, and how readily it offers help. Optional on a persona: a manifest with no presence block reads as vocab/attention-modes.json's own default_presence (Company, normal pace, rare remarks, readily offered help), so an older package keeps behaving exactly as it did before this block existed.",
  );
export type CompanionPresence = z.infer<typeof CompanionPresence>;
