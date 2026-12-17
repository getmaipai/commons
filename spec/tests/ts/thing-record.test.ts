import { describe, expect, test } from "bun:test";
import { ThingRecord } from "../../gen/ts/thing-record.js";
import { LogoRecord } from "../../gen/ts/logo-record.js";
import thing from "../../fixtures/thing-record.example.json";
import logo from "../../fixtures/logo-record.example.json";

describe("thing-record", () => {
  test("thing and logo fixtures validate and carry id, provenance and hlc", () => {
    expect(ThingRecord.safeParse(thing).success).toBe(true);
    expect(LogoRecord.safeParse(logo).success).toBe(true);
    for (const r of [thing, logo]) expect([typeof r.id, typeof r.provenance, typeof r.hlc]).toEqual(["string", "object", "string"]);
  });
  test("a record that carries a picture or a person is rejected (rule I2)", () => {
    for (const bad of [{ picture: "x" }, { image: "x" }, { crop: "x" }, { person_id: "person-abc123" }, { person: "Sam" }]) {
      expect(ThingRecord.safeParse({ ...thing, ...bad }).success).toBe(false);
      expect(LogoRecord.safeParse({ ...logo, ...bad }).success).toBe(false);
    }
  });
});
