import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { Cover, MediaCarousel, MediaTile, coverVars, seedOf } from "@/kit/ui/media-tiles";

// A tiny inline picture: it loads at once, so a test sees the picture before any error event.
const PIXEL = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

afterEach(cleanup);

describe("media tiles", () => {
  test("the same id always gives the same cover colors, from kit hues only", () => {
    expect(coverVars("song-1")).toEqual(coverVars("song-1"));
    expect(seedOf("a")).not.toBe(seedOf("b"));
    for (const key of ["--c1", "--c2", "--c3"]) expect(coverVars("song-2")[key]).toMatch(/^var\(--hue-(violet|teal|orange|pink|red|green)\)$/);
  });
  test("a cover shows the picture when there is one, otherwise the title", () => {
    expect(render(<Cover id="a" title="Night Drive" url={PIXEL} />).container.querySelector("img")).toBeTruthy();
    cleanup();
    expect(render(<Cover id="a" title="Night Drive" url={null} />).getByText("Night Drive")).toBeTruthy();
  });
  test("a picture that fails to load falls back to the seeded cover (POL9)", () => {
    const view = render(<Cover id="song-9" title="Lost Cover" url={PIXEL} bare />);
    const image = view.container.querySelector("img")!;
    expect(image).not.toBeNull();
    fireEvent.error(image);
    expect(view.container.querySelector("img")).toBeNull();
    expect(view.container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  test("a carousel row's snap lines respect its side padding, so the first tile rests at the heading's edge (POL7a)", () => {
    const view = render(<MediaCarousel title="Row" label="Row"><li>one</li></MediaCarousel>);
    const list = view.container.querySelector("ul")!;
    expect(list.className).toContain("scroll-px-4");
    expect(list.className).toContain("lg:scroll-px-6");
  });

  test("a carousel row hides its native scrollbar (POL7)", () => {
    const view = render(<MediaCarousel title="Row" label="Row"><li>one</li></MediaCarousel>);
    const list = view.container.querySelector("ul")!;
    expect(list.className).toContain("no-scrollbar");
    expect(list.className).toContain("[scrollbar-width:none]");
  });

  test("a tile opens on click and a carousel labels its row", () => {
    let opened = 0;
    const { getByRole } = render(<MediaCarousel title="Songs" label="Songs"><MediaTile id="a" title="Night Drive" coverUrl={null} onOpen={() => { opened += 1; }} /></MediaCarousel>);
    getByRole("button", { name: "Open Night Drive" }).click();
    expect(opened).toBe(1);
    expect(getByRole("list", { name: "Songs" })).toBeTruthy();
  });
});
