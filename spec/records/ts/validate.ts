// The cross-field rules for Entity, Relationship and Grant, in one place,
// because the schemas cannot carry them.
//
// Why this file exists at all: JSON Schema can express these as
// `if`/`then`/`else`, and both of this repo's generators silently drop
// them. Written that way, a schema looks enforced and does nothing - a
// pet could carry a `place_kind`, a person-scoped record could name no
// person, a stated relationship could arrive with a confidence score.
// Verified directly (2026-09-05) rather than assumed: an entity fixture
// violating every one of those parsed clean through both the generated
// Zod and the generated Pydantic. No other schema in this repo uses a
// conditional, and MemoryRecord already documents its own scope/person
// rule in prose and enforces it in code; this follows that convention
// and gives the rules somewhere real to live.
//
// TS-only for now, the same honest split spec/safety/ takes ("TS only
// for now, see safety/README.md"): the hub is the only thing writing
// these records today. The Python half lands when the robot writes one.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { join } from "node:path";
import type { Entity } from "../../gen/ts/entity.js";
import type { Relationship } from "../../gen/ts/relationship.js";
import type { Grant } from "../../gen/ts/grant.js";
import type { List } from "../../gen/ts/list.js";
import type { MemoryRecord } from "../../gen/ts/memory-record.js";
import type { TurnSignal } from "../../gen/ts/turn-signal.js";
import type { OpenQuestion } from "../../gen/ts/open-question.js";
import type { ReplyConstraint } from "../../gen/ts/reply-constraint.js";
import type { SubjectRef } from "../../gen/ts/subject-ref.js";
import type { Artifact } from "../../gen/ts/artifact.js";
import type { BiometricPrint } from "../../gen/ts/biometric-print.js";
import type { PlaceView } from "../../gen/ts/place-view.js";
import type { NewsInterest } from "../../gen/ts/news-interest.js";
import type { NewsSearchRecent } from "../../gen/ts/news-search-recent.js";
import type { FirmwareFlashManifest } from "../../gen/ts/firmware-flash-manifest.js";
import type { Lora } from "../../gen/ts/lora.js";
import type { File as FileRecord } from "../../gen/ts/file.js";
import type { Transcript } from "../../gen/ts/transcript.js";
import type { TranscriptRevision } from "../../gen/ts/transcript-revision.js";
import type { CaptionTrack } from "../../gen/ts/caption-track.js";
import type { CareConsent } from "../../gen/ts/care-consent.js";
import type { Integration } from "../../gen/ts/integration.js";
import type { ScheduledTask } from "../../gen/ts/scheduled-task.js";

const VOCAB_DIR = join(import.meta.dir, "..", "..", "vocab");

export interface RelationshipType {
  id: string;
  from: string[];
  to: string[];
  inverse: string;
  terminable: boolean;
  symmetric?: boolean;
  statuses: string[];
  description: string;
  /** The phrases a person uses to state this relationship from their
   * own side, lowercase ("my coworker"); absent on the inverse types
   * the hub writes itself. A relationship is the speaker's own
   * statement only when their sentence carries one. */
  said_as?: string[];
}

interface RelationshipVocab {
  statuses: { values: Array<{ id: string; description: string }> };
  types: RelationshipType[];
}

interface GrantVocab {
  actions: Array<{ id: string; parameterized: boolean; description: string }>;
}

/** The three age bands a capability policy decides over, and who must
 * approve at each (SPEC-CAP-01). Strictness runs none < self < parent < never. */
export type PolicyApprover = "none" | "self" | "parent" | "never";
export type PolicyCells = { child: PolicyApprover; teen: PolicyApprover; adult: PolicyApprover };

/** vocab/entity-kind-nouns.json: the nouns a person answers "Who's
 * Quill?" with ("my coworker", "our rabbit"), each mapped to one of
 * entity.schema.json's kinds (SPEC-01, ASK-01's answer parser). */
export interface EntityKindNouns {
  kind: "person" | "pet" | "place" | "organization" | "thing";
  nouns: string[];
}

interface EntityKindVocab {
  kinds: EntityKindNouns[];
}

let relVocab: RelationshipVocab | null = null;
let grantVocab: GrantVocab | null = null;
let kindNounVocab: EntityKindVocab | null = null;

export function relationshipTypes(): RelationshipType[] {
  relVocab ??= JSON.parse(readFileSync(join(VOCAB_DIR, "relationship-types.json"), "utf-8")) as RelationshipVocab;
  return relVocab.types;
}

export function relationshipType(id: string): RelationshipType | undefined {
  return relationshipTypes().find((t) => t.id === id);
}

export function entityKindNouns(): EntityKindNouns[] {
  kindNounVocab ??= JSON.parse(readFileSync(join(VOCAB_DIR, "entity-kind-nouns.json"), "utf-8")) as EntityKindVocab;
  return kindNounVocab.kinds;
}

