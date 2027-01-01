// SHB-01 (Home docs/design/smart-home-bots-and-cameras-2026-12-31.md): a bot holds its own smart home permissions,
// cameras carry an area, and a camera alert rule can cover areas, trigger on entry, belong to a person and be spoken by chosen bots.
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..", "..");
const keys = JSON.parse(readFileSync(join(root, "settings", "keys.json"), "utf8")) as Array<Record<string, unknown>>;
const rule = JSON.parse(readFileSync(join(root, "schemas", "camera-alert-rule.schema.json"), "utf8"));
const key = (name: string) => keys.find((entry) => entry.key === name);

describe("SHB-01 device house keys", () => {
  test.each(["device.house.see", "device.house.control"])("%s is a device-scoped list that starts empty", (name) => {
    const entry = key(name);
    expect(entry?.scope).toBe("device");
    expect(entry?.default).toBe("");
    expect(entry?.secret).toBe(false);
    expect(entry?.honoured_by).toEqual(["home"]);
  });
  test("unlock by voice is off by default and its code is a secret", () => {
    expect(key("device.house.unlock_by_voice")?.scope).toBe("device");
    expect(key("device.house.unlock_by_voice")?.default).toBe(false);
    expect(key("device.house.unlock_code")?.scope).toBe("device");
    expect(key("device.house.unlock_code")?.secret).toBe(true);
  });
});

describe("SHB-01 camera alert rule fields", () => {
  const props = rule.properties as Record<string, any>;
  test("the new fields are optional, so stored rules stay valid", () => {
    for (const name of ["areas", "trigger", "owner", "rearm_seconds", "speak_on"]) {
      expect(props[name]).toBeDefined();
      expect(rule.required).not.toContain(name);
    }
  });
  test("trigger is entered or present", () => expect(props.trigger.enum).toEqual(["entered", "present"]));
  test("rearm is between one minute and one hour, ten minutes by default", () => {
    expect(props.rearm_seconds.minimum).toBe(60);
    expect(props.rearm_seconds.maximum).toBe(3600);
    expect(props.rearm_seconds.default).toBe(600);
  });
  test("owner is a person id and speak_on lists device ids", () => {
    expect(props.owner.pattern).toBe("^person-[a-z0-9-]+$");
    expect(props.speak_on.type).toBe("array");
    expect(props.areas.type).toBe("array");
  });
  test("the cooldown scope gains area", () => expect(props.cooldown.properties.scope.enum).toContain("area"));
});
