import { describe, expect, test } from "bun:test";
import { BiometricPrint } from "../../gen/ts/biometric-print.js";
import face from "../../fixtures/records/biometric-print.face.example.json";
import met from "../../fixtures/records/biometric-print.met-at-home.example.json";
import performer from "../../fixtures/records/biometric-print.performer.example.json";
import { validateBiometricPrint } from "../../records/ts/validate.js";

describe("biometric-print-subject", () => {
  test("old prints stay valid and mean household", () => {
    expect(BiometricPrint.safeParse(face).success).toBe(true);
    expect(validateBiometricPrint(face as never)).toEqual([]);
  });
  test("met-at-home and performer kinds validate (rule I4)", () => {
    for (const p of [met, performer]) expect(validateBiometricPrint(p as never)).toEqual([]);
    expect([met.subject_kind, performer.subject_kind]).toEqual(["met_at_home", "performer"]);
    expect(BiometricPrint.safeParse({ ...met, subject_kind: "stranger" }).success).toBe(false);
  });
  test("a performer print needs a name, and a voice print is never a performer", () => {
    expect(validateBiometricPrint({ ...performer, subject_name: undefined } as never).length).toBeGreaterThan(0);
    expect(validateBiometricPrint({ ...performer, modality: "voice" } as never).length).toBeGreaterThan(0);
  });
});
