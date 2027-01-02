import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { ComposerMenu, ComposerMenuItem } from "./composer";

afterEach(cleanup);

describe("ComposerMenuItem", () => {
  test("keeps the 48 px touch-target floor as a minimum height, in px (min-h-12 measured 47 in Home)", () => {
    const { getByRole } = render(<ComposerMenuItem>Add files</ComposerMenuItem>);
    expect(getByRole("button").className).toContain("min-h-[48px]");
  });

  test("a closed menu is invisible, so its rows are neither measured, tabbed nor read", () => {
    const { container } = render(<ComposerMenu open={false}><ComposerMenuItem>Add files</ComposerMenuItem></ComposerMenu>);
    expect(container.querySelector('[data-slot="composer-menu"]')?.className).toContain("invisible");
    cleanup();
    const open = render(<ComposerMenu open><ComposerMenuItem>Add files</ComposerMenuItem></ComposerMenu>);
    expect(open.container.querySelector('[data-slot="composer-menu"]')?.className).not.toContain("invisible");
  });

  test("never wider than the screen and never taller than the room the host gives it (larger text widened w-72 past a phone edge)", () => {
    const { container } = render(<ComposerMenu open><ComposerMenuItem>Add files</ComposerMenuItem></ComposerMenu>);
    const cls = container.querySelector('[data-slot="composer-menu"]')?.className ?? "";
    expect(cls).toContain("max-w-[calc(100vw-2rem)]");
    expect(cls).toContain("max-h-[var(--composer-menu-room,32rem)]");
    expect(cls).toContain("overflow-y-auto");
  });
});

test("a mouse gets a compact row, a finger keeps the 48px target", () => {
  const { container } = render(<ComposerMenuItem>Song</ComposerMenuItem>);
  expect(container.querySelector('[data-slot="composer-menu-item"]')!.className).toContain("pointer-fine:min-h-9");
  expect(container.querySelector('[data-slot="composer-menu-item"]')!.className).toContain("min-h-[48px]");
});

test("an open menu is capped to the room above its anchor, so it never runs under the header", () => {
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetParent");
  Object.defineProperty(HTMLElement.prototype, "offsetParent", { configurable: true, get() { return { getBoundingClientRect: () => ({ top: 372 }) }; } });
  try {
    const { container } = render(<ComposerMenu open>x</ComposerMenu>);
    expect((container.querySelector('[data-slot="composer-menu"]') as HTMLElement).style.getPropertyValue("--composer-menu-room")).toBe("300px");
  } finally {
    if (original) Object.defineProperty(HTMLElement.prototype, "offsetParent", original);
    else delete (HTMLElement.prototype as { offsetParent?: unknown }).offsetParent;
    else delete (HTMLElement.prototype as { offsetParent?: unknown }).offsetParent;
  }
});
