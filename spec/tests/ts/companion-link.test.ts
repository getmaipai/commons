import { expect, test } from "bun:test";
import { CompanionLink } from "../../gen/ts/companion-link";

const base = { id: "hc-link-bmo-a1b2c3", person_id: "person-abc123", synth_id: "bmo", overrides: {}, provenance: "home:link", created_at: "2026-12-22T00:00:00.000Z", updated_at: "2026-12-22T00:00:00.000Z", hlc: "x" };

test("a link with no overrides is valid", () => { expect(CompanionLink.safeParse(base).success).toBe(true); });
test("sparse overrides validate", () => {
  expect(CompanionLink.safeParse({ ...base, overrides: { persona: { display_name: "Bee" }, voice: { voice_id: "v1" }, look: { own: true } } }).success).toBe(true);
});
test("an unknown override key or a bad person id is refused", () => {
  expect(CompanionLink.safeParse({ ...base, overrides: { audience: "all" } }).success).toBe(false);
  expect(CompanionLink.safeParse({ ...base, person_id: "bob" }).success).toBe(false);
  expect(CompanionLink.safeParse({ ...base, overrides: { persona: { audience: "all" } } }).success).toBe(false);
});
