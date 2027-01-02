import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { SourceEvidence } from "../../gen/ts/source-evidence.js";

const FIXTURES = join(import.meta.dir, "..", "..", "fixtures", "source-evidence");
const load = (name: string) => JSON.parse(readFileSync(join(FIXTURES, name), "utf-8"));

describe("source_evidence v1 and v2", () => {
  test("accepts the valid v2 fixture and rejects every invalid range fixture", () => {
    const valid = load("valid-v2.json");
    expect(SourceEvidence.safeParse(valid).success).toBe(true);
    expect(SourceEvidence.parse(valid)).toEqual(valid);
    for (const name of readdirSync(FIXTURES).filter((file) => file.startsWith("invalid-v2-"))) {
      expect(SourceEvidence.safeParse(load(name)).success, name).toBe(false);
    }
  });

  test("keeps old v1 messages readable", () => {
    expect(SourceEvidence.safeParse(load("valid-v1.json")).success).toBe(true);
  });

  test("accepts a v2 room block, full or all null", () => {
    const full = SourceEvidence.parse(load("valid-v2-room.json"));
    expect((full as { room?: unknown }).room).toEqual({
      talk_share: 0.42,
      talk_through_wake: 1,
      directions_deg: [-62.5, 38],
      background_dbfs: -41.5,
    });
    const nulls = SourceEvidence.parse(load("valid-v2-room-nulls.json"));
    expect((nulls as { room?: unknown }).room).toEqual({
      talk_share: null,
      talk_through_wake: null,
      directions_deg: null,
      background_dbfs: null,
    });
  });

  test("rejects a room block on v1", () => {
    const { room } = load("valid-v2-room.json");
    expect(SourceEvidence.safeParse({ ...load("valid-v1.json"), room }).success).toBe(false);
  });
});
