// STACK-MENU-SYNC-01: the Stack's admin screens are declared once in spec/stack/screens.json.
// This test checks the file against its schema. Home no longer mirrors this menu
// (SETTINGS-RD-05); the Stack's admin-ui adds its own drift test over the same file.
import { describe, expect, test } from "bun:test";
import Ajv2020 from "ajv/dist/2020.js";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SPEC = join(import.meta.dir, "..", "..");
const read = (...p: string[]) => JSON.parse(readFileSync(join(SPEC, ...p), "utf8"));
const schema = read("schemas", "stack-screens.schema.json");
const validate = new Ajv2020({ strict: false, allErrors: true }).compile(schema);
const file = read("stack", "screens.json") as { screens: { id: string; label: string; question: string; group: string; tab: string; kit: string | null }[] };

describe("stack screens", () => {
  test("the file conforms to its schema", () => {
    expect(validate(file), JSON.stringify(validate.errors)).toBe(true);
  });
  test("fixtures: valid-* accepted, invalid-* refused", () => {
    const names = readdirSync(join(SPEC, "fixtures", "stack-screens")).filter((n) => n.endsWith(".json"));
    expect(names.some((n) => n.startsWith("valid-")) && names.some((n) => n.startsWith("invalid-"))).toBe(true);
    for (const n of names) expect(validate(read("fixtures", "stack-screens", n)), n).toBe(n.startsWith("valid-"));
  });
  test("lists the twenty-three screens in menu order, ids unique", () => {
    expect(file.screens.map((s) => s.id)).toEqual(["overview", "activity", "health", "resources", "hardware", "storage", "models", "downloads", "styles", "modes", "browser", "drives", "connections", "notifications", "licences", "engines", "updates", "stack-version", "os-updates", "settings", "tools", "account", "helper"]);
    expect(new Set(file.screens.map((s) => s.id)).size).toBe(file.screens.length);
  });
  test("kit pages are named where they exist", () => {
    const kit = Object.fromEntries(file.screens.map((s) => [s.id, s.kit]));
    expect(kit).toMatchObject({ activity: "StackActivityPage", models: "StackModelsPage", downloads: "StackDownloadsPage", styles: "StackLorasPage", drives: "StackDrives", browser: "StackBrowserPage", licences: "StackLicences", health: "StackHealthPage", overview: null, helper: null });
  });
});
