import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render, within } from "@testing-library/react";
import { StepList, type StepListStep } from "./step-list";

afterEach(cleanup);

const steps: StepListStep[] = [
  { id: "fetch", label: "Download the model", state: "done", elapsedS: 41 },
  { id: "start", label: "Starting the music engine", state: "active", elapsedS: 12 },
  { id: "make", label: "Make the song", state: "pending" },
];

describe("StepList", () => {
  test("failed steps show an error token and are announced", () => {
    const v = render(<StepList steps={[{ id: "fail", label: "Make the song", state: "failed" }]} />);
    const row = v.container.querySelector("li")!;
    expect(row).toHaveAttribute("data-state", "failed");
    expect(within(row).getByText("failed").className).toContain("sr-only");
    expect(row.querySelector("svg")?.className.baseVal ?? row.querySelector("svg")?.getAttribute("class")).toContain("status-attention-ink");
  });

  test("active step shows elapsed seconds", () => {
    const v = render(<StepList steps={steps} />);
    const active = v.container.querySelector("[aria-current=step]") as HTMLElement;
    expect(active).not.toBeNull();
    expect(active.tagName).toBe("LI");
    expect(within(active).getByText("Starting the music engine")).toBeTruthy();
    expect(within(active).getByText("12 s")).toBeTruthy();
    expect(v.container.querySelectorAll("[aria-current=step]").length).toBe(1);
  });

  test("renders an ordered list and no elapsed text for a step without it", () => {
    const v = render(<StepList steps={steps} />);
    expect(v.container.querySelector("ol")).not.toBeNull();
    const rows = v.container.querySelectorAll("li");
    expect(rows.length).toBe(3);
    expect(rows[2]!.querySelector(".tabular-nums")).toBeNull();
    expect(rows[1]!.querySelector(".tabular-nums")).not.toBeNull();
  });

  test("done steps are announced", () => {
    const v = render(<StepList steps={steps} />);
    const rows = v.container.querySelectorAll("li");
    expect(within(rows[0]!).getByText("done").className).toContain("sr-only");
    expect(within(rows[1]!).getByText("active").className).toContain("sr-only");
    expect(within(rows[2]!).getByText("pending").className).toContain("sr-only");
  });
});
