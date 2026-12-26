// P2-T2: the streamed half of CodingEvent (text delta, tool, approval, question, plan, usage, state, helper),
// the sub-session parent link and the worker, model and effort fields on a coding session. All additive.
import { describe, expect, test } from "bun:test";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CodingEvent } from "../../gen/ts/coding-event.js";
import { CodingEventBody } from "../../gen/ts/coding-event-body.js";
import { CodingSession } from "../../gen/ts/coding-session.js";

const root = join(import.meta.dir, "../..");
const read = (f: string) => JSON.parse(readFileSync(join(root, f), "utf8"));
const fx = (n: string) => read(`fixtures/records/${n}.example.json`);
const ajv = new Ajv2020({ strict: false });
addFormats(ajv);
const STREAM = ["text_delta", "tool_start", "tool_end", "approval_ask", "question", "plan_update", "usage", "state", "helper_start", "helper_end"];
const name = (k: string) => `coding-event.${k.replace(/_/g, "-")}`;

describe("coding stream events", () => {
  const validateEvent = ajv.compile(read("schemas/coding-event.schema.json"));
  const validateBody = ajv.compile(read("schemas/coding-event-body.schema.json"));
  for (const kind of STREAM) {
    test(`${kind}: parses as a CodingEvent and its detail matches its kind`, () => {
      const v = fx(name(kind));
      expect(v.kind).toBe(kind);
      for (const ok of [validateEvent(v), CodingEvent.safeParse(v).success, validateBody({ kind: v.kind, detail: v.detail }), CodingEventBody.safeParse({ kind: v.kind, detail: v.detail }).success]) expect(ok).toBe(true);
    });
  }
  test("a tool_end parses with and without the optional title, and rejects a title over 300 characters", () => {
    const base = fx("coding-event.tool-end").detail;
    const parse = (detail: unknown) => [validateBody({ kind: "tool_end", detail }), CodingEventBody.safeParse({ kind: "tool_end", detail }).success];
    expect(parse(base)).toEqual([true, true]);
    expect(parse({ ...base, title: "Run the tests" })).toEqual([true, true]);
    expect(parse({ ...base, title: "x".repeat(301) })).toEqual([false, false]);
  });
  test("a tool_start without a tool_call_id fails the typed detail", () => {
    const v = fx("coding-event.invalid-tool-start.invalid");
    expect(validateBody({ kind: v.kind, detail: v.detail })).toBe(false);
    expect(CodingEventBody.safeParse({ kind: v.kind, detail: v.detail }).success).toBe(false);
  });
  test("every stream kind carries id, provenance and clock stamp (principle 3)", () => {
    for (const kind of STREAM) { const v = fx(name(kind)); expect(v.id).toMatch(/^cevt-/); expect(v.provenance.length).toBeGreaterThan(0); expect(v.hlc).toMatch(/^\d+:\d+:/); }
  });
  test("the audit kinds still parse unchanged", () => {
    expect(CodingEvent.safeParse(fx("coding-event")).success).toBe(true);
  });
});

describe("coding session worker, model, effort and parent link", () => {
  const validate = ajv.compile(read("schemas/coding-session.schema.json"));
  test("a child session names its worker, model, effort and parent", () => {
    const v = fx("coding-session.child");
    expect(validate(v)).toBe(true);
    expect(CodingSession.safeParse(v).success).toBe(true);
  });
  test("workers are local, claude-code, codex and claude-api; none is required", () => {
    const s = read("schemas/coding-session.schema.json");
    expect(s.properties.worker.enum).toEqual(["local", "claude-code", "codex", "claude-api"]);
    for (const f of ["worker", "model", "effort", "parent"]) expect(s.required).not.toContain(f);
    expect(CodingSession.safeParse(fx("coding-session.minimal")).success).toBe(true);
  });
  test("an unknown worker is refused", () => {
    const v = fx("coding-session.invalid-worker.invalid");
    expect(validate(v)).toBe(false);
    expect(CodingSession.safeParse(v).success).toBe(false);
  });
});
