import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { ALLOWED_VIEW_IDS, CENTRAL_AREA_IDS, RESERVED_AREA_IDS, PAGE_COUNT_ENFORCED, SETTINGS_CAP_ENFORCED, checkAreas, lintManifestSettings, type AreasFile, type RegistryKey } from "../../settings/areas-check.js";

const ROOT = join(import.meta.dir, "..", "..");
const file = JSON.parse(readFileSync(join(ROOT, "settings/areas.json"), "utf8")) as AreasFile;
const registry = JSON.parse(readFileSync(join(ROOT, "settings/keys.json"), "utf8")) as RegistryKey[];
const schema = JSON.parse(readFileSync(join(ROOT, "schemas/settings-area.schema.json"), "utf8"));
const ajv = new Ajv2020({ strict: false, allErrors: true }); addFormats(ajv); const validate = ajv.compile(schema);
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const area = () => file.areas[0]!;
const section = (f: AreasFile, id: string) => f.areas[0]!.sections.find((s) => s.id === id)!;
const groups = (s: AreasFile["areas"][number]["sections"][number]) => [
  ...(s.cards ?? []).flatMap((c) => c.groups ?? (c.group ? [c.group] : [])),
  ...(s.pages ?? []).flatMap((p) => (p.cards ?? []).flatMap((c) => c.groups ?? (c.group ? [c.group] : []))),
];

describe("the ten-page Settings menu", () => {
  test("keeps its guest-openable area and places every section once", () => {
    expect(file.areas.map((a) => a.id)).toEqual(["settings"]);
    expect(area().audience.min_role).toBe("guest");
    expect(area().sections.map((s) => s.id)).toEqual(["account", "look", "assistant", "notifications", "privacy-memory", "people-safety", "ai-media", "devices", "connections", "system"]);
    const placed = area().groups.flatMap((g) => g.sections);
    expect(placed.toSorted()).toEqual(area().sections.map((s) => s.id).toSorted());
    expect(new Set(placed).size).toBe(placed.length);
    expect(area().groups.map((g) => g.label)).toEqual(["You", "Home"]);
    expect(CENTRAL_AREA_IDS).toEqual(["settings"]);
    expect(RESERVED_AREA_IDS).toEqual(expect.arrayContaining(["home", "account", "chat", "settings"]));
    expect(lintManifestSettings({ id: "music", contributes: { settings_area: { ...area(), id: "settings" } } }).join(" ")).toMatch(/reserved/);
    expect(PAGE_COUNT_ENFORCED).toBe(true);
    expect(SETTINGS_CAP_ENFORCED).toBe(false);
  });

  test("schema and checker accept the decided menu", () => {
    for (const a of file.areas) expect(validate(a), JSON.stringify(validate.errors)).toBe(true);
    expect(checkAreas(file, registry)).toEqual([]);
  });

  test("role, band and needs gates stay on their intended pages and cards", () => {
    expect(section(file, "account").pages?.find((p) => p.id === "connected-accounts")).toMatchObject({ bands: ["adult"] });
    expect(section(file, "account").pages?.find((p) => p.id === "coding")).toMatchObject({ min_role: "child", needs: ["coding.allowed_for_me"] });
    expect(section(file, "assistant").pages?.find((p) => p.id === "robot")).toMatchObject({ bands: ["adult"], needs: ["robot.paired", "robots.enabled"] });
    expect(section(file, "assistant").pages?.find((p) => p.id === "skills")?.bands).toEqual(["teen", "adult"]);
    expect(section(file, "assistant").pages?.find((p) => p.id === "this-device")).toMatchObject({ min_role: "adult", needs: ["wakeword.assets"] });
    expect(section(file, "privacy-memory").pages?.find((p) => p.id === "advanced")).toMatchObject({ min_role: "admin" });
    expect(section(file, "people-safety").pages?.every((p) => p.min_role === "admin")).toBe(true);
    expect(section(file, "ai-media").pages?.every((p) => p.min_role === "admin")).toBe(true);
    expect(section(file, "system").pages?.every((p) => p.min_role === "admin")).toBe(true);
    expect(section(file, "devices").detail).toMatchObject({ param: "id", view: "home.devices_admin", tabs: [{ id: "overview" }, { id: "behaviour" }, { id: "access" }] });
  });

  test("every registry group is placed once or explicitly parked", () => {
    const count = new Map<string, number>();
    for (const s of area().sections) for (const g of groups(s)) {
      const card = [...(s.cards ?? []), ...(s.pages ?? []).flatMap((p) => p.cards ?? [])].find((c) => (c.groups ?? [c.group]).includes(g));
      const k = `${card?.scope}:${g}`; count.set(k, (count.get(k) ?? 0) + 1);
    }
    for (const card of file.device_cards) { const k = `${card.scope}:${card.group}`; count.set(k, (count.get(k) ?? 0) + 1); }
    const parked = new Set(file.not_placed.map((n) => `${n.scope}:${n.group}`));
    for (const k of new Set(registry.map((r) => `${r.scope}:${r.lives_in}`))) expect((count.get(k) ?? 0) + Number(parked.has(k)), k).toBe(1);
  });

  test("checker rejects unknown views, broad audiences, misplaced keys and missing gates", () => {
    const unknown = clone(file); section(unknown, "ai-media").pages![0]!.view = "home.not_a_view";
    expect(checkAreas(unknown, registry).join(" ")).toMatch(/unknown view/);
    const broad = clone(file); section(broad, "people-safety").pages!.find((p) => p.id === "children")!.min_role = "guest";
    expect(checkAreas(broad, registry).join(" ")).toMatch(/broader than its page min_role/);
    const ungated = clone(file); delete section(ungated, "people-safety").min_role;
    expect(checkAreas(ungated, registry).join(" ")).toMatch(/household section must have min_role/);
    const wrongScope = clone(file); section(wrongScope, "people-safety").scope = "person";
    expect(checkAreas(wrongScope, registry).join(" ")).toMatch(/disagrees with section scope/);
  });

  test("household and person cards stay within their section scope", () => {
    for (const s of area().sections) for (const card of [...(s.cards ?? []), ...(s.pages ?? []).flatMap((p) => p.cards ?? [])]) {
      if (card.scope) expect(card.scope === "device" || card.scope === s.scope, `${s.id}/${card.group}`).toBe(true);
    }
  });
});
