import { describe, expect, test } from "bun:test";
import { CareConsent } from "../../gen/ts/care-consent.js";
import { validateCareConsent } from "../../records/ts/validate.js";
import consent from "../../fixtures/care-consent.example.json";

describe("care-consent", () => {
  test("the example fixture validates and carries no cross-field problems", () => {
    const parsed = CareConsent.parse(consent);
    expect(parsed.id).toBe("consent-abc123");
    expect(parsed.scenario).toBe("posture");
    expect(parsed.carers).toContain("person-marlow000");
    expect(validateCareConsent(parsed)).toEqual([]);
  });

  test("an entry with an unknown extra field is rejected", () => {
    expect(CareConsent.safeParse({ ...consent, seen_by: "source-porch-still" }).success).toBe(false);
  });

  test("an entry with no carer is rejected", () => {
    expect(CareConsent.safeParse({ ...consent, carers: [] }).success).toBe(false);
  });

  test("a withdrawal before the yes is caught by the cross-field rule", () => {
    const parsed = CareConsent.parse({ ...consent, withdrawn_at: "2026-11-27T18:00:00Z" });
    expect(validateCareConsent(parsed).length).toBeGreaterThan(0);
  });
});