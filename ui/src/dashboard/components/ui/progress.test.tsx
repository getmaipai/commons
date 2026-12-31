import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { Progress } from "./progress";

afterEach(cleanup);

test("tone colours the bar and is readable from the indicator", () => {
  const { container } = render(<Progress value={90} tone="warning" aria-label="used" />);
  const bar = container.querySelector('[data-slot="progress-indicator"]')!;
  expect(bar.getAttribute("data-tone")).toBe("warning");
  expect(bar.className).toContain("bg-warning");
});

test("the default keeps the accent bar", () => {
  const { container } = render(<Progress value={10} aria-label="used" />);
  expect(container.querySelector('[data-slot="progress-indicator"]')!.className).toContain("bg-primary");
});