/** The kind a noun hints, or undefined when the vocabulary has no
 * entry for it (the kind is then left unset, never invented). */
export function kindForNoun(noun: string): EntityKindNouns["kind"] | undefined {
  const wanted = noun.trim().toLowerCase();
  return entityKindNouns().find((k) => k.nouns.includes(wanted))?.kind;
}

export function grantActions(): GrantVocab["actions"] {
  grantVocab ??= JSON.parse(readFileSync(join(VOCAB_DIR, "grant-actions.json"), "utf-8")) as GrantVocab;
  return grantVocab.actions;
}

/** Every problem found, rather than the first: a form correcting one
 * field at a time is the reason people give up on them. */
export type Problems = string[];

/** True when `to` is genuinely before `from` as instants.
 *
 * Not a string comparison. `format: date-time` permits a non-Z offset,
 * and a code review (2026-09-05) verified both failure directions on the
 * lexicographic version this replaces: "2026-03-01T08:00:00+05:00"
 * (03:00Z) followed by "2026-03-01T04:00:00Z" was rejected though it
 * runs forward, and "2026-03-01T23:00:00Z" followed by
 * "2026-03-02T00:30:00+02:00" (22:30Z) passed though it runs backward. */
function endsBeforeItStarts(from: string | null, to: string | null): boolean {
  if (!from || !to) return false;
  const start = Date.parse(from);
  const end = Date.parse(to);
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  return end < start;
}

export function validateEntity(entity: Entity): Problems {
  const problems: Problems = [];

  if (entity.kind === "place") {
    if (!entity.place_kind) problems.push("a place must say whether it is a `map` place or an `area` inside one");
  } else if (entity.place_kind) {
    problems.push(`place_kind is only meaningful on a place, not on a ${entity.kind}`);
  }

  if (entity.geo !== undefined && entity.geo !== null) {
    if (entity.kind !== "place" || entity.place_kind !== "map") {
      problems.push("geo is only meaningful on a map place");
    }
    if (entity.geo.precision === "area" && (!Number.isInteger(entity.geo.lat * 10) || !Number.isInteger(entity.geo.lon * 10))) {
      problems.push("area precision coordinates must have at most one decimal place");
    }
  }

  // Only a person can sign in. A pet with an account is a data error that
  // would otherwise reach the authorization layer.
  if (entity.kind !== "person" && entity.account_person_id) {
    problems.push(`only a person can hold an account; this is a ${entity.kind}`);
  }

  // Containment is physical, so only places contain and are contained.
  if (entity.parent_id && entity.kind !== "place") {
    problems.push("parent_id is physical containment and only applies to places");
  }
  if (entity.parent_id && entity.parent_id === entity.id) {
    problems.push("an entity cannot contain itself");
  }

  problems.push(...scopeProblems(entity.scope, entity.person));

  // An inferred entity nobody has confirmed must not claim a confirmer.
  if (entity.source === "inferred" && entity.confirmed_by_person_id === null && entity.scope === "household") {
    problems.push("an unconfirmed inferred entity cannot be household-scoped; it belongs to the person it came from");
  }

  return problems;
}

export function validateRelationship(rel: Relationship): Problems {
  const problems: Problems = [];
  const type = relationshipType(rel.type);

  if (!type) {
    // Everything below reads the vocabulary, so there is nothing more to
    // say about a type that is not in it.
    return [`unknown relationship type: ${rel.type}`];
  }

  if (!type.statuses.includes(rel.status)) {
    problems.push(`${rel.type} does not admit the status "${rel.status}" (allowed: ${type.statuses.join(", ")})`);
  }

  // The rule that makes "ex-daughter" unsayable.
  if (rel.valid_to && !type.terminable) {
    problems.push(
      `${rel.type} cannot end, so valid_to must stay null; if the relationship has gone bad, that is a status`,
    );
  }

  if (endsBeforeItStarts(rel.valid_from, rel.valid_to)) {
    problems.push("valid_to is before valid_from");
  }

  if (rel.from_id === rel.to_id) {
    problems.push("a relationship cannot join an entity to itself");
  }

  // A guess carries confidence and its evidence; a person's statement
  // carries neither, and carries who said it instead.
  if (rel.source === "inferred") {
    if (rel.confidence === null) problems.push("an inferred relationship must carry a confidence");
    if (rel.evidence.length === 0) {
      problems.push("an inferred relationship must carry the evidence it came from, or it cannot be reviewed");
    }
    if (rel.scope === "household" && rel.confirmed_by_person_id === null) {
      problems.push(
        "an unconfirmed inferred relationship cannot be household-scoped: it is the person's data until they say otherwise",
      );
    }
    // The guard the confidence and evidence checks already had, and this
    // one was missing (code review, 2026-09-05). Without it the hub can
    // copy a speaker's id into stated_by_person_id and a renderer will
    // show "Riff said Alex is Marlow's partner" for something nobody
    // said - exactly the assertion this record type exists to prevent.
    if (rel.stated_by_person_id) {
      problems.push("an inferred relationship must not name a person as having stated it; nobody did");
    }
  } else {
    if (rel.confidence !== null) problems.push("only an inferred relationship has a confidence; a person said this one");
    if (rel.evidence.length > 0) problems.push("evidence belongs to an inferred relationship");
    if (rel.source === "stated" && !rel.stated_by_person_id) {
      problems.push("a stated relationship must record who stated it");
    }
  }

  problems.push(...scopeProblems(rel.scope, rel.person));
  return problems;
}

