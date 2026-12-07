import { describe, expect, test } from "bun:test";
import { VoiceLibraryEntry } from "../../gen/ts/voice-library-entry.js";

const base = {
  id: "voice-zero/example_reader", name: "Warm, calm - US woman", gender: "woman", language: "en",
  accent: { label: "American", verified: true }, tone_tags: ["warm", "calm"],
  source: { id: "voice-zero", corpus: "Voice-Zero, LibriVox readers", speaker_id: "example_reader" },
  licence: "CC0-1.0", attribution: "Voice-Zero clips of LibriVox volunteer readers, CC0 1.0.",
  clip: { address: "clips/example_reader.flac", media_type: "audio/flac" }, render: { kind: "clip" },
};

describe("VOICES-10 VoiceLibraryEntry", () => {
  test("a minimal entry is valid and the optional parts default", () => {
    const parsed = VoiceLibraryEntry.parse(base);
    expect(parsed.recommended).toBe(false);
    expect(parsed.quality).toBeUndefined();
  });
  test("an engine preset entry and a full entry are valid", () => {
    expect(VoiceLibraryEntry.safeParse({ ...base, id: "engine/alba", render: { kind: "engine_preset", voice_id: "alba" } }).success).toBe(true);
    expect(VoiceLibraryEntry.safeParse({ ...base, recommended: true, quality: "best", country: "US", country_name: "United States", detail: "Woman, United States", clip: { ...base.clip, url: "/api/voice/library/sample?id=x", duration_seconds: 9.2, bytes: 1000 } }).success).toBe(true);
  });
  test("an unverified accent is a valid state, not a reason to drop the voice", () => {
    expect(VoiceLibraryEntry.safeParse({ ...base, accent: { label: "Other", verified: false } }).success).toBe(true);
  });
  test.each([
    ["no source", { source: undefined }],
    ["an id with no source prefix", { id: "example_reader" }],
    ["an upper-case tone", { tone_tags: ["Warm"] }],
    ["duplicate tones", { tone_tags: ["warm", "warm"] }],
    ["an unknown render kind", { render: { kind: "stream" } }],
    ["a relative clip url", { clip: { media_type: "audio/flac", url: "clips/x.flac" } }],
    ["a non-audio media type", { clip: { media_type: "text/plain" } }],
    ["an unknown field", { reader_name: "Someone" }],
    ["an empty name", { name: "" }],
  ])("%s is refused", (_label, patch) => {
    expect(VoiceLibraryEntry.safeParse({ ...base, ...patch }).success).toBe(false);
  });
});
