import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ALLOWED_VIEW_IDS, checkAreas, type AreasFile, type RegistryKey } from "../../settings/areas-check.js";

const root = join(import.meta.dir, "../..");
const file = JSON.parse(readFileSync(join(root, "settings/areas.json"), "utf8")) as AreasFile;
const registry = JSON.parse(readFileSync(join(root, "settings/keys.json"), "utf8")) as RegistryKey[];
const page = (id: string) => file.areas[0]!.sections.find((s) => s.id === id)!;

test("the stub fails until the Connected accounts tab exists", () => {
  expect(ALLOWED_VIEW_IDS).toContain("account.connected_accounts");
  expect(checkAreas(file, registry)).toEqual([]);
  expect(page("profile").tabs?.find((t) => t.id === "accounts")).toBeDefined();
});

test("the profile accounts tab declares its view and bands", () => {
  const tabs = page("profile").tabs ?? [];
  const accounts = tabs.find((t) => t.id === "accounts");
  expect(accounts?.view).toBe("account.connected_accounts");
  expect(accounts?.bands).toEqual(["adult"]);
  // Tabs are drawn in order: accounts comes after the profile tab.
  expect(tabs.map((t) => t.id)).toEqual(["profile", "accounts"]);
});

test("the apps section has one account clients card in the integrations tab", () => {
  const cards = (page("apps").cards ?? []).filter((c) => c.group === "household.account_clients");
  expect(cards).toHaveLength(1);
  expect(cards[0]).toMatchObject({ label: "Mail and calendar sign-in", scope: "household", tab: "integrations" });
});

test("checkAreas still returns no errors", () => {
  expect(checkAreas(file, registry)).toEqual([]);
});
