// PREP-29: the work-status read shape, its step shape, and the coding session's goal, plan and tests stamp, each with a
// fixture that validates and one that fails, in JSON Schema and in the generated Zod model.
import { describe, expect, test } from "bun:test";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CodingSession } from "../../gen/ts/coding-session.js";
import { WorkStatus } from "../../gen/ts/work-status.js";
import { WorkStatusStep } from "../../gen/ts/work-status-step.js";

const root = join(import.meta.dir, "../..");
const read = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8"));
const ajv = new Ajv2020({ strict: false });
addFormats(ajv);

const cases = [
  ["work-status", WorkStatus, ["work-status", "work-status.quiet"], ["work-status.invalid-state.invalid"]],
  ["work-status-step", WorkStatusStep, ["work-status-step"], ["work-status-step.invalid-state.invalid"]],
  ["coding-session", CodingSession, ["coding-session.plan", "coding-session.minimal"], ["coding-session.invalid-plan-state.invalid"]],
] as const;

describe("work status records", () => {
  for (const [name, model, good, bad] of cases) {
    const validate = ajv.compile(read(`schemas/${name}.schema.json`));
    for (const [files, ok] of [[good, true], [bad, false]] as const) {
      for (const file of files) {
        test(`${file} ${ok ? "validates" : "fails"}`, () => {
          const value = read(`fixtures/records/${file}.example.json`);
          expect(validate(value)).toBe(ok);
          expect(model.safeParse(value).success).toBe(ok);
        });
      }
    }
  }
});
