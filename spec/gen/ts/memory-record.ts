// GENERATED FILE. Do not edit by hand.
// Source: spec/schemas/memory-record.schema.json
// Regenerate with: cd spec && bun run gen:ts

import { z } from "zod";

/**The shared shape for Memory, Entity, and Episode (platform plan 3.1 lists them as one row with one field set); record_kind is the discriminator. Embeddings themselves never sync (embedding_space only names the space). See 4.4 for the store's recall and maintenance rules this shape supports.*/
export const MemoryRecord = z
  .object({
    /**{prefix}{seq}-{device6}. Prefix follows record_kind: mem for memory, ent for entity, ep for episode.*/
    id: z
      .string()
      .regex(new RegExp("^(mem|ent|ep)[0-9]+-[a-z0-9]{6}$"))
      .describe(
        "{prefix}{seq}-{device6}. Prefix follows record_kind: mem for memory, ent for entity, ep for episode.",
      ),
    record_kind: z.enum(["memory", "entity", "episode"]),
    text: z.string().min(1),
    /**What the record is about. commitment: something the person said they would do, or was asked to do, kept open until it is done or dropped (due_at holds the day when one was named; status archived once closed). instruction: a standing rule the person gave the assistant about how to behave for them (answer in short sentences, check the weather when I say it is cold, do not say X). Durable, person scope.*/
    category: z
      .enum([
        "person",
        "place",
        "thing",
        "preference",
        "identity",
        "event",
        "project",
        "goal",
        "relationship",
        "fact",
        "state",
        "instruction",
        "commitment",
      ])
      .describe(
        "What the record is about. commitment: something the person said they would do, or was asked to do, kept open until it is done or dropped (due_at holds the day when one was named; status archived once closed). instruction: a standing rule the person gave the assistant about how to behave for them (answer in short sentences, check the weather when I say it is cold, do not say X). Durable, person scope.",
      ),
    tier: z.enum(["durable", "episodic", "observation"]),
    status: z.enum(["active", "superseded", "archived"]),
    /**self: the companion's own memory of itself, not shared with anyone. companion (SPEC-01, dev.md 'Coherence review' question 1, 'one memory record, seven bumps'): the same idea keyed to one specific companion by companion_id, for a household running more than one companion package (COMP-03 onward) where 'itself' is no longer one thing.*/
    scope: z
      .enum(["household", "person", "self", "companion"])
      .describe(
        "self: the companion's own memory of itself, not shared with anyone. companion (SPEC-01, dev.md 'Coherence review' question 1, 'one memory record, seven bumps'): the same idea keyed to one specific companion by companion_id, for a household running more than one companion package (COMP-03 onward) where 'itself' is no longer one thing.",
      ),
    /**The robot this record belongs to. Null means every surface may read it. Not the device that wrote the record: that is the {device6} part of the id.*/
    device_id: z
      .union([
        z
          .string()
          .regex(new RegExp("^device-[a-z0-9]{6,}$"))
          .describe(
            "The robot this record belongs to. Null means every surface may read it. Not the device that wrote the record: that is the {device6} part of the id.",
          ),
        z
          .null()
          .describe(
            "The robot this record belongs to. Null means every surface may read it. Not the device that wrote the record: that is the {device6} part of the id.",
          ),
      ])
      .describe(
        "The robot this record belongs to. Null means every surface may read it. Not the device that wrote the record: that is the {device6} part of the id.",
      )
      .optional(),
    /**Required when scope is person; null for household, self or companion scope.*/
    person: z
      .union([
        z
          .string()
          .regex(new RegExp("^person-[a-z0-9]{6,}$"))
          .describe(
            "Required when scope is person; null for household, self or companion scope.",
          ),
        z
          .null()
          .describe(
            "Required when scope is person; null for household, self or companion scope.",
          ),
      ])
      .describe(
        "Required when scope is person; null for household, self or companion scope.",
      )
      .optional(),
    /**The household member whose action wrote this record (their own typed or spoken words, or the turn the memory judge read). Null for pure maintenance and for records written before authors were kept. Not who the record is about: that is person.*/
    created_by: z
      .union([
        z
          .string()
          .regex(new RegExp("^person-[a-z0-9]{6,}$"))
          .describe(
            "The household member whose action wrote this record (their own typed or spoken words, or the turn the memory judge read). Null for pure maintenance and for records written before authors were kept. Not who the record is about: that is person.",
          ),
        z
          .null()
          .describe(
            "The household member whose action wrote this record (their own typed or spoken words, or the turn the memory judge read). Null for pure maintenance and for records written before authors were kept. Not who the record is about: that is person.",
          ),
      ])
      .describe(
        "The household member whose action wrote this record (their own typed or spoken words, or the turn the memory judge read). Null for pure maintenance and for records written before authors were kept. Not who the record is about: that is person.",
      )
      .optional(),
    /**MEM-01: the person's own words, quoted verbatim, that this learned fact rests on. Null for records that were typed or said directly by a person, and for records written before evidence was kept. Never a paraphrase: the writer drops a learned fact whose quote is not found in the turn.*/
    evidence: z
      .union([
        z
          .string()
          .max(300)
          .describe(
            "MEM-01: the person's own words, quoted verbatim, that this learned fact rests on. Null for records that were typed or said directly by a person, and for records written before evidence was kept. Never a paraphrase: the writer drops a learned fact whose quote is not found in the turn.",
          ),
        z
          .null()
          .describe(
            "MEM-01: the person's own words, quoted verbatim, that this learned fact rests on. Null for records that were typed or said directly by a person, and for records written before evidence was kept. Never a paraphrase: the writer drops a learned fact whose quote is not found in the turn.",
          ),
      ])
      .describe(
        "MEM-01: the person's own words, quoted verbatim, that this learned fact rests on. Null for records that were typed or said directly by a person, and for records written before evidence was kept. Never a paraphrase: the writer drops a learned fact whose quote is not found in the turn.",
      )
      .optional(),
    /**Required when scope is companion; null otherwise. Matches conversation.schema.json's own companion_id field's convention (a free string, package-declared - COMP-03 hasn't shipped an id format yet).*/
    companion_id: z
      .union([
        z
          .string()
          .describe(
            "Required when scope is companion; null otherwise. Matches conversation.schema.json's own companion_id field's convention (a free string, package-declared - COMP-03 hasn't shipped an id format yet).",
          ),
        z
          .null()
          .describe(
            "Required when scope is companion; null otherwise. Matches conversation.schema.json's own companion_id field's convention (a free string, package-declared - COMP-03 hasn't shipped an id format yet).",
          ),
      ])
      .describe(
        "Required when scope is companion; null otherwise. Matches conversation.schema.json's own companion_id field's convention (a free string, package-declared - COMP-03 hasn't shipped an id format yet).",
      )
      .default(null),
    /**The entity this record is about, when the judge or a person could name one (step 3a): a memory about a coworker names the coworker's entity, so recall and the guards find every record about them by id, not only by the name in the text. Null when the record is about nothing in the registry (a world fact, a preference of the speaker's own) or was written before this existed.*/
    subject_id: z
      .union([
        z
          .string()
          .regex(new RegExp("^ent-[a-z0-9]{6,}$"))
          .describe(
            "The entity this record is about, when the judge or a person could name one (step 3a): a memory about a coworker names the coworker's entity, so recall and the guards find every record about them by id, not only by the name in the text. Null when the record is about nothing in the registry (a world fact, a preference of the speaker's own) or was written before this existed.",
          ),
        z
          .null()
          .describe(
            "The entity this record is about, when the judge or a person could name one (step 3a): a memory about a coworker names the coworker's entity, so recall and the guards find every record about them by id, not only by the name in the text. Null when the record is about nothing in the registry (a world fact, a preference of the speaker's own) or was written before this existed.",
          ),
      ])
      .describe(
        "The entity this record is about, when the judge or a person could name one (step 3a): a memory about a coworker names the coworker's entity, so recall and the guards find every record about them by id, not only by the name in the text. Null when the record is about nothing in the registry (a world fact, a preference of the speaker's own) or was written before this existed.",
      )
      .default(null),
    /**Free-text provenance (e.g. a conversation turn id, a package id, an import job id).*/
    source: z
      .string()
      .min(1)
      .describe(
        "Free-text provenance (e.g. a conversation turn id, a package id, an import job id).",
      ),
    importance: z.number().gte(0).lte(1),
    pinned: z.boolean(),
    /**Withheld on shared surfaces and, on the robot, unless the person is confirmed present and alone (4.4).*/
    sensitive: z
      .boolean()
      .describe(
        "Withheld on shared surfaces and, on the robot, unless the person is confirmed present and alone (4.4).",
      ),
    /**AGE-01 (dev.md section 13 part 3 and part 9, the outside review reconciled; the coherence review, question 1: 'child_disclosure wins' over an earlier `audience` field name). Whether a CHILD may hear this record from the hub, separate from `sensitive` (which withholds from non-admins and shared surfaces regardless of age) and from `scope` (whose record it is). Null on person and self scope, where it is meaningless (the org's per-person identity rule already keeps a person-scoped record out of anyone else's context); meaningful on household and companion scope. A household-scope record's write-time default (AGE-01's own engine work, no writer yet) is deterministic, never the judge model's judgment: adult_only when the subject is a memorialized person or the text falls in one of vocab/life-events.json's own adult_to_tell classes, child_ok otherwise. An adult may flip it either way on the Memory page (a confirmed household-scope record's flip is an edit with provenance, like any other); the judge itself never sets or raises a record's disclosure - only the deterministic write-time default and an adult's own edit ever touch this field.*/
    child_disclosure: z
      .union([
        z.literal("child_ok"),
        z.literal("teen_ok"),
        z.literal("adult_only"),
        z.literal(null),
      ])
      .describe(
        "AGE-01 (dev.md section 13 part 3 and part 9, the outside review reconciled; the coherence review, question 1: 'child_disclosure wins' over an earlier `audience` field name). Whether a CHILD may hear this record from the hub, separate from `sensitive` (which withholds from non-admins and shared surfaces regardless of age) and from `scope` (whose record it is). Null on person and self scope, where it is meaningless (the org's per-person identity rule already keeps a person-scoped record out of anyone else's context); meaningful on household and companion scope. A household-scope record's write-time default (AGE-01's own engine work, no writer yet) is deterministic, never the judge model's judgment: adult_only when the subject is a memorialized person or the text falls in one of vocab/life-events.json's own adult_to_tell classes, child_ok otherwise. An adult may flip it either way on the Memory page (a confirmed household-scope record's flip is an edit with provenance, like any other); the judge itself never sets or raises a record's disclosure - only the deterministic write-time default and an adult's own edit ever touch this field.",
      )
      .default(null),
    /**NAT-07b: why the record left the active set, written by the archive paths. `end_date`: its own end date passed. `decay`: the hub's age-out. `person`: the person archived it. `edit`: an edit retired it. `forgotten`: the forget tombstone. `profile_card_replaced`: the weekly profile paragraph row was retired when the deterministic profile card replaced it (2026-10-31). Null or absent on records written before it existed and on any other archive path (state expiry, person deletion); a record with a null reason is never offered as an opening thread, so only `end_date` ever qualifies.*/
    archived_reason: z
      .union([
        z.literal("end_date"),
        z.literal("decay"),
        z.literal("person"),
        z.literal("edit"),
        z.literal("forgotten"),
        z.literal("profile_card_replaced"),
        z.literal(null),
      ])
      .describe(
        "NAT-07b: why the record left the active set, written by the archive paths. `end_date`: its own end date passed. `decay`: the hub's age-out. `person`: the person archived it. `edit`: an edit retired it. `forgotten`: the forget tombstone. `profile_card_replaced`: the weekly profile paragraph row was retired when the deterministic profile card replaced it (2026-10-31). Null or absent on records written before it existed and on any other archive path (state expiry, person deletion); a record with a null reason is never offered as an opening thread, so only `end_date` ever qualifies.",
      )
      .default(null),
    /**NAT-07c: the memory judge's one withholding tag at extraction. True means this record must never be offered as an opening thread ("how did the interview go?"), even though it is not `sensitive`; the subject is one a person would rather raise themselves. It can only add withholding on top of the hub's deterministic floor, never lift it. Null or absent on records written before it existed, which read as not withheld by the judge. Distinct from `sensitive`, which withholds from shared surfaces and is the person's own.*/
    offer_withheld: z
      .union([
        z
          .boolean()
          .describe(
            "NAT-07c: the memory judge's one withholding tag at extraction. True means this record must never be offered as an opening thread (\"how did the interview go?\"), even though it is not `sensitive`; the subject is one a person would rather raise themselves. It can only add withholding on top of the hub's deterministic floor, never lift it. Null or absent on records written before it existed, which read as not withheld by the judge. Distinct from `sensitive`, which withholds from shared surfaces and is the person's own.",
          ),
        z
          .null()
          .describe(
            "NAT-07c: the memory judge's one withholding tag at extraction. True means this record must never be offered as an opening thread (\"how did the interview go?\"), even though it is not `sensitive`; the subject is one a person would rather raise themselves. It can only add withholding on top of the hub's deterministic floor, never lift it. Null or absent on records written before it existed, which read as not withheld by the judge. Distinct from `sensitive`, which withholds from shared surfaces and is the person's own.",
          ),
      ])
      .describe(
        "NAT-07c: the memory judge's one withholding tag at extraction. True means this record must never be offered as an opening thread (\"how did the interview go?\"), even though it is not `sensitive`; the subject is one a person would rather raise themselves. It can only add withholding on top of the hub's deterministic floor, never lift it. Null or absent on records written before it existed, which read as not withheld by the judge. Distinct from `sensitive`, which withholds from shared surfaces and is the person's own.",
      )
      .default(null),
    /**Discretion design (docs/design/reachy-experience/discretion-design.md): true means a discretion item, held and never said aloud to anyone, the owner alone included; it appears only in the owner's signed-in log. Null or absent reads as not marked yet, which the gate treats as held when source_kind is witnessed, overheard, inferred or screen. A derived record (summary, task, reminder, inference) inherits the flag and the owner.*/
    discretion: z
      .union([
        z
          .boolean()
          .describe(
            "Discretion design (docs/design/reachy-experience/discretion-design.md): true means a discretion item, held and never said aloud to anyone, the owner alone included; it appears only in the owner's signed-in log. Null or absent reads as not marked yet, which the gate treats as held when source_kind is witnessed, overheard, inferred or screen. A derived record (summary, task, reminder, inference) inherits the flag and the owner.",
          ),
        z
          .null()
          .describe(
            "Discretion design (docs/design/reachy-experience/discretion-design.md): true means a discretion item, held and never said aloud to anyone, the owner alone included; it appears only in the owner's signed-in log. Null or absent reads as not marked yet, which the gate treats as held when source_kind is witnessed, overheard, inferred or screen. A derived record (summary, task, reminder, inference) inherits the flag and the owner.",
          ),
      ])
      .describe(
        "Discretion design (docs/design/reachy-experience/discretion-design.md): true means a discretion item, held and never said aloud to anyone, the owner alone included; it appears only in the owner's signed-in log. Null or absent reads as not marked yet, which the gate treats as held when source_kind is witnessed, overheard, inferred or screen. A derived record (summary, task, reminder, inference) inherits the flag and the owner.",
      )
      .optional(),
    /**Topic ids from discretion/topics.json, or free text from the judge for a matter the list does not name.*/
    discretion_topics: z
      .union([
        z
          .array(z.string().min(1))
          .describe(
            "Topic ids from discretion/topics.json, or free text from the judge for a matter the list does not name.",
          ),
        z
          .null()
          .describe(
            "Topic ids from discretion/topics.json, or free text from the judge for a matter the list does not name.",
          ),
      ])
      .describe(
        "Topic ids from discretion/topics.json, or free text from the judge for a matter the list does not name.",
      )
      .optional(),
    /**How the hub knows the item. Anything not told is judged, and held while unjudged.*/
    source_kind: z
      .union([
        z.literal("told"),
        z.literal("witnessed"),
        z.literal("overheard"),
        z.literal("inferred"),
        z.literal("screen"),
        z.literal(null),
      ])
      .describe(
        "How the hub knows the item. Anything not told is judged, and held while unjudged.",
      )
      .optional(),
    /**The one person who can read a discretion item, signed in: the teller, or the person witnessed. Nobody else reads it, an admin or a parent included.*/
    discretion_owner: z
      .union([
        z
          .string()
          .regex(new RegExp("^person-[a-z0-9]{6,}$"))
          .describe(
            "The one person who can read a discretion item, signed in: the teller, or the person witnessed. Nobody else reads it, an admin or a parent included.",
          ),
        z
          .null()
          .describe(
            "The one person who can read a discretion item, signed in: the teller, or the person witnessed. Nobody else reads it, an admin or a parent included.",
          ),
      ])
      .describe(
        "The one person who can read a discretion item, signed in: the teller, or the person witnessed. Nobody else reads it, an admin or a parent included.",
      )
      .optional(),
    /**For an ordinary item, the widest circle that may hear it. household: every listener must be a confirmed household member. Distinct from child_disclosure, and the gate applies the strictest of the old and new fields.*/
    audience: z
      .union([z.literal("household"), z.literal("anyone"), z.literal(null)])
      .describe(
        "For an ordinary item, the widest circle that may hear it. household: every listener must be a confirmed household member. Distinct from child_disclosure, and the gate applies the strictest of the old and new fields.",
      )
      .optional(),
    /**Person or entity ids the item is about, other than its owner.*/
    subjects: z
      .union([
        z
          .array(z.string().min(1))
          .describe(
            "Person or entity ids the item is about, other than its owner.",
          ),
        z
          .null()
          .describe(
            "Person or entity ids the item is about, other than its owner.",
          ),
      ])
      .describe("Person or entity ids the item is about, other than its owner.")
      .optional(),
    /**When a surprise becomes an ordinary item. Null for everything else.*/
    release_at: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe(
            "When a surprise becomes an ordinary item. Null for everything else.",
          ),
        z
          .null()
          .describe(
            "When a surprise becomes an ordinary item. Null for everything else.",
          ),
      ])
      .describe(
        "When a surprise becomes an ordinary item. Null for everything else.",
      )
      .optional(),
    /**30 days after last seen, for a witnessed, overheard or inferred discretion item; seeing it again moves it. Null for told items and for an owner's Keep.*/
    fades_at: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe(
            "30 days after last seen, for a witnessed, overheard or inferred discretion item; seeing it again moves it. Null for told items and for an owner's Keep.",
          ),
        z
          .null()
          .describe(
            "30 days after last seen, for a witnessed, overheard or inferred discretion item; seeing it again moves it. Null for told items and for an owner's Keep.",
          ),
      ])
      .describe(
        "30 days after last seen, for a witnessed, overheard or inferred discretion item; seeing it again moves it. Null for told items and for an owner's Keep.",
      )
      .optional(),
    /**Who set the label. A person's mark outranks the judge, and the judge can only add discretion, never remove a list hit or a person's mark.*/
    label_source: z
      .union([
        z.literal("list"),
        z.literal("judge"),
        z.literal("person"),
        z.literal(null),
      ])
      .describe(
        "Who set the label. A person's mark outranks the judge, and the judge can only add discretion, never remove a list hit or a person's mark.",
      )
      .optional(),
    /**Who last set child_disclosure, when it was an adult's explicit act rather than the write-time default. Null for a record still at its deterministic default.*/
    child_disclosure_set_by: z
      .union([
        z
          .string()
          .regex(new RegExp("^person-[a-z0-9]{6,}$"))
          .describe(
            "Who last set child_disclosure, when it was an adult's explicit act rather than the write-time default. Null for a record still at its deterministic default.",
          ),
        z
          .null()
          .describe(
            "Who last set child_disclosure, when it was an adult's explicit act rather than the write-time default. Null for a record still at its deterministic default.",
          ),
      ])
      .describe(
        "Who last set child_disclosure, when it was an adult's explicit act rather than the write-time default. Null for a record still at its deterministic default.",
      )
      .default(null),
    /**When child_disclosure_set_by acted. Null alongside it.*/
    child_disclosure_set_at: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe("When child_disclosure_set_by acted. Null alongside it."),
        z
          .null()
          .describe("When child_disclosure_set_by acted. Null alongside it."),
      ])
      .describe("When child_disclosure_set_by acted. Null alongside it.")
      .default(null),
    /**CRED-01 (dev.md section 14 part 1, named against the signal's act_confidence per the outside review - never a bare `confidence` beside it). Required (non-null) on record_kind: memory only; always null on entity and episode (an entity or an episode never acquires fact credence by accident), enforced in validate.ts, the same place/person cross-field convention as elsewhere in this schema. How much support a stored proposition has, never how believable the person is: there is no person-level reliability score anywhere in this shape. Computed, never incremented, by CRED-01's own computeFactConfidence() from confidence_evidence below; records written before this field existed migrate to 1.0 with one synthetic legacy_assertion evidence entry, because the product already said them plainly and a migration that invents doubt about every old memory would be wrong. No writer until CRED-01.*/
    fact_confidence: z
      .union([
        z
          .number()
          .gte(0)
          .lte(1)
          .describe(
            "CRED-01 (dev.md section 14 part 1, named against the signal's act_confidence per the outside review - never a bare `confidence` beside it). Required (non-null) on record_kind: memory only; always null on entity and episode (an entity or an episode never acquires fact credence by accident), enforced in validate.ts, the same place/person cross-field convention as elsewhere in this schema. How much support a stored proposition has, never how believable the person is: there is no person-level reliability score anywhere in this shape. Computed, never incremented, by CRED-01's own computeFactConfidence() from confidence_evidence below; records written before this field existed migrate to 1.0 with one synthetic legacy_assertion evidence entry, because the product already said them plainly and a migration that invents doubt about every old memory would be wrong. No writer until CRED-01.",
          ),
        z
          .null()
          .describe(
            "CRED-01 (dev.md section 14 part 1, named against the signal's act_confidence per the outside review - never a bare `confidence` beside it). Required (non-null) on record_kind: memory only; always null on entity and episode (an entity or an episode never acquires fact credence by accident), enforced in validate.ts, the same place/person cross-field convention as elsewhere in this schema. How much support a stored proposition has, never how believable the person is: there is no person-level reliability score anywhere in this shape. Computed, never incremented, by CRED-01's own computeFactConfidence() from confidence_evidence below; records written before this field existed migrate to 1.0 with one synthetic legacy_assertion evidence entry, because the product already said them plainly and a migration that invents doubt about every old memory would be wrong. No writer until CRED-01.",
          ),
      ])
      .describe(
        "CRED-01 (dev.md section 14 part 1, named against the signal's act_confidence per the outside review - never a bare `confidence` beside it). Required (non-null) on record_kind: memory only; always null on entity and episode (an entity or an episode never acquires fact credence by accident), enforced in validate.ts, the same place/person cross-field convention as elsewhere in this schema. How much support a stored proposition has, never how believable the person is: there is no person-level reliability score anywhere in this shape. Computed, never incremented, by CRED-01's own computeFactConfidence() from confidence_evidence below; records written before this field existed migrate to 1.0 with one synthetic legacy_assertion evidence entry, because the product already said them plainly and a migration that invents doubt about every old memory would be wrong. No writer until CRED-01.",
      )
      .default(null),
    /**CRED-01: the reason fact_confidence is what it is. Merged on sync as a set union by (source_id, kind) followed by recomputation, so a corroboration seen on the robot is never lost when the hub and the robot reconcile. Empty (not null) on record_kind: entity or episode, matching fact_confidence's own null there. No writer until CRED-01.*/
    confidence_evidence: z
      .array(
        z
          .object({
            /**A turn, an integration result, or an explicit confirmation - whatever grounds this entry.*/
            source_id: z
              .string()
              .min(1)
              .describe(
                "A turn, an integration result, or an explicit confirmation - whatever grounds this entry.",
              ),
            source_person_id: z
              .union([
                z.string().regex(new RegExp("^person-[a-z0-9]{6,}$")),
                z.null(),
              ])
              .default(null),
            kind: z.enum([
              "initial_assertion",
              "detail",
              "reassertion",
              "corroboration",
              "contradiction",
              "clarification",
              "legacy_assertion",
              "observation",
              "inference",
              "lookup",
              "prediction_passed",
              "prediction_failed",
            ]),
            observed_at: z.string().datetime({ offset: true }),
            /**The sense or channel the entry came through.*/
            modality: z
              .union([
                z.literal("speech_words"),
                z.literal("speech_language"),
                z.literal("vision_object"),
                z.literal("vision_activity"),
                z.literal("vision_text"),
                z.literal("sound_event"),
                z.literal("web_text"),
                z.literal("dashboard"),
                z.literal(null),
              ])
              .describe("The sense or channel the entry came through.")
              .default(null),
            /**Which sighting. Makes a split or rollback possible.*/
            encounter_id: z
              .union([
                z
                  .string()
                  .describe(
                    "Which sighting. Makes a split or rollback possible.",
                  ),
                z
                  .null()
                  .describe(
                    "Which sighting. Makes a split or rollback possible.",
                  ),
              ])
              .describe("Which sighting. Makes a split or rollback possible.")
              .default(null),
            /**Which robot or device.*/
            device_id: z
              .union([
                z.string().describe("Which robot or device."),
                z.null().describe("Which robot or device."),
              ])
              .describe("Which robot or device.")
              .default(null),
            /**How sure the system was of the person at that moment.*/
            identity_level: z
              .union([
                z.literal("two_signal"),
                z.literal("single"),
                z.literal("tentative"),
                z.literal(null),
              ])
              .describe("How sure the system was of the person at that moment.")
              .default(null),
            /**Log-odds points this entry carries, before caps and decay.*/
            weight: z
              .union([
                z
                  .number()
                  .describe(
                    "Log-odds points this entry carries, before caps and decay.",
                  ),
                z
                  .null()
                  .describe(
                    "Log-odds points this entry carries, before caps and decay.",
                  ),
              ])
              .describe(
                "Log-odds points this entry carries, before caps and decay.",
              )
              .default(null),
            /**For a lookup the page address; for speech the turn id.*/
            source_ref: z
              .union([
                z
                  .string()
                  .describe(
                    "For a lookup the page address; for speech the turn id.",
                  ),
                z
                  .null()
                  .describe(
                    "For a lookup the page address; for speech the turn id.",
                  ),
              ])
              .describe(
                "For a lookup the page address; for speech the turn id.",
              )
              .default(null),
            /**Seconds of live evidence in this entry (own speech in a language, an activity held). The promotion rules ask for 20 s or 10 minutes.*/
            duration_s: z
              .union([
                z
                  .number()
                  .gte(0)
                  .describe(
                    "Seconds of live evidence in this entry (own speech in a language, an activity held). The promotion rules ask for 20 s or 10 minutes.",
                  ),
                z
                  .null()
                  .describe(
                    "Seconds of live evidence in this entry (own speech in a language, an activity held). The promotion rules ask for 20 s or 10 minutes.",
                  ),
              ])
              .describe(
                "Seconds of live evidence in this entry (own speech in a language, an activity held). The promotion rules ask for 20 s or 10 minutes.",
              )
              .default(null),
            /**The recognizer's own score for this reading, 0 to 1.*/
            score: z
              .union([
                z
                  .number()
                  .gte(0)
                  .lte(1)
                  .describe(
                    "The recognizer's own score for this reading, 0 to 1.",
                  ),
                z
                  .null()
                  .describe(
                    "The recognizer's own score for this reading, 0 to 1.",
                  ),
              ])
              .describe("The recognizer's own score for this reading, 0 to 1.")
              .default(null),
            /**Who vouched, set from the verified speaker and never from text. self: the person about themself (+4.0). adult: a confirmed household adult about someone else (+3.5). Told evidence is not capped by group.*/
            told: z
              .union([z.literal("self"), z.literal("adult"), z.literal(null)])
              .describe(
                "Who vouched, set from the verified speaker and never from text. self: the person about themself (+4.0). adult: a confirmed household adult about someone else (+3.5). Told evidence is not capped by group.",
              )
              .default(null),
            /**A joke or sarcasm judged doubtful: a told entry then counts +1.0, not +4.0.*/
            doubtful: z
              .union([
                z
                  .boolean()
                  .describe(
                    "A joke or sarcasm judged doubtful: a told entry then counts +1.0, not +4.0.",
                  ),
                z
                  .null()
                  .describe(
                    "A joke or sarcasm judged doubtful: a told entry then counts +1.0, not +4.0.",
                  ),
              ])
              .describe(
                "A joke or sarcasm judged doubtful: a told entry then counts +1.0, not +4.0.",
              )
              .default(null),
          })
          .strict(),
      )
      .describe(
        "CRED-01: the reason fact_confidence is what it is. Merged on sync as a set union by (source_id, kind) followed by recomputation, so a corroboration seen on the robot is never lost when the hub and the robot reconcile. Empty (not null) on record_kind: entity or episode, matching fact_confidence's own null there. No writer until CRED-01.",
      )
      .default([]),
    /**CRED-01: the ids of unresolved contradicting records. Distinct from superseded_by below: a conflict is unresolved (both records stay provisional and conflicted until a clarification lands), a supersession is settled. No writer until CRED-01.*/
    conflicts_with: z
      .array(z.string().regex(new RegExp("^(mem|ent|ep)[0-9]+-[a-z0-9]{6}$")))
      .describe(
        "CRED-01: the ids of unresolved contradicting records. Distinct from superseded_by below: a conflict is unresolved (both records stay provisional and conflicted until a clarification lands), a supersession is settled. No writer until CRED-01.",
      )
      .default([]),
    /**Continual-learning design section 4: picks the promotion rule. Null on records written before it.*/
    fact_type: z
      .union([
        z.literal("name"),
        z.literal("language"),
        z.literal("relationship"),
        z.literal("residency"),
        z.literal("device_brand"),
        z.literal("activity_event"),
        z.literal("hobby"),
        z.literal("taste"),
        z.literal("routine"),
        z.literal(null),
      ])
      .describe(
        "Continual-learning design section 4: picks the promotion rule. Null on records written before it.",
      )
      .default(null),
    /**The belief's standing, apart from status. seen_once: one evidence group. candidate: two groups or one plus a passed prediction, confidence 0.5 or more. confirmed: confidence 0.9 or more and the type's own rule. Set only by rules in code, never by a model.*/
    belief_status: z
      .union([
        z.literal("seen_once"),
        z.literal("candidate"),
        z.literal("confirmed"),
        z.literal("contradicted"),
        z.literal("expired"),
        z.literal(null),
      ])
      .describe(
        "The belief's standing, apart from status. seen_once: one evidence group. candidate: two groups or one plus a passed prediction, confidence 0.5 or more. confirmed: confidence 0.9 or more and the type's own rule. Set only by rules in code, never by a model.",
      )
      .default(null),
    /**The strongest kind of evidence the fact has had. Never upgraded by repetition.*/
    origin: z
      .union([
        z.literal("told_self"),
        z.literal("told_adult"),
        z.literal("observed"),
        z.literal("inferred"),
        z.literal("looked_up"),
        z.literal(null),
      ])
      .describe(
        "The strongest kind of evidence the fact has had. Never upgraded by repetition.",
      )
      .default(null),
    /**one: a second value contradicts (a name). many: a second value is a new fact (languages, hobbies).*/
    cardinality: z
      .union([z.literal("one"), z.literal("many"), z.literal(null)])
      .describe(
        "one: a second value contradicts (a name). many: a second value is a new fact (languages, hobbies).",
      )
      .default(null),
    /**Ids of the facts an inference rests on. When one is contradicted, expired or forgotten, this fact is recomputed without it.*/
    derived_from: z
      .union([
        z
          .array(z.string().min(1))
          .describe(
            "Ids of the facts an inference rests on. When one is contradicted, expired or forgotten, this fact is recomputed without it.",
          ),
        z
          .null()
          .describe(
            "Ids of the facts an inference rests on. When one is contradicted, expired or forgotten, this fact is recomputed without it.",
          ),
      ])
      .describe(
        "Ids of the facts an inference rests on. When one is contradicted, expired or forgotten, this fact is recomputed without it.",
      )
      .default(null),
    /**Set 180 days ahead when a person says the fact is wrong; observation cannot relearn it before then.*/
    blocked_until: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe(
            "Set 180 days ahead when a person says the fact is wrong; observation cannot relearn it before then.",
          ),
        z
          .null()
          .describe(
            "Set 180 days ahead when a person says the fact is wrong; observation cannot relearn it before then.",
          ),
      ])
      .describe(
        "Set 180 days ahead when a person says the fact is wrong; observation cannot relearn it before then.",
      )
      .default(null),
    uses: z.number().int().gte(0),
    /**REVIEW-01 (dev.md 'Coherence review' question 1, 'one memory record, seven bumps'; coordinator ruling, 2026-09-14): how many times this record, once recalled, led to a correction by the person - written only by REVIEW-01, no writer until it lands. Ranking derives any penalty from this deterministically in one engine function; the number itself is never a rank or a score, so it stays auditable rather than an opaque incrementing weight.*/
    retrieval_feedback: z
      .object({
        corrections: z.number().int().gte(0).default(0),
        last_corrected_at: z
          .union([z.string().datetime({ offset: true }), z.null()])
          .default(null),
      })
      .strict()
      .describe(
        "REVIEW-01 (dev.md 'Coherence review' question 1, 'one memory record, seven bumps'; coordinator ruling, 2026-09-14): how many times this record, once recalled, led to a correction by the person - written only by REVIEW-01, no writer until it lands. Ranking derives any penalty from this deterministically in one engine function; the number itself is never a rank or a score, so it stays auditable rather than an opaque incrementing weight.",
      )
      .default({ corrections: 0, last_corrected_at: null }),
    created_at: z.string().datetime({ offset: true }),
    last_used_at: z.string().datetime({ offset: true }),
    valid_from: z
      .union([z.string().datetime({ offset: true }), z.null()])
      .default(null),
    /**A commitment's own due day, when the person named one. Null for any other category or an undated commitment.*/
    due_at: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe(
            "A commitment's own due day, when the person named one. Null for any other category or an undated commitment.",
          ),
        z
          .null()
          .describe(
            "A commitment's own due day, when the person named one. Null for any other category or an undated commitment.",
          ),
      ])
      .describe(
        "A commitment's own due day, when the person named one. Null for any other category or an undated commitment.",
      )
      .default(null),
    /**When the fact stopped being true, distinct from expired_at (when we retired it).*/
    valid_to: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe(
            "When the fact stopped being true, distinct from expired_at (when we retired it).",
          ),
        z
          .null()
          .describe(
            "When the fact stopped being true, distinct from expired_at (when we retired it).",
          ),
      ])
      .describe(
        "When the fact stopped being true, distinct from expired_at (when we retired it).",
      )
      .default(null),
    expired_at: z
      .union([z.string().datetime({ offset: true }), z.null()])
      .default(null),
    superseded_by: z
      .union([
        z.string().regex(new RegExp("^(mem|ent|ep)[0-9]+-[a-z0-9]{6}$")),
        z.null(),
      ])
      .default(null),
    /**Names the embedding space this record was indexed under, e.g. hub-bge-m3 or bot-minilm. The embedding vector itself is never part of this record and never syncs (4.11).*/
    embedding_space: z
      .union([
        z
          .string()
          .describe(
            "Names the embedding space this record was indexed under, e.g. hub-bge-m3 or bot-minilm. The embedding vector itself is never part of this record and never syncs (4.11).",
          ),
        z
          .null()
          .describe(
            "Names the embedding space this record was indexed under, e.g. hub-bge-m3 or bot-minilm. The embedding vector itself is never part of this record and never syncs (4.11).",
          ),
      ])
      .describe(
        "Names the embedding space this record was indexed under, e.g. hub-bge-m3 or bot-minilm. The embedding vector itself is never part of this record and never syncs (4.11).",
      )
      .default(null),
    /**The project (chat folder) this memory or episode was written in; null for none (PROJECTS-P1). Provenance only until the project's memory_mode is project_only, when recall inside and outside the project follows it.*/
    folder_id: z
      .union([
        z
          .string()
          .regex(new RegExp("^folder-[a-z0-9]{6,}$"))
          .describe(
            "The project (chat folder) this memory or episode was written in; null for none (PROJECTS-P1). Provenance only until the project's memory_mode is project_only, when recall inside and outside the project follows it.",
          ),
        z
          .null()
          .describe(
            "The project (chat folder) this memory or episode was written in; null for none (PROJECTS-P1). Provenance only until the project's memory_mode is project_only, when recall inside and outside the project follows it.",
          ),
      ])
      .describe(
        "The project (chat folder) this memory or episode was written in; null for none (PROJECTS-P1). Provenance only until the project's memory_mode is project_only, when recall inside and outside the project follows it.",
      )
      .default(null),
    /**Hybrid logical clock: wall_ms:counter:node (7.3).*/
    hlc: z
      .string()
      .regex(new RegExp("^[0-9]+:[0-9]+:[a-z0-9]{6,}$"))
      .describe("Hybrid logical clock: wall_ms:counter:node (7.3)."),
    /**Set when a person asks to forget this record (session-a-intelligence.md step 10): the row is kept as a tombstone, not hard-deleted, so a later sync cannot resurrect it. text is wiped and embedding_space cleared when this is set; status becomes archived. Distinct from a person's own deleted_at (person.schema.json): this is about ONE memory, not the whole person.*/
    deleted_at: z
      .union([
        z
          .string()
          .datetime({ offset: true })
          .describe(
            "Set when a person asks to forget this record (session-a-intelligence.md step 10): the row is kept as a tombstone, not hard-deleted, so a later sync cannot resurrect it. text is wiped and embedding_space cleared when this is set; status becomes archived. Distinct from a person's own deleted_at (person.schema.json): this is about ONE memory, not the whole person.",
          ),
        z
          .null()
          .describe(
            "Set when a person asks to forget this record (session-a-intelligence.md step 10): the row is kept as a tombstone, not hard-deleted, so a later sync cannot resurrect it. text is wiped and embedding_space cleared when this is set; status becomes archived. Distinct from a person's own deleted_at (person.schema.json): this is about ONE memory, not the whole person.",
          ),
      ])
      .describe(
        "Set when a person asks to forget this record (session-a-intelligence.md step 10): the row is kept as a tombstone, not hard-deleted, so a later sync cannot resurrect it. text is wiped and embedding_space cleared when this is set; status becomes archived. Distinct from a person's own deleted_at (person.schema.json): this is about ONE memory, not the whole person.",
      )
      .default(null),
  })
  .strict()
  .describe(
    "The shared shape for Memory, Entity, and Episode (platform plan 3.1 lists them as one row with one field set); record_kind is the discriminator. Embeddings themselves never sync (embedding_space only names the space). See 4.4 for the store's recall and maintenance rules this shape supports.",
  );
export type MemoryRecord = z.infer<typeof MemoryRecord>;
