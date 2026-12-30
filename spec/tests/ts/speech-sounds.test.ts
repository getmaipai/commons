// SPEECH-STYLE-01: the master list of speech sounds, the optional `speech_style` on the companion manifest and the per-companion key families.
import { describe, expect, test } from "bun:test";
import { PackageManifest } from "../../gen/ts/manifest.js";
import { SettingsKey } from "../../gen/ts/settings-key.js";
import {
  SPEECH_RATES,
  SPEECH_SOUNDS,
  checkSpeechStyle,
  companionKeyFamilies,
  companionSettingKey,
  soundById,
} from "../../voice/ts/speechSounds.js";

const BASE = {
  id: "valley-test",
  version: "0.1.0",
  kind: "companion",
  category: "Info",
  display: "Valley Test",
  description: "A test companion.",
  author: "MaiPai",
  license: "AGPL-3.0",
  platforms: ["home"],
  min_role: "child",
  consequential: false,
  min_app: "0.1.0",
  tier: 0,
  incognito: "unaffected",
  offline: "full",
  companion: { display_name: "Pip", formality: "casual", complexity: "simple", engagement: "balanced", filler_density: "none" },
} as const;

describe("the master list", () => {
  test("every entry has the fields the design names and a unique id", () => {
    const ids = new Set<string>();
    for (const sound of SPEECH_SOUNDS) {
      expect(sound.id).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(ids.has(sound.id)).toBe(false);
      ids.add(sound.id);
      expect(["filler", "interjection", "tag"]).toContain(sound.kind);
      expect(sound.text.length).toBeGreaterThan(0);
      expect(sound.where.length).toBeGreaterThan(0);
      expect(sound.on.length).toBeGreaterThan(0);
      expect(sound.floor).toBe("reviewed");
      // Which voices say an entry badly lives on the voice's own catalog record (says_badly), never here.
      expect(Object.keys(sound)).not.toContain("says_badly");
    }
  });

  test("fillers sit at the start or inline, interjections before or after, tags are the six the engine honors", () => {
    for (const sound of SPEECH_SOUNDS) {
      if (sound.kind === "filler") for (const place of sound.where) expect(["start", "inline"]).toContain(place);
      if (sound.kind === "interjection") for (const place of sound.where) expect(["before", "after"]).toContain(place);
      if (sound.kind === "tag") for (const place of sound.where) expect(["before", "after"]).toContain(place);
    }
    const tags = SPEECH_SOUNDS.filter((s) => s.kind === "tag").map((s) => s.text).sort();
    expect(tags).toEqual(["chuckle", "clear throat", "cough", "gasp", "laugh", "sigh"]);
  });

  test("the design's examples are all present", () => {
    for (const id of ["like", "um", "uh", "you-know", "well", "hmm", "no-way", "get-out", "oh-my-gosh", "seriously", "totally", "whoa", "laugh", "sigh"]) {
      expect(soundById(id)).toBeDefined();
    }
  });

  test("no entry holds a digit, a link or a bracket (a protected span is never spoken as a sound)", () => {
    for (const sound of SPEECH_SOUNDS) expect(sound.text).not.toMatch(/[\d\[\]@:/]/);
  });
});

describe("speech_style on the companion manifest", () => {
  test("a missing style changes nothing: the manifest is valid and carries no style", () => {
    const parsed = PackageManifest.parse(BASE);
    expect(parsed.companion?.speech_style).toBeUndefined();
  });

  test("a style with a rate, weighted ids and a custom filler parses", () => {
    const parsed = PackageManifest.parse({
      ...BASE,
      companion: {
        ...BASE.companion,
        speech_style: {
          rate: "lively",
          sounds: [{ id: "like", weight: 6 }, { id: "no-way", weight: 2 }, { id: "laugh", weight: 1 }],
          custom: [{ id: "custom-so-yeah", kind: "filler", text: "so yeah,", where: ["inline"] }],
        },
      },
    });
    expect(parsed.companion?.speech_style?.rate).toBe("lively");
  });

  test("each rate is accepted and an unknown rate is refused", () => {
    for (const rate of SPEECH_RATES) {
      expect(PackageManifest.safeParse({ ...BASE, companion: { ...BASE.companion, speech_style: { rate } } }).success).toBe(true);
    }
    expect(PackageManifest.safeParse({ ...BASE, companion: { ...BASE.companion, speech_style: { rate: "frantic" } } }).success).toBe(false);
  });

  test("more than sixteen sounds, a zero weight and an unknown field are refused", () => {
    const many = Array.from({ length: 17 }, (_, i) => ({ id: `s${i}`, weight: 1 }));
    expect(PackageManifest.safeParse({ ...BASE, companion: { ...BASE.companion, speech_style: { rate: "light", sounds: many } } }).success).toBe(false);
    expect(PackageManifest.safeParse({ ...BASE, companion: { ...BASE.companion, speech_style: { rate: "light", sounds: [{ id: "um", weight: 0 }] } } }).success).toBe(false);
    expect(PackageManifest.safeParse({ ...BASE, companion: { ...BASE.companion, speech_style: { rate: "light", extra: 1 } } }).success).toBe(false);
  });

  test("a custom entry can never be a tag", () => {
    const custom = [{ id: "custom-laugh", kind: "tag", text: "laugh", where: ["after"] }];
    expect(PackageManifest.safeParse({ ...BASE, companion: { ...BASE.companion, speech_style: { rate: "light", custom } } }).success).toBe(false);
  });

  test("checkSpeechStyle names an unknown id, a duplicate and a custom id that shadows the master list", () => {
    expect(checkSpeechStyle({ rate: "light", sounds: [{ id: "um", weight: 1 }] })).toEqual([]);
    expect(checkSpeechStyle({ rate: "light", sounds: [{ id: "nope", weight: 1 }] })[0]).toMatch(/nope/);
    expect(checkSpeechStyle({ rate: "light", sounds: [{ id: "um", weight: 1 }, { id: "um", weight: 2 }] })[0]).toMatch(/um/);
    expect(checkSpeechStyle({ rate: "light", custom: [{ id: "um", kind: "filler", text: "umm,", where: ["inline"] }] })[0]).toMatch(/um/);
  });
});

describe("the per-companion key families", () => {
  test("the voice, speech rate and language families are declared by the spec", () => {
    const families = companionKeyFamilies().map((f) => f.family).sort();
    expect(families).toEqual(["companion.language", "companion.speech_rate", "companion.voice"]);
  });

  test("a family renders a valid settings key for a companion id (a hyphen becomes an underscore)", () => {
    const voice = companionSettingKey("companion.voice", "lively-child", "Pip");
    expect(voice.key).toBe("companion.voice.lively_child");
    const rate = companionSettingKey("companion.speech_rate", "lively-child", "Pip");
    expect(rate.key).toBe("companion.speech_rate.lively_child");
    expect(rate.default).toBe("default");
    expect(rate.range).toEqual({ options: ["default", ...SPEECH_RATES] });
    expect(() => SettingsKey.parse(rate)).not.toThrow();
    expect(() => SettingsKey.parse(voice)).not.toThrow();
    expect(rate.copy?.options?.lively).toBeTruthy();
  });
});
