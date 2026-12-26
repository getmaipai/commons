import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ALLOWED_VIEW_IDS, checkAreas, type AreasFile, type RegistryKey } from "../../settings/areas-check.js";

const root = join(import.meta.dir, "../..");
const file = JSON.parse(readFileSync(join(root, "settings/areas.json"), "utf8")) as AreasFile;
const registry = JSON.parse(readFileSync(join(root, "settings/keys.json"), "utf8")) as RegistryKey[];
const section = (id: string) => file.areas[0]!.sections.find((s) => s.id === id)!;
const page = (sectionId: string, pageId: string) => section(sectionId).pages?.find((p) => p.id === pageId);

test("Connected accounts remains an adult-only Account page with its registered view", () => {
  expect(ALLOWED_VIEW_IDS).toContain("account.connected_accounts");
  expect(page("account", "connected-accounts")).toMatchObject({
    view: "account.connected_accounts",
    bands: ["adult"],
  });
});

test("the Connections section places account clients once on Mail and calendar", () => {
  const matches = file.areas.flatMap((a) => a.sections.flatMap((s) => (s.pages ?? []).flatMap((p) =>
    (p.cards ?? []).filter((c) => c.group === "household.account_clients").map((c) => ({ section: s.id, page: p.id, card: c })),
  )));
  expect(matches).toHaveLength(1);
  expect(matches[0]).toMatchObject({ section: "connections", page: "mail-calendar", card: { label: "Mail and calendar sign-in", scope: "household" } });
  expect(checkAreas(file, registry)).toEqual([]);
});
