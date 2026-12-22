import { describe, expect, test } from "bun:test";
import { PlateRecord } from "../../gen/ts/plate-record.js";
import plate from "../../fixtures/plate-record.example.json";

describe("plate-record (RECOG-06, Home rule I20)", () => {
  test("the fixture validates and carries id, provenance and hlc", () => {
    expect(PlateRecord.safeParse(plate).success).toBe(true);
  });
  test("plate text is normalized: no spaces, dashes or lower case", () => {
    for (const text of ["abc1234", "ABC 1234", "ABC-1234", "A", "ABCDEFGHIJK"]) expect(PlateRecord.safeParse({ ...plate, text }).success).toBe(false);
  });
  test("no picture, crop or face rides on a plate record", () => {
    for (const bad of [{ picture: "x" }, { crop: "x" }, { face: "x" }]) expect(PlateRecord.safeParse({ ...plate, ...bad }).success).toBe(false);
  });
  test("visits starts at one", () => {
    expect(PlateRecord.safeParse({ ...plate, visits: 0 }).success).toBe(false);
  });
});
