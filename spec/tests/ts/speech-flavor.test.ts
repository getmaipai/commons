import { describe, expect, test } from "bun:test";
import { PackageManifest } from "../../gen/ts/manifest.js";
import vocab from "../../vocab/speech-flavors.json";

const BASE = {
  id: "test-companion", version: "0.1.0", kind: "companion", category: "Info", display: "Test Companion", description: "A test companion.",
  author: "MaiPai", license: "AGPL-3.0", platforms: ["home"], min_role: "child", consequential: false, offline: "full", min_app: "0.1.0", tier: 0, incognito: "unaffected",
  companion: { display_name: "Pip", formality: "casual", complexity: "simple", engagement: "balanced", filler_density: "none" },
} as const;
const withFlavor = (v: unknown) => ({ ...BASE, companion: { ...BASE.companion, speech_flavor: v } });

describe("COMP-19 speech_flavor", () => {
  test("every vocab value parses and the field is optional", () => {
    const keys = Object.keys(vocab.flavors);
    expect(keys.length).toBe(8);
    for (const k of keys) expect(PackageManifest.parse(withFlavor(k)).companion?.speech_flavor).toBe(k);
    expect(PackageManifest.parse(BASE).companion?.speech_flavor).toBeUndefined();
    expect(keys).toContain(vocab.default);
  });
  test("free text and unknown words are rejected", () => {
    expect(PackageManifest.safeParse(withFlavor("talks like a pirate")).success).toBe(false);
    expect(PackageManifest.safeParse(withFlavor("")).success).toBe(false);
    expect(PackageManifest.safeParse(withFlavor(7)).success).toBe(false);
  });
});
