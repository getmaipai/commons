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
    fireEvent.click(getByRole("button", { name: "Play A long episode title, 2h 55m" }));
    expect(play).toHaveBeenCalledTimes(1); expect(select).not.toHaveBeenCalled();
    expect(container.querySelector('[data-slot="episode-row"] span[aria-hidden="true"]')).toBeTruthy();
    fireEvent.click(getByRole("button", { name: "More actions for A long episode title" }));
    expect(save).not.toHaveBeenCalled(); expect(select).not.toHaveBeenCalled();
    fireEvent.click(getByRole("button", { name: "A long episode title" }));
    expect(select).toHaveBeenCalledTimes(1);
  });
});