/** Checks the entity kinds an edge joins. Separate from
 * validateRelationship because it needs the two entities, which a caller
 * holding only the edge does not have. */
export function validateRelationshipEndpoints(
  rel: Relationship,
  from: Pick<Entity, "id" | "kind">,
  to: Pick<Entity, "id" | "kind">,
): Problems {
  const type = relationshipType(rel.type);
  if (!type) return [`unknown relationship type: ${rel.type}`];
  const problems: Problems = [];
  // This function's whole job is direction (lives_at vs home_of), and
  // both parameters have the same TypeScript shape, so a transposed call
  // site type-checks perfectly and stores a backwards edge. Checked
  // rather than trusted (code review, 2026-09-05).
  if (from.id !== rel.from_id) problems.push(`the "from" entity ${from.id} is not this relationship's from_id`);
  if (to.id !== rel.to_id) problems.push(`the "to" entity ${to.id} is not this relationship's to_id`);
  if (problems.length > 0) return problems;
  if (!type.from.includes(from.kind)) {
    problems.push(`${rel.type} cannot start at a ${from.kind} (allowed: ${type.from.join(", ")})`);
  }
  if (!type.to.includes(to.kind)) {
    problems.push(`${rel.type} cannot point at a ${to.kind} (allowed: ${type.to.join(", ")})`);
  }
  return problems;
}

/** Builds the reciprocal edge a writer must store alongside this one.
 *
 * Relationship's own description promises that "parent_of and child_of
 * are different edges, both stored, so a lookup either way is an index
 * hit rather than a scan". A code review (2026-09-05) pointed out that
 * nothing created or checked the second row, so a writer inserting only
 * `parent_of` leaves `child_of` queries silently empty and the promise
 * fails in one direction with no error anywhere. This is the function
 * that keeps it true; a writer calls it rather than remembering.
 *
 * Returns null for a symmetric type whose reciprocal is the same edge
 * read the other way (sibling_of, partner_of, friend_of): storing a
 * second row there would be storing the same fact twice.
 *
 * The caller supplies the new row's id and timestamps, because minting
 * ids is the hub's job, not the spec's. */
export function inverseRelationship(
  rel: Relationship,
  fields: { id: string; created_at: string; updated_at: string },
): Relationship | null {
  const type = relationshipType(rel.type);
  if (!type || type.symmetric) return null;
  return {
    ...rel,
    ...fields,
    type: type.inverse,
    from_id: rel.to_id,
    to_id: rel.from_id,
  };
}

/** Matches a grant's concrete action against the vocabulary, the same way
 * a manifest's `net:api.open-meteo.com` matches permissions.json's
 * `net:<host>`: a literal entry matches exactly, a parameterized one
 * matches on its prefix and requires a non-empty target after the colon. */
export function matchGrantAction(action: string): { id: string; parameterized: boolean } | undefined {
  // An un-substituted template is not an action. Persisted, `use:<package>`
  // would validate clean and later resolve against a package literally
  // named "<package>" (code review, 2026-09-05).
  if (action.includes("<") || action.includes(">")) return undefined;
  const exact = grantActions().find((a) => !a.parameterized && a.id === action);
  if (exact) return exact;
  const colon = action.indexOf(":");
  if (colon <= 0 || colon === action.length - 1) return undefined;
  const prefix = action.slice(0, colon + 1);
  return grantActions().find((a) => a.parameterized && a.id.startsWith(prefix));
}

