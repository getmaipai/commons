import { describe, expect, test } from "bun:test";
import Ajv2020 from "ajv/dist/2020.js";
import manifest from "../../schemas/manifest.schema.json";
import { CompanionPresence } from "../../gen/ts/companion-presence.js";
import example from "../../fixtures/companion-presence.example.json";
import vocab from "../../vocab/attention-modes.json";

const DEFAULT_PRESENCE = vocab.default_presence;

describe("companion-presence", () => {
  test("the block validates and the defaults are Company, normal, rare, readily", () => {
    expect(CompanionPresence.safeParse(example).success).toBe(true);
    expect(CompanionPresence.safeParse(DEFAULT_PRESENCE).success).toBe(true);
    expect(DEFAULT_PRESENCE).toEqual({ attention: { mode: "company", pace: "normal" }, remarks: "rare", helps: "readily" });
    expect(CompanionPresence.safeParse({ ...example, remarks: "often" }).success).toBe(false);
    expect(CompanionPresence.safeParse({ ...example, camera: true }).success).toBe(false);
  });
  test("a persona with no block still validates: presence is optional in the manifest companion block", () => {
    const companion = (manifest as any).$defs.persona;
    expect(companion.properties.presence).toBeDefined();
    expect(companion.required ?? []).not.toContain("presence");
    expect(Ajv2020).toBeDefined();
  });
});
