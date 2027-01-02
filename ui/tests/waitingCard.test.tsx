import { afterEach, describe, expect, mock, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { Player } from "@/kit/primitives/Player";

afterEach(cleanup);

const wait = (ms: number, extra: Record<string, unknown> = {}) => ({ until: Date.now() + ms, art: "/api/art", music: false, panels: [{ heading: "In this video", lines: ["Soil first", "Then water"] }], ...extra });

describe("commercial break card", () => {
  test("names the break, counts down and shows a panel from stored data", () => {
    const view = render(<Player src="/v" kind="video" title="Garden tour" waiting={wait(12_000)} />);
    const card = view.container.querySelector("[data-slot=waiting-card]")!;
    expect(card.textContent).toContain("Commercial break");
    expect(card.textContent).toMatch(/Starts in 1[12] s/);
    expect(card.textContent).toContain("Soil first");
    expect(card.textContent).not.toMatch(/loading|buffering/i);
  });

  test("a short wait shows the ring and title only, and a passed wait shows no number", () => {
    const short = render(<Player src="/v" kind="video" title="Short" waiting={wait(3_000)} />);
    expect(short.container.querySelector("[data-slot=waiting-panel]")).toBeNull();
    cleanup();
    const late = render(<Player src="/v" kind="video" title="Late" waiting={wait(-1_000)} />);
    const card = late.container.querySelector("[data-slot=waiting-card]")!;
    expect(card.textContent).toContain("Almost back");
    expect(card.textContent).not.toMatch(/\d+ s/);
  });

  test("goes when the video plays, and the music and back buttons answer", () => {
    const onMusic = mock(() => {}), onBack = mock(() => {});
    const view = render(<Player src="/v" kind="video" title="T" waiting={wait(20_000, { music: true, onMusic, onBack })} />);
    fireEvent.click(view.getByRole("button", { name: "Mute the waiting music" }));
    expect(onMusic).toHaveBeenCalledWith(false);
    expect(view.getByRole("button", { name: "Play the waiting music" })).toBeTruthy();
    fireEvent.click(view.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalled();
    act(() => { view.container.querySelector("[data-slot=player-media]")!.dispatchEvent(new Event("playing")); });
    expect(view.container.querySelector("[data-slot=waiting-card]")).toBeNull();
  });
});
