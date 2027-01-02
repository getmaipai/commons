import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ReadAloud } from "./read-aloud";

afterEach(cleanup);

const SENTENCES = Array.from({ length: 25 }, (_unused, i) => `Sentence ${i + 1}.`);

describe("ReadAloud sentences variant", () => {
  test("counts the sentence being read against the whole", () => {
    const { getByText } = render(<ReadAloud variant="sentences" sentences={SENTENCES} index={3} phase="playing" />);
    expect(getByText("4/25")).toBeTruthy();
  });

  test("carries the highlight on the sentence at index", () => {
    const { getAllByTestId } = render(<ReadAloud variant="sentences" sentences={SENTENCES} index={3} phase="playing" />);
    const rows = getAllByTestId("read-aloud-sentence");
    expect(rows).toHaveLength(25);
    expect(rows[3]!.getAttribute("data-current")).toBe("true");
    expect(rows[3]!.className).toContain("bg-primary/12");
    expect(rows[2]!.hasAttribute("data-current")).toBe(false);
    expect(rows[4]!.hasAttribute("data-current")).toBe(false);
  });

  test("steps backwards and forwards and toggles playback", () => {
    const calls: string[] = [];
    const { getByRole } = render(
      <ReadAloud
        variant="sentences"
        sentences={SENTENCES}
        index={3}
        phase="playing"
        onPrevious={() => calls.push("previous")}
        onNext={() => calls.push("next")}
        onToggle={() => calls.push("toggle")}
        onStop={() => calls.push("stop")}
      />,
    );
    fireEvent.click(getByRole("button", { name: "Previous sentence" }));
    fireEvent.click(getByRole("button", { name: "Next sentence" }));
    fireEvent.click(getByRole("button", { name: "Pause" }));
    expect(calls).toEqual(["previous", "next", "toggle"]);
  });

  test("shows a loading row with Stop while the first sentence arrives", () => {
    const calls: string[] = [];
    const { getByRole, getByTestId } = render(
      <ReadAloud variant="sentences" sentences={SENTENCES} index={0} phase="loading" onStop={() => calls.push("stop")} />,
    );
    const row = getByTestId("read-aloud-loading");
    expect(row.querySelector('[data-slot="skeleton"]')).toBeTruthy();
    fireEvent.click(getByRole("button", { name: "Stop" }));
    expect(calls).toEqual(["stop"]);
  });

  test("drops the loading row once playback has started", () => {
    const { queryByTestId } = render(<ReadAloud variant="sentences" sentences={SENTENCES} index={1} phase="paused" />);
    expect(queryByTestId("read-aloud-loading")).toBeNull();
  });

  test("floating placement lifts the panel off the page", () => {
    const { container } = render(<ReadAloud variant="sentences" sentences={SENTENCES} index={0} phase="playing" placement="floating" />);
    const panel = container.querySelector('[data-slot="read-aloud"]')!;
    expect(panel.getAttribute("data-placement")).toBe("floating");
    expect(panel.className).toContain("absolute");
    expect(panel.className).toContain("shadow-lg");
  });

  test("docked placement stays in flow, centered and short, so it covers nothing", () => {
    const { container } = render(<ReadAloud variant="sentences" sentences={SENTENCES} index={0} phase="playing" placement="docked" />);
    const panel = container.querySelector('[data-slot="read-aloud"]')!;
    expect(panel.getAttribute("data-placement")).toBe("docked");
    expect(panel.className).not.toContain("absolute");
    expect(panel.className).toContain("mx-auto");
    expect(container.querySelector('[data-slot="read-aloud-sentences"]')!.className).toContain("max-h-18");
    expect(container.querySelector('[data-slot="read-aloud-sentences"]')!.className).toContain("[&>li:not([data-current])]:hidden");
  });

  test("reports its position to a screen reader", () => {
    const { getByRole } = render(<ReadAloud variant="sentences" sentences={SENTENCES} index={3} phase="playing" />);
    const bar = getByRole("progressbar", { name: "Read aloud progress" });
    expect(bar.getAttribute("aria-valuemax")).toBe("100");
    expect(Number(bar.getAttribute("aria-valuenow"))).toBeCloseTo(12, 1);
  });
});

describe("ReadAloud word variant", () => {
  test("is unchanged by the sentences variant", () => {
    const { getByRole, getByText } = render(
      <ReadAloud words={["Hello", "there"]} spokenIndex={1} playing rate={1} elapsed="0:02" duration="0:04" />,
    );
    expect(getByRole("progressbar", { name: "Read aloud progress" })).toBeTruthy();
    expect(getByText("Hello")).toBeTruthy();
    expect(getByRole("button", { name: "Pause" })).toBeTruthy();
    expect(document.querySelector('[data-slot="read-aloud-sentence"]')).toBeNull();
  });
});

const base = { variant: "sentences" as const, sentences: ["One.", "Two."], index: 0, phase: "playing" as const };

describe("ReadAloud sentences variant: player controls", () => {
  test("has no reply, speed, keep-reading or close controls unless asked", () => {
    const { queryByRole } = render(<ReadAloud {...base} />);
    for (const name of [/previous reply/i, /next reply/i, /playback speed/i, /keep reading/i, /^stop/i]) expect(queryByRole("button", { name })).toBeNull();
  });

  test("skips replies, changes speed, toggles keep reading and stops", () => {
    const calls: string[] = [];
    const { getByRole } = render(
      <ReadAloud {...base} rate={1.25} onRateChange={() => calls.push("rate")} onPreviousReply={() => calls.push("prev")} onNextReply={() => calls.push("next")}
        keepReading={false} onKeepReadingChange={(v: boolean) => calls.push(`keep:${v}`)} onStop={() => calls.push("stop")} />,
    );
    fireEvent.click(getByRole("button", { name: /previous reply/i }));
    fireEvent.click(getByRole("button", { name: /next reply/i }));
    fireEvent.click(getByRole("button", { name: /playback speed.*1\.25/i }));
    const keep = getByRole("button", { name: /keep reading/i });
    expect(keep.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(keep);
    fireEvent.click(getByRole("button", { name: /^stop/i }));
    expect(calls).toEqual(["prev", "next", "rate", "keep:true", "stop"]);
  });

  test("a reply button with nowhere to go is disabled", () => {
    const { getByRole } = render(<ReadAloud {...base} onNextReply={() => {}} />);
    expect((getByRole("button", { name: /previous reply/i }) as HTMLButtonElement).disabled).toBe(true);
    expect((getByRole("button", { name: /next reply/i }) as HTMLButtonElement).disabled).toBe(false);
  });
});

describe("ReadAloud source button", () => {
  test("offers the chat the reading belongs to, only when the caller gives one", () => {
    let opened = 0;
    const view = render(<ReadAloud variant="sentences" sentences={SENTENCES} index={0} phase="playing" onOpenSource={() => { opened += 1; }} />);
    fireEvent.click(view.getByRole("button", { name: "Open chat" }));
    expect(opened).toBe(1);
    view.rerender(<ReadAloud variant="sentences" sentences={SENTENCES} index={0} phase="playing" />);
    expect(view.queryByRole("button", { name: "Open chat" })).toBeNull();
  });
});
