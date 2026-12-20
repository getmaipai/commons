import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const SPEC = join(import.meta.dir, "..", "..");
const read = (path: string) => JSON.parse(readFileSync(join(SPEC, path), "utf-8"));
const ajv = new Ajv2020({ strict: false, allErrors: true });
addFormats(ajv);
const validate = ajv.compile(read("schemas/face-attributes.schema.json"));
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));
const fixture = () => clone(read("fixtures/records/face-attributes.example.json"));

describe("face attributes", () => {
  test("the fixture validates", () => {
    expect(validate(fixture())).toBe(true);
  });
  test("a face with a person_id field is rejected", () => {
    const bad = fixture();
    bad.faces[0].person_id = "p1";
    expect(validate(bad)).toBe(false);
  });
  test("an unknown race or expression label is rejected", () => {
    const a = fixture();
    a.faces[0].race = { label: "martian", confidence: 0.9 };
    expect(validate(a)).toBe(false);
    const b = fixture();
    b.faces[0].expression = { label: "happy", confidence: 0.9, valence: 0.5, arousal: 0.2 };
    expect(validate(b)).toBe(false);
  });
  test("small faces may carry null attributes", () => {
    const f = fixture();
    f.faces.push({ box: [1, 2, 20, 20], face_px: 20, quality: "small", age: null, gender: null, race: null, expression: null });
    expect(validate(f)).toBe(true);
  });
  test("a confidence above 1 is rejected", () => {
    const bad = fixture();
    bad.faces[0].gender = { label: "man", confidence: 2 };
    expect(validate(bad)).toBe(false);
  });
});
