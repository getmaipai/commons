import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const SPEC = join(import.meta.dir, "..", "..");
const read = (path: string) => JSON.parse(readFileSync(join(SPEC, path), "utf-8"));
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const validate = ajv.compile(read("schemas/voice-tone.schema.json"));
const vocab = read("vocab/voice-tone.json") as string[];
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

describe("voice tone", () => {
  test("the vocabulary is the closed list", () => {
    expect(vocab).toEqual(["whisper", "laugh", "raised_voice", "crying", "sigh"]);
  });
  test("the fixture validates", () => {
    expect(validate(read("fixtures/records/voice-tone.example.json"))).toBe(true);
  });
  test("an unknown cue is rejected", () => {
    const bad = clone(read("fixtures/records/voice-tone.example.json"));
    bad.cues[0].cue = "angry";
    expect(validate(bad)).toBe(false);
  });
  test("an unknown effort and an extra field are rejected", () => {
    const a = clone(read("fixtures/records/voice-tone.example.json"));
    a.effort = "shouting";
    expect(validate(a)).toBe(false);
    const b = clone(read("fixtures/records/voice-tone.example.json"));
    b.person_id = "p1";
    expect(validate(b)).toBe(false);
  });
  test("a score outside 0..1 is rejected", () => {
    const bad = clone(read("fixtures/records/voice-tone.example.json"));
    bad.cues[0].score = 1.5;
    expect(validate(bad)).toBe(false);
  });
});
