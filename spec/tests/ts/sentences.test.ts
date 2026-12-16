// splitSentences (spec/voice/ts/sentences.ts): the sentence cut a read-aloud
// player steps through one at a time. Every case here checks the SAME cut for
// every caller - the hub's per-sentence TTS streaming and any browser that
// imports this module - so the boundary is decided once, by Intl.Segmenter, in
// the caller's locale.
import { describe, expect, test } from "bun:test";
import { splitSentences } from "../../voice/ts/sentences.js";

describe("splitSentences", () => {
  test("cuts on sentence boundaries and drops an inline code span", () => {
    expect(splitSentences("One. Two? ```code``` Three.")).toEqual([
      "One.",
      "Two?",
      "Three.",
    ]);
  });

  test("keeps punctuation inside a sentence together", () => {
    expect(splitSentences("Wait. Really? Yes! Okay.")).toEqual([
      "Wait.",
      "Really?",
      "Yes!",
      "Okay.",
    ]);
  });

  test("follows the locale's own rules", () => {
    expect(splitSentences("Hola. ¿Cómo estás? Bien, gracias.", "es")).toEqual([
      "Hola.",
      "¿Cómo estás?",
      "Bien, gracias.",
    ]);
  });

  test("skips a fenced code block whole", () => {
    const text = [
      "First line here.",
      "```ts",
      "const value = 1;",
      "Do not read this. Or this.",
      "```",
      "Last line here.",
    ].join("\n");
    expect(splitSentences(text)).toEqual([
      "First line here.",
      "Last line here.",
    ]);
  });

  test("skips a markdown table row by row", () => {
    const text = [
      "Here is the plan.",
      "",
      "| Item | Cost |",
      "| --- | ---: |",
      "| Seeds | $4 |",
      "| Soil | $9 |",
      "",
      "Shall we order?",
    ].join("\n");
    expect(splitSentences(text)).toEqual(["Here is the plan.", "Shall we order?"]);
  });

  test("reads a list as sentences without its markers", () => {
    expect(splitSentences("- Water the seeds.\n- Wait two days.")).toEqual([
      "- Water the seeds.",
      "- Wait two days.",
    ]);
  });

  test("returns nothing for blank input", () => {
    expect(splitSentences("")).toEqual([]);
    expect(splitSentences("   \n\n  ")).toEqual([]);
  });

  test("keeps an unfinished sentence as the last one", () => {
    expect(splitSentences("Done. Still going")).toEqual(["Done.", "Still going"]);
  });
});