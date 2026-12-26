import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { TaskCard } from "./task-card";

afterEach(cleanup);

const card = (width?: "default" | "fill") => {
  const { container } = render(<TaskCard label="Run tests" state="done" {...(width ? { width } : {})} />);
  return container.querySelector("[data-slot=task-card]") as HTMLElement;
};

describe("TaskCard width", () => {
  test("default keeps the 24rem cap", () => {
    expect(card().className).toContain("max-w-sm");
    expect(card("default").className).toContain("max-w-sm");
  });
  test('"fill" takes the full column width', () => {
    const el = card("fill");
    expect(el.className).toContain("w-full");
    expect(el.className).toContain("max-w-none");
    expect(el.className).not.toContain("max-w-sm");
    expect(el.getAttribute("data-width")).toBe("fill");
  });
});
