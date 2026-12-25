// Discretion design phase 1: the topic list, the 82 judge scenarios, the verdict, the log entry and the
// memory-record label fields are declared once here and validate against their schemas.
import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const SPEC = join(import.meta.dir, "..", "..");
const read = (...p: string[]) => JSON.parse(readFileSync(join(SPEC, ...p), "utf8"));
const ajv = new Ajv2020({ strict: false });
addFormats(ajv);
for (const f of readdirSync(join(SPEC, "schemas")).filter((n) => n.startsWith("discretion-"))) ajv.addSchema(read("schemas", f));
const id = (n: string) => `https://getmaipai.github.io/shared/spec/schemas/${n}.schema.json`;
const check = (n: string, data: unknown) => ajv.getSchema(id(n))!(data);

describe("discretion data", () => {
  const topics = read("discretion", "topics.json");
  const scen = read("discretion", "scenarios.json");
  test("topic list validates, ids unique, three defaults present", () => {
    expect(check("discretion-topics", topics)).toBe(true);
    const ids = topics.topics.map((t: { id: string }) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(topics.topics.length).toBe(55);
    for (const d of ["discretion", "judge", "never_keep"]) expect(topics.topics.some((t: { default: string }) => t.default === d)).toBe(true);
  });
  test("82 scenarios validate; every topic exists; every verdict class is covered", () => {
    expect(check("discretion-scenarios", scen)).toBe(true);
    expect(scen.scenarios.length).toBe(82);
    const ids = new Set(topics.topics.map((t: { id: string }) => t.id));
    for (const s of scen.scenarios) expect(ids.has(s.topic), s.id).toBe(true);
    for (const v of ["say", "ask_private", "hold", "decline", "never_say"]) expect(scen.scenarios.some((s: { expected: string }) => s.expected === v)).toBe(true);
  });
  test("verdict: a valid one passes, an extra field (a judge that speaks) fails", () => {
    expect(check("discretion-verdict", read("fixtures", "discretion", "valid-verdict.json"))).toBe(true);
    expect(check("discretion-verdict", read("fixtures", "discretion", "invalid-verdict-extra.json"))).toBe(false);
  });
  test("log entry validates and an unknown owner shape fails", () => {
    const e = read("fixtures", "discretion", "valid-log-entry.json");
    expect(check("discretion-log-entry", e)).toBe(true);
    expect(check("discretion-log-entry", { ...e, owner: "someone" })).toBe(false);
  });
  test("memory-record carries the optional label fields", () => {
    const props = read("schemas", "memory-record.schema.json").properties;
    for (const k of ["discretion", "discretion_topics", "source_kind", "discretion_owner", "audience", "subjects", "release_at", "fades_at", "label_source"]) expect(props[k], k).toBeDefined();
    expect(read("schemas", "memory-record.schema.json").required).not.toContain("discretion");
  });
});
