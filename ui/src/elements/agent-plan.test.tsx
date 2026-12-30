import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { AgentPlan } from "./agent-plan";

afterEach(cleanup);

const items = [
  { id: "a", text: "Read the code", state: "done" as const },
  { id: "b", text: "Write the test", state: "pending" as const },
  { id: "c", text: "Fix the bug", state: "done" as const, about: "Stops the crash on start." },
];

describe("AgentPlan items", () => {
  test("a later task can be done while an earlier one is pending", () => {
    const view = render(<AgentPlan items={items} />);
    expect(view.getByText("2 of 3")).toBeTruthy();
    const states = view.getAllByRole("listitem").map((li) => li.getAttribute("data-state"));
    expect(states).toEqual(["done", "pending", "done"]);
    expect(view.getByText("Fix the bug").closest("li")?.getAttribute("title")).toBe("Stops the crash on start.");
  });

  test("a task with children opens to show its explanation and children", () => {
    const view = render(<AgentPlan items={[{ ...items[2]!, children: <span>bun test</span> }]} />);
    expect(view.queryByText("bun test")).toBeNull();
    fireEvent.click(view.getByRole("button", { name: /Fix the bug/ }));
    expect(view.getByText("bun test")).toBeTruthy();
    expect(view.getByText("Stops the crash on start.")).toBeTruthy();
  });

  test("steps with an active index still draw as before", () => {
    const view = render(<AgentPlan steps={["One", "Two"]} activeIndex={1} />);
    expect(view.getByText("1 of 2")).toBeTruthy();
  });
});
