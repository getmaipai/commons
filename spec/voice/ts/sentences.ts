// splitSentences: the sentence cut a read-aloud player steps through. One
// boundary rule for every caller - the hub's per-sentence TTS streaming and
// any browser importing this module - decided by Intl.Segmenter in the
// caller's locale, so "Dr. Nova is here." cuts the way that language reads it
// rather than the way a period regex would.
//
// Markdown is stripped first because a reader hears prose, not markup: a
// fenced code block is skipped whole (its content is source, never speech), an
// inline code span goes with it, and a markdown table is dropped row by row (a
// grid of cells reads as noise aloud).

/** Lines that open or close a fenced code block: three or more backticks or tildes, optionally with an info string. */
const FENCE = /^\s{0,3}(`{3,}|~{3,})/;
/** A markdown table delimiter row: `| --- | :--: |` with optional outer pipes. Its presence is what makes a pipe row a table. */
const TABLE_DELIMITER = /^\s*\|?\s*:?-+:?(\s*\|\s*:?-+:?)*\s*\|?\s*$/;
/** Inline code spans, longest backtick run first so ``code`` wins over `code`. */
const INLINE_CODE = /(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/g;

const isPipeRow = (line: string) => line.includes("|");

/** Splits `text` into sentences, in reading order, with no surrounding whitespace. `locale` picks the segmentation rules (`Intl.Segmenter`); omit it for the runtime default. */
export function splitSentences(text: string, locale?: string): string[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const prose: string[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const fence = line.match(FENCE);
    if (fence) {
      // Skip to the closing fence. An unclosed fence swallows the rest.
      const marker = fence[1]![0];
      const width = fence[1]!.length;
      let cursor = index + 1;
      while (cursor < lines.length) {
        const candidate = (lines[cursor] ?? "").trim();
        if (candidate.startsWith(marker.repeat(width)) && /^[`~\s]*$/.test(candidate)) break;
        cursor += 1;
      }
      index = cursor;
      continue;
    }
    if (TABLE_DELIMITER.test(line)) {
      // The delimiter row anchors the table: drop it, the header row above it
      // and every pipe row below it.
      if (prose.length > 0 && isPipeRow(prose[prose.length - 1] ?? "")) prose.pop();
      let cursor = index + 1;
      while (cursor < lines.length && isPipeRow(lines[cursor] ?? "")) cursor += 1;
      index = cursor - 1;
      continue;
    }
    prose.push(line.replace(INLINE_CODE, ""));
  }

  const segmenter = new Intl.Segmenter(locale || undefined, { granularity: "sentence" });
  return [...segmenter.segment(prose.join("\n"))]
    .map((part) => part.segment.trim())
    .filter((sentence) => sentence.length > 0);
}