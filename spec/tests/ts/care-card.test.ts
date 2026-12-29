import { describe, expect, test } from "bun:test";
import { CareCard } from "../../gen/ts/care-card.js";

const base = { id: "card-abcdef12", entity_id: "ent-abcdef12", shared: false, source: "hub", created_at: "2026-12-28T00:00:00.000Z", updated_at: "2026-12-28T00:00:00.000Z", hlc: "1:0:abcdef" } as const;

describe("care card", () => {
  test("a card with only its required fields parses, private", () => {
    const card = CareCard.parse(base);
    expect(card.shared).toBe(false);
    expect(card.allergies).toEqual([]);
  });
  test("a contact needs a phone, and unknown fields are refused", () => {
    expect(CareCard.safeParse({ ...base, contacts: [{ name: "Iris" }] }).success).toBe(false);
    expect(CareCard.safeParse({ ...base, ssn: "x" }).success).toBe(false);
  });
});
