// A menu with little room above and more below opens downward, so a composer in the middle of a phone screen shows its list.
import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { ComposerMenu } from "./composer";

afterEach(cleanup);
const at = (top: number) => {
  const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "offsetParent");
  Object.defineProperty(HTMLElement.prototype, "offsetParent", { configurable: true, get() { return { getBoundingClientRect: () => ({ top, bottom: top + 100 }) }; } });
  const height = window.innerHeight;
  Object.defineProperty(window, "innerHeight", { configurable: true, writable: true, value: 800 });
  const view = render(<ComposerMenu open>x</ComposerMenu>);
  // Put the prototype back exactly: a getter left behind moves every later test's popovers.
  if (original) Object.defineProperty(HTMLElement.prototype, "offsetParent", original);
  else delete (HTMLElement.prototype as { offsetParent?: unknown }).offsetParent;
  Object.defineProperty(window, "innerHeight", { configurable: true, writable: true, value: height });
  return view.container.querySelector<HTMLElement>('[data-slot="composer-menu"]')!;
};

describe("composer menu side", () => {
  test("opens downward when the room above is short", () => {
    const menu = at(300);
    expect(menu.dataset.side).toBe("down");
    expect(menu.style.getPropertyValue("--composer-menu-room")).toBe("384px");
  });
  test("opens upward when there is room", () => {
    expect(at(700).dataset.side).toBe("up");
  });
});
