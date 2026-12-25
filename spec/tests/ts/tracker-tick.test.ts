import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TrackerTick } from "../../gen/ts/tracker-tick.js";

const SPEC = join(import.meta.dir, "..", "..");
const tick = JSON.parse(readFileSync(join(SPEC, "fixtures/tracker-tick.example.json"), "utf-8"));
const without = (key: string) => { const copy = { ...tick }; delete copy[key]; return copy; };

describe("tracker-tick (who ticked a tracker row, and when)", () => {
  test("the fixture parses and carries id, provenance and clock", () => {
    const parsed = TrackerTick.safeParse(tick);
    expect(parsed.success).toBe(true);
    expect(TrackerTick.parse(JSON.parse(JSON.stringify(tick)))).toEqual(TrackerTick.parse(tick));
  });
  test("a tick without provenance or a clock stamp is rejected", () => {
    expect(TrackerTick.safeParse(without("provenance")).success).toBe(false);
    expect(TrackerTick.safeParse(without("clock")).success).toBe(false);
    expect(TrackerTick.safeParse({ ...tick, clock: { ...tick.clock, hlc: "nope" } }).success).toBe(false);
  });
  test("person_id is required and must be a person id", () => {
    expect(TrackerTick.safeParse(without("person_id")).success).toBe(false);
    expect(TrackerTick.safeParse({ ...tick, person_id: "sage" }).success).toBe(false);
  });
  test("row, column and value are required; an untick is another record with value false", () => {
    for (const key of ["row_id", "column_id", "value", "id"]) expect(TrackerTick.safeParse(without(key)).success).toBe(false);
    expect(TrackerTick.safeParse({ ...tick, id: "tick-9f8e7d6c", value: false }).success).toBe(true);
    expect(TrackerTick.safeParse({ ...tick, value: 3.5 }).success).toBe(true);
    expect(TrackerTick.safeParse({ ...tick, value: null }).success).toBe(false);
  });
  test("no unknown fields ride on a tick", () => {
    expect(TrackerTick.safeParse({ ...tick, extra: 1 }).success).toBe(false);
  });
});
