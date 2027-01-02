import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { useReadAlong } from "./read-along";

const painted = new Map<string, { ranges: Range[] }>();
const saved = { CSS: Object.getOwnPropertyDescriptor(globalThis, "CSS"), Highlight: Object.getOwnPropertyDescriptor(globalThis, "Highlight") };
const put = (name: "CSS" | "Highlight", value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

beforeEach(() => {
  painted.clear();
  put("CSS", { highlights: painted });
  put("Highlight", class { ranges: Range[]; constructor(...ranges: Range[]) { this.ranges = ranges; } });
});
afterEach(() => {
  cleanup();
  for (const name of ["CSS", "Highlight"] as const) {
    if (saved[name]) Object.defineProperty(globalThis, name, saved[name]!);
    else delete (globalThis as Record<string, unknown>)[name];
  }
});

const text = (name: string) => painted.get(name)?.ranges.map((range) => range.toString()).join("|");

function Reply({ index, progress, id = "a1", sentences = SENTENCES }: { index: number; progress: number | undefined; id?: string | null; sentences?: readonly string[] }) {
  useReadAlong({ messageId: id ?? undefined, sentences, index, progress });
  return (
    <div data-message-id="a1">
      <div data-slot="aui_assistant-message-content">
        <p>The <strong>cat</strong>, sat. The cat ran.</p>
        <pre>cat sat</pre>
        <p>Then it<sup>1</sup> slept <em>well</em>.</p>
      </div>
    </div>
  );
}
const SENTENCES = ["The cat, sat.", "The cat ran.", "Then it slept well."];

describe("useReadAlong", () => {
  test("lights the sentence being read and the word in it, across marks", () => {
    render(<Reply index={0} progress={0.5} />);
    expect(text("reply-sentence")).toBe("The cat, sat");
    expect(text("reply-word")).toBe("cat");
  });

  test("a repeated opening lights the later sentence, not the earlier one", () => {
    render(<Reply index={1} progress={0.99} />);
    expect(text("reply-sentence")).toBe("The cat ran");
    expect(text("reply-word")).toBe("ran");
  });

  test("skips code blocks and marks inside the sentence", () => {
    render(<Reply index={2} progress={0.6} />);
    expect(text("reply-word")).toBe("slept");
  });

  test("clears when there is nothing to follow", () => {
    const view = render(<Reply index={0} progress={0} />);
    view.rerender(<Reply index={0} progress={0} id={null} />);
    expect(painted.size).toBe(0);
  });

  test("follows off-screen words, but not after the reader scrolled away", () => {
    const moves: number[] = [];
    const view = render(<div style={{ overflowY: "auto" }}><Reply index={0} progress={0} id={null} /></div>);
    const box = view.container.firstElementChild as HTMLElement;
    box.scrollBy = ((options: ScrollToOptions) => { moves.push(options.top ?? 0); }) as typeof box.scrollBy;
    box.getBoundingClientRect = () => ({ top: 0, bottom: 600, height: 600, left: 0, right: 400, width: 400, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    const original = Range.prototype.getBoundingClientRect;
    Range.prototype.getBoundingClientRect = () => ({ top: 900, bottom: 920, height: 20 }) as DOMRect;
    try {
      view.rerender(<div style={{ overflowY: "auto" }}><Reply index={0} progress={0} /></div>);
      expect(moves).toHaveLength(1);
      box.dispatchEvent(new Event("wheel"));
      view.rerender(<div style={{ overflowY: "auto" }}><Reply index={0} progress={0.9} /></div>);
      expect(moves).toHaveLength(1);
    } finally {
      Range.prototype.getBoundingClientRect = original;
    }
  });
});
