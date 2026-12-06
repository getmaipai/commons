import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { Equalizer, EQ_ISO_BANDS_HZ } from "./equalizer";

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

  test("EQ_ISO_BANDS_HZ is the ten octave bands and is the default", () => {
    expect([...EQ_ISO_BANDS_HZ]).toEqual([31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000]);
    const v = render(<Equalizer gains={new Array(10).fill(0)} onChange={() => {}} />);
    expect(v.getAllByRole("slider").length).toBe(10);
    expect(v.getByRole("slider", { name: "EQ 16 kHz, gain in decibels" })).toBeTruthy();
  });

  test("no preamp slider unless onPreampChange is given", () => {
    const v = render(<Equalizer bandsHz={BANDS} gains={flat} onChange={() => {}} preampDb={3} />);
    expect(v.queryByRole("slider", { name: "Preamp, gain in decibels" })).toBeNull();
    expect(v.getAllByRole("slider").length).toBe(6);
  });

  test("the preamp slider is horizontal, spans -12 to 12 dB, reads out and reports a move", () => {
    const onPreampChange = mock((_db: number) => undefined);
    const v = render(<Equalizer bandsHz={BANDS} gains={flat} onChange={() => {}} preampDb={-3} onPreampChange={onPreampChange} />);
    const s = v.getByRole("slider", { name: "Preamp, gain in decibels" });
    expect(s.getAttribute("aria-orientation")).toBe("horizontal");
    expect(s.getAttribute("aria-valuemin")).toBe("-12");
    expect(s.getAttribute("aria-valuemax")).toBe("12");
    expect(s.getAttribute("aria-valuenow")).toBe("-3");
    expect(v.container.querySelector("[data-eq-preamp-value]")!.textContent).toBe("-3 dB");
    fireEvent.keyDown(s, { key: "ArrowRight" });
    expect(onPreampChange).toHaveBeenCalledWith(-2.5);
  });

  test("the preamp defaults to 0 dB and is disabled with the bands", () => {
    const v = render(<Equalizer bandsHz={BANDS} gains={flat} onChange={() => {}} onPreampChange={() => {}} enabled={false} />);
    const s = v.getByRole("slider", { name: "Preamp, gain in decibels" });
    expect(s.getAttribute("aria-valuenow")).toBe("0");
    expect(s.hasAttribute("data-disabled")).toBe(true);
  });
});
