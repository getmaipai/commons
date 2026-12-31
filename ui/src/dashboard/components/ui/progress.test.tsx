import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { Progress, SplitProgress } from "./progress";

afterEach(cleanup);

test("tone colours the bar and is readable from the indicator", () => {
  const { container } = render(<Progress value={90} tone="warning" aria-label="used" />);
  const bar = container.querySelector('[data-slot="progress-indicator"]')!;
  expect(bar.getAttribute("data-tone")).toBe("warning");
  expect(bar.className).toContain("bg-status-warning");
});

test("the default keeps the accent bar", () => {
  const { container } = render(<Progress value={10} aria-label="used" />);
  expect(container.querySelector('[data-slot="progress-indicator"]')!.className).toContain("bg-primary");
});

test("a split bar holds two readings, each with its own tone; a missing one is empty", () => {
  const { container } = render(<SplitProgress upper={{ value: 100, tone: "destructive", label: "5 hour" }} lower={{ value: null, label: "weekly" }} />);
  const halves = container.querySelectorAll('[data-slot="split-progress-half"]');
  expect(halves.length).toBe(2);
  expect(Array.from(container.querySelectorAll('[data-slot="progress-indicator"]')).map((e) => e.getAttribute("data-tone"))).toEqual(["destructive", "default"]);
});
