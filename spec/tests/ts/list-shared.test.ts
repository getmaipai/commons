import { describe, expect, test } from "bun:test";
import { List } from "../../gen/ts/list.js";
import { validateList } from "../../records/ts/validate.js";

const base = { id: "list-abcdef12", scope: "person", person: "person-owner001", kind: "custom", title: "Gifts", items: [], source: "hub", created_at: "2026-12-28T00:00:00.000Z", updated_at: "2026-12-28T00:00:00.000Z", hlc: "1:0:abcdef" } as const;

describe("list shared_with", () => {
  test("a person's custom list may name others", () => {
    expect(validateList(List.parse({ ...base, shared_with: ["person-other001"] }))).toEqual([]);
  });
  test("a household list, and naming the owner, are refused", () => {
    expect(validateList(List.parse({ ...base, scope: "household", person: null, shared_with: ["person-other001"] }))).toHaveLength(1);
    expect(validateList(List.parse({ ...base, shared_with: ["person-owner001"] }))).toHaveLength(1);
  });
});
