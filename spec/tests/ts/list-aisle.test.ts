import { describe, expect, test } from "bun:test";
import { List } from "../../gen/ts/list.js";

const base = { id: "list-abcdef12", scope: "household", person: null, kind: "shopping", title: "Shopping", source: "hub", created_at: "2026-12-29T00:00:00.000Z", updated_at: "2026-12-29T00:00:00.000Z", hlc: "1:0:abcdef" } as const;
const item = { id: "item-abcdef12", text: "milk", done: false, created_at: "2026-12-29T00:00:00.000Z" } as const;

describe("list item aisle", () => {
  test("an item may carry an aisle and who set it", () => {
    expect(List.parse({ ...base, items: [{ ...item, aisle: "dairy_eggs", aisle_by: "model" }] }).items[0]!.aisle).toBe("dairy_eggs");
    expect(List.parse({ ...base, items: [item] }).items[0]!.aisle ?? null).toBeNull();
  });
  test("an unknown aisle is refused", () => {
    expect(List.safeParse({ ...base, items: [{ ...item, aisle: "garage" }] }).success).toBe(false);
  });
});
