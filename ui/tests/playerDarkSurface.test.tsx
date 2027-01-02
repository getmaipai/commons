import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { Player } from "@/kit/primitives/Player";

afterEach(cleanup);

describe("the video surface", () => {
  test("stays dark whatever the page's theme, so its white controls and time can be read", () => {
    const view = render(<Player src="/v" kind="video" title="Garden tour" />);
    const surface = view.container.querySelector('[data-slot=player][data-layout=video]')!;
    expect(surface.className.split(" ")).toContain("dark");
    // The page tone token is resolved at the root, so the surface names the background itself.
    expect(surface.className).toContain("bg-background");
    expect(surface.className).not.toContain("art-surface");
  });
});