export function validateGrant(grant: Grant): Problems {
  const problems: Problems = [];

  if (!matchGrantAction(grant.action)) {
    // A grant naming an action nobody defined cannot be rendered,
    // explained or audited, which is most of the point of having a
    // closed vocabulary.
    return [`unknown grant action: ${grant.action}`];
  }

  // A "screens until Sunday" grant that expires before it starts is
  // silently no grant at all.
  if (endsBeforeItStarts(grant.valid_from, grant.valid_to)) {
    problems.push("valid_to is before valid_from");
  }

  // The org's Safety invariants: unrestricted mode is unlocked per adult
  // by "a single clear dialog... one confirmation, no legalese ceremony,
  // never repeated". A grant for it that nobody acknowledged has skipped
  // that step.
  const NEEDS_ACKNOWLEDGMENT = new Set(["chat.unrestricted", "generate.unrestricted"]);
  if (NEEDS_ACKNOWLEDGMENT.has(grant.action) && grant.effect === "allow") {
    if (!grant.acknowledged_at || !grant.acknowledged_by_person_id) {
      problems.push(`${grant.action} requires the adult's one-time acknowledgment before it can be allowed`);
    } else if (grant.acknowledged_by_person_id !== grant.person) {
      // Unrestricted mode is something an adult accepts FOR THEMSELVES.
      // A code review (2026-09-05) found the earlier check proved only
      // that some timestamp existed, with nothing recording who agreed.
      problems.push(
        `${grant.action} must be acknowledged by the person it is about, not on their behalf by someone else`,
      );
    }
  }

  return problems;
}

function scopeProblems(scope: string, person: string | null | undefined): Problems {
  if (scope === "person" && !person) return ["a person-scoped record must name its person"];
  if (scope !== "person" && person) return [`a ${scope}-scoped record must not name a person`];
  return [];
}

/** SPEC-01's own cross-field rules (dev.md 'Coherence review', question 1;
 * BACKLOG's SPEC-01 acceptance names two of these three refusals
 * explicitly): a companion-scoped record without a companion_id, and a
 * child_disclosure set on a scope where it is meaningless. The third
 * named refusal (a world SubjectRef carrying an entity_id) needs no
 * function here - `additionalProperties: false` on each branch of
 * subject-ref.schema.json's own `oneOf` already refuses it at the
 * generated-model level, the same way recipe.schema.json's own step
 * union already proves this pattern works through both generators. */
export function validateMemoryRecord(record: MemoryRecord): Problems {
  const problems: Problems = [];

  if (record.scope === "companion") {
    if (!record.companion_id) problems.push("a companion-scoped record must name its companion_id");
  } else if (record.companion_id) {
    problems.push(`companion_id is only meaningful on companion scope, not on ${record.scope}`);
  }

  problems.push(...scopeProblems(record.scope, record.person));

  if (record.scope === "person" || record.scope === "self") {
    if (record.child_disclosure !== null) {
      problems.push(`child_disclosure is meaningless on ${record.scope} scope and must stay null`);
    }
    // A third code review on item 1b caught the gap: the pairing check
    // just below only proves set_by and set_at move together, not that
    // either is meaningless here too - a person/self record could claim
    // an adult set a disclosure the record doesn't even carry.
    if (record.child_disclosure_set_by !== null || record.child_disclosure_set_at !== null) {
      problems.push(`child_disclosure_set_by and child_disclosure_set_at are meaningless on ${record.scope} scope and must stay null`);
    }
  }

  // Item 1b (a second reading of SPEC-01, 2026-09-14): set_by and set_at
  // are one fact together (who acted, and when) - one present without
  // the other is a half-written record no reader can trust.
  if ((record.child_disclosure_set_by === null) !== (record.child_disclosure_set_at === null)) {
    problems.push("child_disclosure_set_by and child_disclosure_set_at must be set together, or both null");
  }

  // Section 14: fact credence exists only where a proposition can be
  // credited or doubted. An entity or an episode never acquires it by
  // accident.
  if (record.record_kind === "memory") {
    if (record.fact_confidence === null) problems.push("a memory record must carry a fact_confidence");
  } else {
    if (record.fact_confidence !== null) problems.push(`fact_confidence is only meaningful on a memory record, not a ${record.record_kind}`);
    if (record.confidence_evidence.length > 0) problems.push(`confidence_evidence is only meaningful on a memory record, not a ${record.record_kind}`);
  }

  // Item 1b: retrieval_feedback's own two fields tell one story (how many
  // times, and when most recently) - a count with no date, or a date with
  // no count, is a signal REVIEW-01 could never have produced honestly.
  const feedback = record.retrieval_feedback;
  if (feedback.corrections === 0 && feedback.last_corrected_at !== null) {
    problems.push("retrieval_feedback.last_corrected_at must be null while corrections is 0");
  }
  if (feedback.corrections > 0 && feedback.last_corrected_at === null) {
    problems.push("retrieval_feedback.last_corrected_at must be set once corrections is above 0");
  }

  return problems;
}

/** Item 1b: TurnSignal.source and classifier_id are one fact - which
 * layer produced the signal, and (only for the head layer) which
 * artifact. `clauses` ranges are checked against each other and,
 * when the turn's own utterance is supplied, against its length -
 * optional because a signal can be validated on its own, off the
 * turn record that carries the text a clause range indexes into. */
