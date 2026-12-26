import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { EmptyStateGreeting, EmptyStateSuggestion } from "./empty-state";

afterEach(cleanup);

describe("EmptyStateGreeting", () => {
  test("defaults to the default size", () => {
    const { getByRole } = render(<EmptyStateGreeting>Hello</EmptyStateGreeting>);
    const greeting = getByRole("heading", { name: "Hello" });
    expect(greeting.className).toContain("text-2xl");
    expect(greeting).toHaveAttribute("data-size", "default");
  });

  test("supports the large size", () => {
    const { getByRole } = render(<EmptyStateGreeting size="lg">Hello</EmptyStateGreeting>);
    const greeting = getByRole("heading", { name: "Hello" });
    expect(greeting.className).toContain("text-3xl");
    expect(greeting.className).not.toContain("text-2xl");
  });
});

describe("EmptyStateSuggestion", () => {
  test("keeps a 48px touch target around the 36px chip through a pseudo-element", () => {
    const { getByRole } = render(<EmptyStateSuggestion>Plan a week of dinners</EmptyStateSuggestion>);
    const chip = getByRole("button", { name: "Plan a week of dinners" });
    expect(chip.className).toContain("before:inset-[min(0px,calc((100%-49px)/2))]");
    expect(chip.className).toContain("relative");
  });
});

describe("EmptyStateGreeting readability (G1)", () => {
  test("the heading is readable when its entrance animation has not run", () => {
    const { container } = render(<EmptyStateGreeting>Good evening</EmptyStateGreeting>);
    const cls = (container.querySelector("[data-slot=empty-state-greeting]") as HTMLElement).className;
    // No fill mode holds the start state, and the start state is a readable 60 percent, never 0.
    expect(cls).not.toContain("fill-mode-both");
    expect(cls).not.toContain("fill-mode-backwards");
    expect(cls).toContain("fade-in-60");
    expect(cls.split(/\s+/)).not.toContain("fade-in");
    // Reduced motion turns the entrance off entirely.
    expect(cls).toContain("motion-reduce:animate-none");
  });
});
