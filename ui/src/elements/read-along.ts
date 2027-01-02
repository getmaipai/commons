"use client";

import { useEffect, useRef } from "react";
import { spokenWordAt } from "./read-aloud";

/** Lights the sentence and word being read inside a thread's own reply, and scrolls with it. The reply is found by the ids the thread
 * draws, and marked with the Custom Highlight API over the text as it stands, so no message is re-rendered. A browser without the API
 * gets no marks. Styles: `::highlight(reply-sentence)` and `::highlight(reply-word)` in tokens.css. */
export interface ReadAlongOptions {
  /** The reply being read; undefined clears the marks. */
  messageId: string | undefined;
  sentences: readonly string[];
  index: number;
  /** 0 to 1 through the current sentence's audio; undefined lights the sentence only. */
  progress: number | undefined;
}

const SENTENCE = "reply-sentence";
const WORD = "reply-word";
/** How far past the last match a word is looked for, in letters: room for a source chip between two words, not for a whole paragraph. */
const GAP = 120;
const LETTER = /[\p{L}\p{N}]/u;

const lettersOf = (value: string): string => Array.from(value).filter((ch) => LETTER.test(ch)).join("").toLowerCase();

interface Spot { node: Text; offset: number; length: number }

/** The reply's letters and digits as one string, and where each one sits. Code blocks are never spoken. */
function readLetters(root: Element): { stream: string; spots: Spot[] } {
  let stream = "";
  const spots: Spot[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    if (node.parentElement?.closest("pre,figcaption,script,style,[aria-hidden='true']")) continue;
    let offset = 0;
    for (const ch of node.data) {
      if (LETTER.test(ch)) {
        const lower = ch.toLowerCase();
        for (let i = 0; i < lower.length; i += 1) spots.push({ node, offset, length: ch.length });
        stream += lower;
      }
      offset += ch.length;
    }
  }
  return { stream, spots };
}

/** Where each word of sentence `index` sits in the stream; the sentences before it are walked first so a repeated line is the right one. */
function locate(stream: string, sentences: readonly string[], index: number): Array<[number, number] | null> {
  let cursor = 0;
  let found: Array<[number, number] | null> = [];
  for (let s = 0; s <= index && s < sentences.length; s += 1) {
    const words = (sentences[s] ?? "").split(/\s+/).filter(Boolean).map(lettersOf);
    const opening = words.filter(Boolean).slice(0, 3).join("");
    const anchor = opening ? stream.indexOf(opening, cursor) : -1;
    if (anchor >= 0) cursor = anchor;
    found = words.map((word) => {
      if (!word) return null;
      const at = stream.indexOf(word, cursor);
      if (at < 0 || at - cursor > GAP) return null;
      cursor = at + word.length;
      return [at, cursor];
    });
  }
  return found;
}

function rangeOf(spots: readonly Spot[], [from, to]: [number, number]): Range {
  const first = spots[from]!;
  const last = spots[to - 1]!;
  const range = new Range();
  range.setStart(first.node, first.offset);
  range.setEnd(last.node, last.offset + last.length);
  return range;
}

const registry = () => (globalThis as { CSS?: { highlights?: Map<string, unknown> } }).CSS?.highlights;
function clearMarks() {
  registry()?.delete(SENTENCE);
  registry()?.delete(WORD);
}

function scrollerOf(element: Element): HTMLElement | null {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const overflow = node.style.overflowY || getComputedStyle(node).overflowY;
    if (overflow === "auto" || overflow === "scroll") return node;
  }
  return null;
}

const READER_MOVES = ["wheel", "touchmove", "pointerdown", "keydown"] as const;

export function useReadAlong({ messageId, sentences, index, progress }: ReadAlongOptions): void {
  /** Set by the reader's own scrolling; cleared once what is being read is on screen again. */
  const away = useRef(false);
  const watched = useRef<{ box: HTMLElement; stop: () => void } | null>(null);
  const reading = useRef<string | undefined>(undefined);

  const watch = (box: HTMLElement | null) => {
    if (watched.current?.box === box) return;
    watched.current?.stop();
    watched.current = null;
    if (!box) return;
    const moved = () => { away.current = true; };
    for (const type of READER_MOVES) box.addEventListener(type, moved, { passive: true });
    watched.current = { box, stop: () => { for (const type of READER_MOVES) box.removeEventListener(type, moved); } };
  };

  useEffect(() => {
    if (reading.current !== messageId) {
      reading.current = messageId;
      away.current = false;
    }
    clearMarks();
    const marks = registry();
    const HighlightCtor = (globalThis as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight;
    if (messageId === undefined || !marks || !HighlightCtor) return;
    const root = document.querySelector(`[data-message-id="${messageId.replace(/["\\]/g, "\\$&")}"] [data-slot="aui_assistant-message-content"]`);
    if (!root) return;
    const box = scrollerOf(root);
    watch(box);
    const { stream, spots } = readLetters(root);
    const words = locate(stream, sentences, index);
    const hits = words.filter((word): word is [number, number] => word !== null);
    if (hits.length === 0) return;
    marks.set(SENTENCE, new HighlightCtor(rangeOf(spots, [hits[0]![0], hits.at(-1)![1]])));
    let now: Range | null = null;
    if (progress !== undefined) {
      const spoken = (sentences[index] ?? "").split(/\s+/).filter(Boolean);
      const word = words[spokenWordAt(spoken, progress)];
      if (word) {
        now = rangeOf(spots, word);
        marks.set(WORD, new HighlightCtor(now));
      }
    }
    if (!box) return;
    const at = (now ?? rangeOf(spots, hits[0]!)).getBoundingClientRect?.();
    if (!at || at.height <= 0) return;
    const view = box.getBoundingClientRect();
    // The foot of a thread is under the composer, so the band ends well above it.
    const onScreen = at.top >= view.top + 24 && at.bottom <= view.bottom - Math.min(180, view.height * 0.3);
    if (onScreen) { away.current = false; return; }
    if (away.current) return;
    const still = globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
    box.scrollBy?.({ top: at.top - (view.top + view.height * 0.3), behavior: still ? "auto" : "smooth" });
  }, [messageId, sentences, index, progress]);

  useEffect(() => () => {
    watched.current?.stop();
    watched.current = null;
    clearMarks();
  }, []);
}
