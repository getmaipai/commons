// CODE-SPEC-01 and CODE-TIER-01: the coding-session, coding-environment, coding-event and
// git-connection records, each with a fixture that validates and one that fails, in JSON
// Schema and in the generated Zod model. No model name appears in any of them.
import { describe, expect, test } from "bun:test";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CodingSession } from "../../gen/ts/coding-session.js";
import { CodingEnvironment } from "../../gen/ts/coding-environment.js";
import { CodingEvent } from "../../gen/ts/coding-event.js";
import { CodingProjectNote } from "../../gen/ts/coding-project-note.js";
import { PriceWatch } from "../../gen/ts/price-watch.js";
import { Errand } from "../../gen/ts/errand.js";
import { ComputerAccess } from "../../gen/ts/computer-access.js";
import { CodingUsage } from "../../gen/ts/coding-usage.js";
import { CodingOutsideSend } from "../../gen/ts/coding-outside-send.js";
import { CodingCredential } from "../../gen/ts/coding-credential.js";
import { GitConnection } from "../../gen/ts/git-connection.js";
import { CodingPullRequest } from "../../gen/ts/coding-pull-request.js";

const root = join(import.meta.dir, "../..");
const read = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8"));
const ajv = new Ajv2020({ strict: false });
addFormats(ajv);

const cases = [
  ["coding-session", CodingSession, ["coding-session", "coding-session.minimal", "coding-session.pull-request"], ["coding-session.invalid-tier.invalid", "coding-session.invalid-pr-state.invalid"]],
  ["coding-environment", CodingEnvironment, ["coding-environment", "coding-environment.household"], ["coding-environment.invalid-secret.invalid"]],
  ["coding-event", CodingEvent, ["coding-event", "coding-event.secret-found", "coding-event.pull_request_updated", "coding-event.checks_failed", "coding-event.checks_passed"], ["coding-event.invalid-kind.invalid"]],
  ["coding-usage", CodingUsage, ["coding-usage"], ["coding-usage.invalid-negative-tokens.invalid"]],
  ["coding-outside-send", CodingOutsideSend, ["coding-outside-send"], ["coding-outside-send.invalid-text-field.invalid"]],
  ["coding-credential", CodingCredential, ["coding-credential", "coding-credential.cli-login"], ["coding-credential.invalid-secret.invalid"]],
  ["coding-pull-request", CodingPullRequest, ["coding-pull-request", "coding-pull-request.minimal"], ["coding-pull-request.invalid-state.invalid", "coding-pull-request.invalid-checks-state.invalid"]],
  ["git-connection", GitConnection, ["git-connection"], ["git-connection.invalid-token.invalid"]],
  ["coding-project-note", CodingProjectNote, ["coding-project-note"], ["coding-project-note.invalid-too-long.invalid"]],
  ["price-watch", PriceWatch, ["price-watch"], ["price-watch.invalid-zero-threshold.invalid"]],
  ["errand", Errand, ["errand"], ["errand.invalid-unknown-status.invalid"]],
  ["computer-access", ComputerAccess, ["computer-access"], ["computer-access.invalid-level.invalid"]],
] as const;

describe("coding records", () => {
  for (const [name, model, good, bad] of cases) {
    const validate = ajv.compile(read(`schemas/${name}.schema.json`));
    test(`${name}: valid fixtures pass JSON Schema and Zod, invalid ones fail both`, () => {
      for (const f of good) {
        const v = read(`fixtures/records/${f}.example.json`);
        expect(validate(v), f).toBe(true);
        expect(model.safeParse(v).success, f).toBe(true);
      }
      for (const f of bad) {
        const v = read(`fixtures/records/${f}.example.json`);
        expect(validate(v), f).toBe(false);
        expect(model.safeParse(v).success, f).toBe(false);
      }
    });
  }
  test("a session's tier is standard, boost or max, optional, and never reduced", () => {
    const schema = read("schemas/coding-session.schema.json");
    expect(schema.properties.tier.enum).toEqual(["standard", "boost", "max"]);
    expect(schema.properties.tier.default).toBe("standard");
    expect(schema.required).not.toContain("tier");
    expect(schema.properties.model_id.description).toContain("Provenance");
  });
  test("no new coding file names a model", () => {
    const files = ["schemas/coding-session", "schemas/coding-environment", "schemas/coding-event", "schemas/git-connection"].map((f) => `${f}.schema.json`)
      .concat(cases.flatMap(([, , g, b]) => [...g, ...b].map((f) => `fixtures/records/${f}.example.json`)));
    for (const f of files) expect(readFileSync(join(root, f), "utf8").replace(/claude[-_](code|api)/g, "worker"), f).not.toMatch(/qwen|llama|gpt|claude|gemma|mistral|deepseek|splash/i);
  });
  test("the three coding notification types have their Telegram keys", () => {
    const keys = read("settings/keys.json") as Array<{ key: string }>;
    for (const n of ["session_done", "needs_you", "workspace_expiring"]) expect(keys.some((k) => k.key === `notifications.coding.${n}.telegram`)).toBe(true);
  });
});

test("a folder import and its refusal are audit kinds (HUB-FOLDER-PICKER-2026-12-16 rule 23)", () => {
  const base = { id: "cevt-abc123", session_id: "csess-abc123", at: "2026-12-16T00:00:00Z", detail: {}, provenance: "hub", hlc: "1:0:aaaaaa" };
  for (const kind of ["folder_import", "folder_import_refused", "folder_apply", "folder_apply_refused"]) expect(CodingEvent.safeParse({ ...base, kind }).success).toBe(true);
});

test("CODE-PR-01: the pull request record caps checks at 30 rows and holds no secret or host token field", () => {
  const rec = read("fixtures/records/coding-pull-request.example.json");
  const row = { name: "c", state: "passing" };
  expect(CodingPullRequest.safeParse({ ...rec, checks: { ...rec.checks, items: Array(30).fill(row) } }).success).toBe(true);
  expect(CodingPullRequest.safeParse({ ...rec, checks: { ...rec.checks, items: Array(31).fill(row) } }).success).toBe(false);
  expect(CodingPullRequest.safeParse({ ...rec, token: "x" }).success).toBe(false);
  expect(CodingPullRequest.safeParse({ ...rec, id: "csess-abc123" }).success).toBe(false);
});

test("CODE-PR-01: the session state list and the state event both gain blocked", () => {
  const session = read("schemas/coding-session.schema.json");
  expect(session.properties.state.enum).toContain("blocked");
  const body = JSON.stringify(read("schemas/coding-event-body.schema.json"));
  expect(body).toContain('"blocked"');
});
