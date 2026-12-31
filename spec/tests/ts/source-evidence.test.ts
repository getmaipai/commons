import { describe, expect, test } from "bun:test";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { SourceEvidenceSchema } from "../../gen/ts/source-evidence.js";

const FIXTURES = join(import.meta.dir, "..", "..", "fixtures", "source-evidence");
const load = (name: string) => JSON.parse(readFileSync(join(FIXTURES, name), "utf-8"));

describe("source_evidence v1 and v2", () => {
  test("accepts the valid v2 fixture and rejects every invalid range fixture", () => {
    expect(SourceEvidenceSchema.safeParse(load("valid-v2.json")).success).toBe(true);
    for (const name of readdirSync(FIXTURES).filter((file) => file.startsWith("invalid-v2-"))) {
      expect(SourceEvidenceSchema.safeParse(load(name)).success, name).toBe(false);
    }
  });

  test("keeps old v1 messages readable", () => {
    expect(SourceEvidenceSchema.safeParse(load("valid-v1.json")).success).toBe(true);
  });
});
