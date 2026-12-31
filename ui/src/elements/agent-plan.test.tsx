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

  test("headline, bar and filter counts come from the record, not the loaded rows", () => {
    const view = render(<AgentPlan items={items} count={{ done: 158, total: 214 }} filterable />);
    expect(view.getByText("158 of 214")).toBeTruthy();
    expect((view.container.querySelector("[style]") as HTMLElement).style.width).toBe(`${(158 / 214) * 100}%`);
    expect(view.getByRole("button", { name: "Left 56" })).toBeTruthy();
    expect(view.getByRole("button", { name: "Done 158" })).toBeTruthy();
    expect(view.getByRole("button", { name: "All 214" })).toBeTruthy();
  });

  test("filters start on Left and switch to Done and All", () => {
    const view = render(<AgentPlan items={items} filterable />);
    expect(view.queryByText("Read the code")).toBeNull();
    expect(view.getByText("Write the test")).toBeTruthy();
    fireEvent.click(view.getByRole("button", { name: /^Done/ }));
    expect(view.getByText("Read the code")).toBeTruthy();
    expect(view.queryByText("Write the test")).toBeNull();
    fireEvent.click(view.getByRole("button", { name: /^All/ }));
    expect(view.getByText("Read the code")).toBeTruthy();
    expect(view.getByText("Write the test")).toBeTruthy();
  });

  test("groups fold with n of m, and the group with running work opens", () => {
    const grouped = [
      { id: "1", text: "Old step", state: "done" as const, group: "Setup" },
      { id: "2", text: "Current step", state: "running" as const, group: "Build" },
      { id: "3", text: "Next step", state: "pending" as const, group: "Build" },
    ];
    const view = render(<AgentPlan items={grouped} />);
    const setup = view.getByRole("button", { name: "Setup 1 of 1" });
    expect(setup.getAttribute("aria-expanded")).toBe("false");
    expect(view.queryByText("Old step")).toBeNull();
    expect(view.getByRole("button", { name: "Build 0 of 2" }).getAttribute("aria-expanded")).toBe("true");
    expect(view.getByText("Current step")).toBeTruthy();
    fireEvent.click(setup);
    expect(view.getByText("Old step")).toBeTruthy();
  });

  test("a finished group stays one line under Left and still opens", () => {
    const view = render(<AgentPlan items={[{ id: "1", text: "Old step", state: "done" as const, group: "Setup" }]} filterable />);
    fireEvent.click(view.getByRole("button", { name: "Setup 1 of 1" }));
    expect(view.getByText("Old step")).toBeTruthy();
  });

  test("Show more is drawn only when the host has more rows", () => {
    let asked = 0;
    const view = render(<AgentPlan items={items} onShowMore={() => { asked += 1; }} />);
    fireEvent.click(view.getByRole("button", { name: "Show more" }));
    expect(asked).toBe(1);
    view.rerender(<AgentPlan items={items} />);
    expect(view.queryByRole("button", { name: "Show more" })).toBeNull();
  });
});
