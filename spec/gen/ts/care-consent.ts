// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/care-consent.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**The yes of the person looked after or their guardian, recorded once per care scenario: posture help, answering when there was no answer, letting the robot to a door at night, or checking on a stove left on. A CareConsent carries who said yes, who else may act on it, and when it was given or withdrawn. It never carries what was seen or heard - the bytes stay with the media and the perception records.*/
export const CareConsent = z
  .object({
    /**Stable id, never reused, even after withdrawn_at is set.*/
    id: z
      .string()
      .regex(new RegExp("^consent-[a-z0-9]{6,}$"))
      .describe("Stable id, never reused, even after withdrawn_at is set."),
    /**Which kind of care this yes covers. `posture` is help moving or holding the body, `no_answer` is acting when the person did not answer, `door_night` is letting the robot take the person to a door at night, `stove_on` is checking on a stove left on.*/
    scenario: z
      .enum(["posture", "no_answer", "door_night", "stove_on"])
      .describe(
        "Which kind of care this yes covers. `posture` is help moving or holding the body, `no_answer` is acting when the person did not answer, `door_night` is letting the robot take the person to a door at night, `stove_on` is checking on a stove left on.",
      ),
    /**The person id of the person being looked after.*/
    person_id: z
      .string()
      .min(1)
      .describe("The person id of the person being looked after."),
    /**The person id of whoever said yes: the person looked after themselves, or their guardian.*/
    given_by: z
      .string()
      .min(1)
      .describe(
        "The person id of whoever said yes: the person looked after themselves, or their guardian.",
      ),
    /**Person ids allowed to act on this yes, at least one. The person looked after is normally among them.*/
    carers: z
      .array(z.string().min(1))
      .min(1)
      .describe(
        "Person ids allowed to act on this yes, at least one. The person looked after is normally among them.",
      ),
    /**When the yes was given.*/
    given_at: z
      .string()
      .datetime({ offset: true })
      .describe("When the yes was given."),
    /**When the yes was withdrawn, or null while it still stands.*/
    withdrawn_at: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe(
            "When the yes was withdrawn, or null while it still stands.",
          ),
        z
          .null()
          .describe(
            "When the yes was withdrawn, or null while it still stands.",
          ),
      ])
      .describe("When the yes was withdrawn, or null while it still stands.")
      .default(null),
    /**Hybrid logical clock: wall_ms:counter:node (7.3).*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock: wall_ms:counter:node (7.3)."),
  })
  .strict()
  .describe(
    "The yes of the person looked after or their guardian, recorded once per care scenario: posture help, answering when there was no answer, letting the robot to a door at night, or checking on a stove left on. A CareConsent carries who said yes, who else may act on it, and when it was given or withdrawn. It never carries what was seen or heard - the bytes stay with the media and the perception records.",
  );
export type CareConsent = z.infer<typeof CareConsent>;
