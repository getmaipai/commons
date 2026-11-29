import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { EpisodeRow } from "@/kit/primitives/EpisodeRow";
import { getIcon } from "@/kit/icons";

afterEach(cleanup);

describe("EpisodeRow", () => {
  test("renders episode content, duration, clamp, progress and menu actions", async () => {
    const play = mock(() => {}); const select = mock(() => {}); const save = mock(() => {});
    const { container, getByText, getByRole } = render(<ul><EpisodeRow title="A long episode title" meta="10h ago" summary="Two line description" duration={10500} progress={0.4} onSelect={select} onPlay={play} actions={[{ label: "Save", icon: getIcon("bookmark"), onSelect: save }]} /></ul>);
    expect(getByText("A long episode title")).toBeTruthy();
    expect(getByText("Two line description").className).toContain("line-clamp-2");
    fireEvent.click(getByRole("button", { name: "Play A long episode title, 1h 45m left" }));
    expect(play).toHaveBeenCalledTimes(1); expect(select).not.toHaveBeenCalled();
    expect(container.querySelector('[data-slot="episode-row"] span[aria-hidden="true"]')).toBeTruthy();
    fireEvent.click(getByRole("button", { name: "More actions for A long episode title" }));
    expect(save).not.toHaveBeenCalled(); expect(select).not.toHaveBeenCalled();
    fireEvent.click(getByRole("button", { name: "A long episode title" }));
    expect(select).toHaveBeenCalledTimes(1);
  });
  test("the content layer lets clicks through to the row's click target, except on its own buttons", () => {
    const { container } = render(<ul><EpisodeRow title="T" meta="m" summary="s" duration={60} onSelect={() => {}} onPlay={() => {}} /></ul>);
    const layer = container.querySelector('[data-slot="episode-row"] .pointer-events-none');
    expect(layer).toBeTruthy();
    expect(layer!.className).toContain("[&_button]:pointer-events-auto");
  });

  test("a playing row shows Pause and pressing it pauses instead of playing", () => {
    const play = mock(() => {}); const pause = mock(() => {});
    const { getByRole } = render(<ul><EpisodeRow title="Now" duration={600} playing onPlay={play} onPause={pause} /></ul>);
    fireEvent.click(getByRole("button", { name: "Pause Now" }));
    expect(pause).toHaveBeenCalledTimes(1);
    expect(play).not.toHaveBeenCalled();
  });

  test("an episode without art draws a tinted tile with the first letter, no generated cover", () => {
    const { container } = render(<ul><EpisodeRow title="Kitchen talk" meta="m" summary="s" duration={60} /></ul>);
    expect(container.querySelector('[data-slot="safe-image-initial"]')?.textContent).toBe("K");
    expect(container.querySelector('[data-slot="generated-cover"]')).toBeNull();
  });
  test("status marks show icon, tone, count badge and busy ring, and a tap runs onMark without selecting the row", () => {
    const mark = mock((_id: string) => {}); const select = mock(() => {});
    const { container, getByRole } = render(<ul><EpisodeRow title="T" meta="m" summary="s" duration={60} onSelect={select} marks={[{ id: "played", icon: "check", label: "Played", tone: "muted" }, { id: "cleaned", icon: "sparkles", label: "Ads found", tone: "warn", badge: 3 }, { id: "busy", icon: "sparkles", label: "Analysing", busy: true }]} onMark={mark} /></ul>);
    expect(container.querySelector('[data-slot="episode-mark-badge"]')?.textContent).toBe("3");
    expect(container.querySelector('[data-slot="episode-mark-busy"]')).toBeTruthy();
    fireEvent.click(getByRole("button", { name: "Ads found" }));
    expect(mark).toHaveBeenCalledWith("cleaned"); expect(select).not.toHaveBeenCalled();
  });
  test("marks without onMark are plain labelled images", () => {
    const { getByRole, queryAllByRole } = render(<ul><EpisodeRow title="T" marks={[{ id: "played", icon: "check", label: "Played" }]} /></ul>);
    expect(getByRole("img", { name: "Played" })).toBeTruthy();
    expect(queryAllByRole("button", { name: "Played" })).toHaveLength(0);
  });
  test("a busy mark with a progress number draws a ring, not the endless spin", () => {
    const { container } = render(<ul><EpisodeRow title="T" marks={[{ id: "ads", icon: "broom", label: "Transcribing 40%", busy: true, progress: 40 }]} /></ul>);
    expect(container.querySelector('[data-slot="episode-mark-progress"]')).toBeTruthy();
    expect(container.querySelector('[data-slot="episode-mark-busy"]')).toBeNull();
  });
});