export function validateTurnSignal(signal: TurnSignal, utteranceText?: string): Problems {
  const problems: Problems = [];

  if (signal.source === "head") {
    if (signal.classifier_id === null) problems.push("source: head must carry a classifier_id");
  } else if (signal.classifier_id !== null) {
    problems.push(`classifier_id is only meaningful when source is head, not ${signal.source}`);
  }

  const sorted = [...signal.clauses].sort((a, b) => a.range.start - b.range.start);
  for (let i = 0; i < sorted.length; i++) {
    const { start, end } = sorted[i]!.range;
    if (end < start) problems.push(`a clause range is unordered: start ${start} is after end ${end}`);
    if (utteranceText !== undefined && end > utteranceText.length) {
      problems.push(`a clause range (${start}-${end}) runs past the utterance's own length (${utteranceText.length})`);
    }
    const next = sorted[i + 1];
    if (next && next.range.start < end) {
      problems.push(`clause ranges overlap: ${start}-${end} and ${next.range.start}-${next.range.end}`);
    }
  }

  return problems;
}

/** Item 1b: an OpenQuestion's own status and its timestamps have to
 * agree on what has actually happened. pending is strictly before
 * asked_at exists; asked and answered/declined require it. Only
 * answered/declined may carry resolved_at - expired is a lapse, not a
 * resolution, and its own asked_at is left unconstrained (an
 * expired question may have lapsed before it was ever asked, or after,
 * per its own description). */
export function validateOpenQuestion(question: OpenQuestion): Problems {
  const problems: Problems = [];

  if (question.status === "pending" && question.asked_at !== null) {
    problems.push("a pending open question must not carry asked_at yet");
  }
  if ((question.status === "asked" || question.status === "answered" || question.status === "declined") && question.asked_at === null) {
    problems.push(`status ${question.status} must carry asked_at`);
  }
  if ((question.status === "answered" || question.status === "declined") && question.resolved_at === null) {
    problems.push(`status ${question.status} must carry resolved_at`);
  }
  if ((question.status === "pending" || question.status === "asked" || question.status === "expired") && question.resolved_at !== null) {
    problems.push(`status ${question.status} must not carry resolved_at`);
  }

  return problems;
}

/** CONS-01 (dev.md section 16 part 9 rule 2): a ReplyConstraint's kind
 * and value have to agree on what the reply must look like. A shape
 * constraint that names no reply shape, or a length constraint that names
 * no positive integer, would constrain the hub to nothing at all. */
export function validateReplyConstraint(constraint: ReplyConstraint): Problems {
  const problems: Problems = [];

  if (constraint.kind === "shape") {
    if (!["list", "number", "one_line"].includes(constraint.value)) {
      problems.push(`a shape constraint must name a reply shape (list, number, one_line), not "${constraint.value}"`);
    }
  }
  if (constraint.kind === "length") {
    const budget = Number(constraint.value);
    if (!Number.isInteger(budget) || budget <= 0) {
      problems.push(`a length constraint must carry a positive integer character budget, not "${constraint.value}"`);
    }
  }

  return problems;
}

/** dim is stored so a matcher can sanity-check a print before it even
 * reads the embedding array (design-face-recognition-models-2026-09-28.md
 * section 5's "every matcher checks the model id before it compares"
 * extended to the vector's own shape) - the one thing JSON Schema alone
 * cannot cross-check, since a schema cannot reference another field's
 * array length. */
export function validateBiometricPrint(print: BiometricPrint): Problems {
  const problems: Problems = [];
  if (print.embedding.length !== print.dim) {
    problems.push(`embedding has ${print.embedding.length} values but dim says ${print.dim} - they must agree`);
  }
  // PERCEPT-07: a performer is recognized on a screen or a stage, so the
  // print has to be a face one and has to carry the name the companion says
  // out loud. JSON Schema cannot read two fields at once, so this is the
  // cross-check; subject_kind defaults to household, which needs neither.
  if (print.subject_kind === "performer") {
    if (!print.subject_name) {
      problems.push("a performer print needs a subject_name - the name the companion says when it recognizes them");
    }
    if (print.modality !== "face") {
      problems.push(`a performer print must use modality face, not "${print.modality}" - a performer is recognized on a screen or a stage`);
    }
  }
  return problems;
}

/** PLACE-02: dim is the vector's length and embedding_b64 is base64 of little-endian float32 numbers, so the decoded bytes must be
 * dim * 4. A schema cannot read another field's length, so this is the one cross-check. */
export function validatePlaceView(view: PlaceView): Problems {
  const problems: Problems = [];
  const text = view.embedding_b64;
  const bytes = Math.floor((text.length * 3) / 4) - (text.endsWith("==") ? 2 : text.endsWith("=") ? 1 : 0);
  if (bytes !== view.dim * 4) {
    problems.push(`embedding_b64 holds ${bytes} bytes but dim says ${view.dim} (${view.dim * 4} bytes) - they must agree`);
  }
  return problems;
}

