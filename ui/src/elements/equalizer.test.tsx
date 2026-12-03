import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { Equalizer } from "./equalizer";

afterEach(cleanup);

const BANDS = [60, 170, 500, 1500, 5000, 12000] as const;
const flat = [0, 0, 0, 0, 0, 0];

describe("Equalizer", () => {
  test("readout does not wrap (white-space nowrap)", () => {
    const v = render(<Equalizer bandsHz={BANDS} gains={[0, 0, 4, 0, -12, 0]} onChange={() => {}} />);
    const readouts = Array.from(v.container.querySelectorAll("[data-eq-value]"));
    expect(readouts.length).toBe(6);
    for (const r of readouts) {
      expect(r.className).toContain("whitespace-nowrap");
      expect(r.className).toContain("tabular-nums");
    }
    expect(readouts[0]!.textContent).toBe("0 dB");
    // A minimum band width keeps the readout on one line when the panel is narrow.
    expect(v.container.querySelector("[data-eq-band]")!.getAttribute("class")).toContain("min-w-");
  });

  test("On switch disables sliders", () => {
    const onEnabledChange = mock((_b: boolean) => undefined);
    const v = render(<Equalizer bandsHz={BANDS} gains={flat} onChange={() => {}} enabled={false} onEnabledChange={onEnabledChange} />);
    const sliders = v.getAllByRole("slider");
    expect(sliders.length).toBe(6);
    for (const s of sliders) expect(s.hasAttribute("data-disabled") || s.getAttribute("aria-disabled") === "true").toBe(true);
    const sw = v.getByRole("switch", { name: "On" });
    expect(sw.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(sw);
    expect(onEnabledChange).toHaveBeenCalledWith(true);
    v.rerender(<Equalizer bandsHz={BANDS} gains={flat} onChange={() => {}} enabled onEnabledChange={onEnabledChange} />);
    for (const s of v.getAllByRole("slider")) expect(s.hasAttribute("data-disabled")).toBe(false);
  });

  test("a disabled reason disables the sliders and says why", () => {
    const v = render(<Equalizer bandsHz={BANDS} gains={flat} onChange={() => {}} disabledReason="Wait for the stems to finish." />);
    expect(v.getByText("Wait for the stems to finish.")).toBeTruthy();
    for (const s of v.getAllByRole("slider")) expect(s.hasAttribute("data-disabled")).toBe(true);
  });

  test("curve path changes with gains", () => {
    const d = (gains: number[]) => {
      const v = render(<Equalizer bandsHz={BANDS} gains={gains} onChange={() => {}} showCurve />);
      const path = v.container.querySelector("[data-eq-curve]")!.getAttribute("d")!;
      v.unmount();
      return path;
    };
    const a = d(flat);
    const b = d([0, 0, 6, 0, 0, 0]);
    expect(a.startsWith("M")).toBe(true);
    expect(b).not.toBe(a);
    expect(d(flat)).toBe(a);
  });

  test("showCurve false draws no curve", () => {
    const v = render(<Equalizer bandsHz={BANDS} gains={flat} onChange={() => {}} showCurve={false} />);
    expect(v.container.querySelector("[data-eq-curve]")).toBeNull();
  });

  test("presets slot renders", () => {
    const v = render(<Equalizer bandsHz={BANDS} gains={flat} onChange={() => {}} presets={<button type="button">Bass boost</button>} />);
    expect(v.getByRole("button", { name: "Bass boost" })).toBeTruthy();
  });

  test("names every band and reports a keyboard move with the whole gains array", () => {
    const onChange = mock((_g: number[]) => undefined);
    const v = render(<Equalizer bandsHz={BANDS} gains={flat} onChange={onChange} />);
    const s = within(v.container).getByRole("slider", { name: "EQ 1.5 kHz, gain in decibels" });
    fireEvent.keyDown(s, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange.mock.calls[0]![0]).toEqual([0, 0, 0, 0.5, 0, 0]);
  });

  test("horizontal orientation lays the sliders flat", () => {
    const v = render(<Equalizer bandsHz={BANDS} gains={flat} onChange={() => {}} orientation="horizontal" />);
    for (const s of v.getAllByRole("slider")) expect(s.getAttribute("aria-orientation")).toBe("horizontal");
  });
});
