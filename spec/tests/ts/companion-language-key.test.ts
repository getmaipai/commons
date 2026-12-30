import { expect, test } from "bun:test";
import { SettingsKey } from "../../gen/ts/settings-key.js";
import { companionSettingKey } from "../../voice/ts/speechSounds.js";

test("a companion's Language key is a person's own, Auto by default, from a closed list", () => {
  const key = SettingsKey.parse(companionSettingKey("companion.language", "lively-adult", "Nova"));
  expect(key.key).toBe("companion.language.lively_adult");
  expect(key.scope).toBe("person");
  expect(key.default).toBe("auto");
  expect(key.label).toBe("Language");
  expect(key.range?.options).toContain("es");
});