/** Item 1b: a world SubjectRef's source_kind and stable_key name one
 * typed source's answer together - a kind with no key, or a key with
 * no kind naming what answered, is not traceable to anything. Only the
 * world variant carries either field; household and unresolved refs
 * have nothing to check here. */
export function validateSubjectRef(ref: SubjectRef): Problems {
  if (ref.type !== "world") return [];
  if ((ref.source_kind === null) !== (ref.stable_key === null)) {
    return ["a world SubjectRef's source_kind and stable_key must be set together, or both null"];
  }
  return [];
}

/** Step 8's own cross-field rule, the same shape Entity's place_kind
 * check already follows: `due_at` on a list item is only meaningful for
 * a to-do list (list.schema.json's own description) - a shopping-list
 * "milk" with a due date, or a custom list's book with one, is a data
 * error the schema alone can't catch. */
export function validateList(list: List): Problems {
  const problems: Problems = [];
  problems.push(...scopeProblems(list.scope, list.person));
  if (list.kind !== "todo") {
    for (const item of list.items) {
      if (item.due_at) problems.push(`due_at is only meaningful on a todo list item, not a ${list.kind} one ("${item.text}")`);
    }
  }
  return problems;
}

// Same self-reference guard as validateEntity's parent_id check above: a
// chain that loops back on itself is a copy-paste bug (or a corrupted
// write) the schema's own regex can't catch, since id and parent_version
// independently match the identical pattern.
export function validateArtifact(artifact: Artifact): Problems {
  const problems: Problems = [];
  if (artifact.parent_version && artifact.parent_version === artifact.id) {
    problems.push("an artifact version cannot chain to itself");
  }
  if (artifact.version === 1 && artifact.parent_version !== null) {
    problems.push("version 1 must have no parent_version");
  }
  if (artifact.version > 1 && artifact.parent_version === null) {
    problems.push(`version ${artifact.version} must chain to a parent_version`);
  }
  return problems;
}

/** NEWS-00: the one cross-field rule on `NewsInterest`. Nothing is inferred about a child: a child's row exists only
 * because the child tapped Follow, so it is never `inferred`, and its affinity is 0 (no score is computed). `band` is
 * the owner's age band, read by the caller from the person record (the record itself carries no band). */
export function validateNewsInterest(interest: NewsInterest, band: "child" | "teen" | "adult"): Problems {
  const problems: Problems = [];
  if (band === "child" && interest.inferred) problems.push("a child's News interest is never inferred: nothing is inferred about a child");
  if (band === "child" && interest.affinity !== 0) problems.push("a child's News interest carries no computed affinity (it must be 0)");
  if (interest.inferred && interest.followed) problems.push("an inferred interest is one only the affinity holds, so it cannot also be followed");
  if (interest.kind === "source" && !interest.key.startsWith("feed-")) problems.push("a source interest's key is a feed id (feed-...)");
  return problems;
}

/** NEWS-LOOK-02: the one cross-field rule on `NewsSearchRecent`. A child's search keeps no recents, so no row is ever
 * created for a child. `band` is the owner's age band, read by the caller from the person record (the record carries no
 * band, so JSON Schema cannot say this). The hub writes a recent only when this returns no problems. */
export function validateNewsSearchRecent(_recent: NewsSearchRecent, band: "child" | "teen" | "adult"): Problems {
  const problems: Problems = [];
  if (band === "child") problems.push("a child's News search keeps no recents: no NewsSearchRecent row is created for a child");
  return problems;
}

/** Cross-field flash layout checks plus the catalog-compatible signing payload. */
export function validateFirmwareFlashManifest(record: FirmwareFlashManifest): Problems {
  const problems: Problems = [];
  const bytes = /^([1-9][0-9]*)MB$/.exec(record.flash_size);
  const capacity = bytes ? Number(bytes[1]) * 1024 * 1024 : 0;
  for (const [buildIndex, build] of record.builds.entries()) {
    const parts = [...build.parts].sort((a, b) => a.offset - b.offset);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]!;
      if (part.offset + part.size > capacity) problems.push(`build ${buildIndex} part ${part.path} ends past flash_size`);
      const previous = parts[i - 1];
      if (previous && previous.offset + previous.size > part.offset) problems.push(`build ${buildIndex} parts overlap at ${part.path}`);
    }
  }
  return problems;
}

function sortKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === "object") return Object.fromEntries(Object.keys(value).sort().map((key) => [key, sortKeysDeep((value as Record<string, unknown>)[key])]));
  return value;
}

export function firmwareFlashManifestSigningPayload(record: FirmwareFlashManifest): Uint8Array {
  const { signature: _signature, ...unsigned } = record;
  return new TextEncoder().encode(JSON.stringify(sortKeysDeep(unsigned)));
}

