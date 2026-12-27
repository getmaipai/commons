import { describe, expect, test } from "bun:test";
import areas from "../../settings/areas.json";
import keys from "../../settings/keys.json";
import { checkAreas, type AreasFile } from "../../settings/areas-check.js";

// SETTINGS-RD-08: a detail page may open from another detail page (`parent`).
describe("settings sub-pages", () => {
  const withPage = (patch: Record<string, unknown>) => {
    const file = structuredClone(areas) as unknown as AreasFile;
    const section = (file.areas[0]!.sections as { id: string; pages?: Record<string, unknown>[] }[]).find((s) => s.id === "system")!;
    Object.assign(section.pages!.find((p) => p.id === "storage-advanced")!, patch);
    return checkAreas(file, keys as never);
  };

  test("the committed areas conform", () => expect(withPage({})).toEqual([]));
  test("an unknown parent is refused", () => expect(withPage({ parent: "nowhere" }).join()).toContain('unknown parent page "nowhere"'));
  test("a page that is its own parent is refused", () => expect(withPage({ parent: "storage-advanced" }).join()).toContain("parent pages loop"));
  test("a page broader than its parent is refused", () => expect(withPage({ min_role: "adult" }).join()).toContain("broader than its parent page"));
});
