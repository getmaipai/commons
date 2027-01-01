// ACCT-SPEC-01: the linked-account and provider-preset records, each with fixtures that
// validate and .invalid fixtures that fail, in JSON Schema only (no gen/ts imports yet).
// A record field may never hold a secret: the app password or refresh token is a write-only
// secret held by Home, never on the wire or in the record.
import { describe, expect, test } from "bun:test";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "../..");
const read = (p: string) => JSON.parse(readFileSync(join(root, p), "utf8"));
const ajv = new Ajv2020({ strict: false });
addFormats(ajv);

const cases = [
  ["linked-account", ["linked-account", "linked-account.oauth"], ["linked-account.invalid-token.invalid", "linked-account.invalid-password.invalid", "linked-account.invalid-verb.invalid"]],
  ["provider-preset", ["provider-preset"], []],
] as const;

const validators = new Map<string, ReturnType<typeof ajv.compile>>();
const validatorFor = (name: string) => {
  let v = validators.get(name);
  if (!v) {
    v = ajv.compile(read(`schemas/${name}.schema.json`));
    validators.set(name, v);
  }
  return v;
};

describe("account records", () => {
  for (const [name, good, bad] of cases) {
    const validate = validatorFor(name);
    test(`${name}: valid fixtures pass, invalid ones fail`, () => {
      for (const f of good) expect(validate(read(`fixtures/records/${f}.example.json`)), f).toBe(true);
      for (const f of bad) expect(validate(read(`fixtures/records/${f}.example.json`)), f).toBe(false);
    });
  }

  test("no schema field name looks like a secret", () => {
    // Top-level record fields only; preset quirk flags (app_password_only and friends)
    // describe how the secret behaves, they never hold it.
    for (const name of ["linked-account", "provider-preset"]) {
      const schema = read(`schemas/${name}.schema.json`);
      for (const field of Object.keys(schema.properties)) {
        expect(field, `${name}.${field}`).not.toMatch(/secret|password|token|credential|refresh|api_?key/i);
      }
    }
  });

  test("adding a secret-shaped field to the valid example makes validation fail", () => {
    const validate = validatorFor("linked-account");
    const base = read("fixtures/records/linked-account.example.json");
    for (const field of ["secret", "password", "token", "refresh_token", "secret_encrypted", "api_key"]) {
      expect(validate({ ...base, [field]: "never on the wire" }), field).toBe(false);
    }
  });

  test("video read and write verbs validate, while an empty verbs list fails", () => {
    const validate = validatorFor("linked-account");
    const base = read("fixtures/records/linked-account.example.json");
    expect(validate({ ...base, verbs: ["video_read", "video_write"] })).toBe(true);
    expect(validate({ ...base, verbs: [] })).toBe(false);
  });
});