export function firmwareFlashManifestSigningPayloadSha256(record: FirmwareFlashManifest): string {
  return createHash("sha256").update(firmwareFlashManifestSigningPayload(record)).digest("hex");
}

const personKey = /^person-[a-z0-9]{6,}$/;
const totalLen = (xs: string[]) => xs.reduce((n, x) => n + x.length, 0);

/** VIDEO-LORA-02: the rules of a Lora record JSON Schema cannot carry in
 * the generated models (the generators drop if/then, and a schema cannot
 * compare two numbers or sum string lengths). The record holds no ages, so
 * "availability never names a minor" is the writer's rule, enforced in
 * Home's lib/loras/access.ts; this function checks everything the record
 * itself can prove. */
export function validateLora(lora: Lora): Problems {
  const problems: Problems = [];
  const { strength: st } = lora;
  if (!(st.min <= st.default && st.default <= st.max)) {
    problems.push(`strength must satisfy min <= default <= max (got ${st.min}, ${st.default}, ${st.max})`);
  }
  if (lora.audience === "all-ages" && (!lora.audience_set_by || !lora.audience_set_at)) {
    problems.push("an all-ages LoRA needs audience_set_by and audience_set_at: only an owner or admin can choose all-ages, a source can only raise to adult-only");
  }
  const ac = lora.adult_check;
  if (ac) {
    if (ac.adult_levels > ac.levels_seen) problems.push("adult_check.adult_levels cannot exceed levels_seen");
    if (ac.state === "normal" && (ac.flag === true || ac.adult_levels > 0 || ac.levels_seen === 0)) {
      problems.push("adult_check.state normal needs a false or absent flag, no adult levels, and at least one level seen on a source with levels");
    }
  }
  const { who, people } = lora.availability;
  if (who === "people" && people.length === 0) problems.push("availability.who is people but names nobody");
  if (who !== "people" && people.length > 0) problems.push(`availability.people must be empty when who is ${who}`);
  for (const id of people) if (!personKey.test(id)) problems.push(`availability.people has a bad person id: ${id}`);
  for (const key of ["positive_addins", "negative_addins", "avoid_as_positive"] as const) {
    if (totalLen(lora[key]) > 400) problems.push(`${key} is ${totalLen(lora[key])} characters in total; the limit is 400`);
  }
  if (lora.base_model === "unknown") {
    if (lora.compatible_with.length > 0) problems.push("compatible_with must be empty while base_model is unknown");
  } else if (!lora.compatible_with.includes(lora.base_model)) {
    problems.push("compatible_with must include base_model");
  }
  if ((lora.removed_at === null) !== (lora.trash_until === null)) {
    problems.push("removed_at and trash_until are set together, or both null");
  } else if (lora.removed_at && lora.trash_until && Date.parse(lora.trash_until) <= Date.parse(lora.removed_at)) {
    problems.push("trash_until must be after removed_at");
  }
  if (lora.licence.acknowledged_by === null && lora.licence.acknowledged_at !== null) {
    problems.push("licence.acknowledged_at is set without licence.acknowledged_by");
  }
  if (lora.source.site === "file" && (lora.source.url !== null || lora.source.token_ref !== null)) {
    problems.push("a file the admin placed has no source url and no token_ref");
  }
  return problems;
}

/** Whether this LoRA may be suggested; legacy records follow their audience default. */
export function loraAllowsSuggesting(lora: Lora): boolean {
  return lora.allow_suggesting ?? lora.audience === "all-ages";
}

/** ADULT-LOCK-06: made_audience is the minor ceiling and lock is the
 * creator-clearable lock; a lock on an all-ages file has no meaning. */
export function validateFileAdultLock(file: FileRecord): Problems {
  if (file.lock === "on" && file.made_audience === "all-ages") {
    return ["lock is on but made_audience is all-ages: the Adult lock only applies to an adult-only file"];
  }
  return [];
}

/** CREATOR-01: a creation record's lock follows the file rule (a lock on an all-ages record has no meaning). */
export function validateCreationRecord(record: { made_audience?: string; lock?: string }): Problems {
  if (record.lock === "on" && record.made_audience === "all-ages") {
    return ["lock is on but made_audience is all-ages: the Adult lock only applies to an adult-only record"];
  }
  return [];
}

/**
 * CREATOR-01: a fragment template names its shot-card group; TEMPLATE-02: a template a person saved (it has an owner) stores no Library files and no styles
 * (its cast is cast_* blanks in the prompt). The generators drop both if/then rules, so the readers run this.
 */
export function validateMediaTemplate(template: { kind: string; group?: string; owner_person_id?: string; references?: readonly string[]; styles?: readonly string[] }): Problems {
  const problems: Problems = [];
  if (template.kind === "fragment" && template.group === undefined) problems.push("group is required when kind is fragment");
  if (template.owner_person_id !== undefined) {
    if ((template.references ?? []).length > 0) problems.push("a saved template stores no references (its cast is cast_* blanks)");
    if ((template.styles ?? []).length > 0) problems.push("a saved template stores no styles");
  }
  return problems;
}

