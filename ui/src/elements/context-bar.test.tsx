import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { ContextBar } from "./context-bar";

afterEach(cleanup);

test("the bar is filled by the share used and says the figures", () => {
  const view = render(<ContextBar used={100_500} window={400_000} />);
  const button = view.container.querySelector('[data-slot="context-bar"]')!;
  expect(button.getAttribute("aria-label")).toBe("Context 100.5K / 400K (25%)");
  expect((view.container.querySelector('[data-slot="context-bar-fill"]') as HTMLElement).style.width).toStartWith("25.1");
});

test("with no measured window the bar stays empty and names only what is used", () => {
  const view = render(<ContextBar used={900} window={null} />);
  expect(view.container.querySelector('[data-slot="context-bar"]')!.getAttribute("aria-label")).toBe("Context 900");
  expect((view.container.querySelector('[data-slot="context-bar-fill"]') as HTMLElement).style.width).toBe("0%");
});