/** Cross-field time and operation rules for CAPTION-01a. */
export function validateTranscript(record: Transcript): Problems {
  const problems: Problems = [];
  const speakerIds = new Set(record.speakers.map((s) => s.id));
  record.segments.forEach((segment, i) => {
    if (segment.end < segment.start) problems.push(`segments[${i}].end must be >= start`);
    if (segment.speaker !== undefined && !speakerIds.has(segment.speaker)) problems.push(`segments[${i}].speaker must name a speakers[].id`);
    segment.words?.forEach((word, j) => { if (word.end < word.start) problems.push(`segments[${i}].words[${j}].end must be >= start`); });
  });
  return problems;
}

export function validateTranscriptRevision(record: TranscriptRevision): Problems {
  const problems: Problems = [];
  record.ops.forEach((op, i) => {
    if (op.kind === "retime" && op.end < op.start) problems.push(`ops[${i}].end must be >= start`);
    if (op.kind === "replace_range" && op.end < op.start) problems.push(`ops[${i}].end must be >= start`);
    if (op.kind === "replace_range") op.segments.forEach((seg: { start: number; end: number }, j: number) => { if (seg.end < seg.start) problems.push(`ops[${i}].segments[${j}].end must be >= start`); });
  });
  return problems;
}

export function validateCaptionTrack(record: CaptionTrack): Problems {
  return record.cues.flatMap((cue, i) => cue.end < cue.start ? [`cues[${i}].end must be >= start`] : []);
}

/** Cross-field rule for CareConsent: a withdrawal cannot predate the yes it withdraws. */
export function validateCareConsent(record: CareConsent): Problems {
  if (record.withdrawn_at !== null && Date.parse(record.withdrawn_at) < Date.parse(record.given_at)) {
    return ["withdrawn_at is before given_at: a consent cannot be withdrawn before it was given"];
  }
  return [];
}

/** SPEC-INSTANCES-01: the pair (type, instance) is unique across every
 * integration record, tombstoned ones included, so a slug is never reused.
 * JSON Schema cannot express a cross-record rule. */
export function validateIntegrations(records: Integration[]): Problems {
  const seen = new Set<string>();
  const problems: Problems = [];
  records.forEach((record, i) => {
    const key = `${record.type}/${record.instance}`;
    if (seen.has(key)) problems.push(`integrations[${i}] repeats type and instance ${key}`);
    seen.add(key);
  });
  return problems;
}

/** Splits a grant target at the first `/` into its instance and native
 * target. An unprefixed target means the `default` instance. */
export function splitGrantTarget(target: string): { instance: string; native: string } {
  const slash = target.indexOf("/");
  if (slash <= 0) return { instance: "default", native: target };
  return { instance: target.slice(0, slash), native: target.slice(slash + 1) };
}

/** SCHED-02: the ScheduledTask cross-field rules JSON Schema cannot carry.
 * Mirrored by validate_scheduled_task in records/py/validate.py. */
export function validateScheduledTask(record: ScheduledTask): Problems {
  const problems: Problems = [];
  const once = record.once_at !== undefined;
  const repeat = record.time !== undefined || record.days !== undefined || record.zone !== undefined;
  if (once && repeat) problems.push("once_at excludes time, days and zone");
  if (!once && !repeat) problems.push("one of once_at or time, days and zone is required");
  if (repeat && !once && (record.time === undefined || record.days === undefined || record.zone === undefined)) {
    problems.push("time, days and zone are all required for a repeat");
  }
  if (record.kind === "device_action" || record.kind === "scene") {
    if (record.what.targets.length === 0) problems.push(`kind ${record.kind} requires non-empty what.targets`);
    if (record.what.action === undefined) problems.push(`kind ${record.kind} requires what.action`);
  } else if (record.executor !== "hub") {
    problems.push(`kind ${record.kind} requires executor hub`);
  }
  if (record.external_ref !== undefined && record.external_ref === record.id) {
    problems.push("external_ref must not equal id");
  }
  return problems;
}

/** Cross-field rules for synth identity and life settings. */
export interface SynthLike { based_on: { kind: string; person_id?: string | null; name?: string | null }; life: { enabled: boolean } }
export function validateSynth(synth: SynthLike): Problems {
  const problems: Problems = [];
  if (synth.based_on.kind === "household_member" && !synth.based_on.person_id) problems.push("a household-member synth must name its person_id");
  if (synth.based_on.kind === "real_person" && !synth.based_on.name) problems.push("a real-person synth must name the person");
  if (synth.based_on.kind !== "none" && synth.life.enabled) problems.push("a synth based on a person must have life.enabled false");
  return problems;
}
