import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ActivityFeed } from "./activity-feed";

afterEach(cleanup);

describe("ActivityFeed", () => {
  test("compact rows are one line and memory notes collapse and expand", () => {
    const { getByText, getAllByText, queryByText } = render(<ActivityFeed label="Activity" density="compact" groups={[{ id: "today", label: "Today", items: [
      { id: "m1", title: "I remembered: buy apples", kind: "memory", tone: "done", time: "2m ago" },
      { id: "m2", title: "I remembered: call Sam", kind: "memory", tone: "done", time: "5m ago" },
      { id: "x", title: "A regular task", tone: "needs_you", time: "now" },
    ]}]} collapseKinds={[{ kind: "memory", label: (n) => `Remembered ${n} things` }]} />);
    expect(getByText("Remembered 2 things")).toBeTruthy();
    expect(queryByText("I remembered: buy apples")).toBeNull();
    fireEvent.click(document.querySelector("button")!);
    expect(getByText("I remembered: buy apples")).toBeTruthy();
    expect(getAllByText("Needs you").length).toBeGreaterThan(0);
  });

  test("defaults preserve the existing grouped rendering", () => {
    const { getByText } = render(<ActivityFeed label="Activity" groups={[{ id: "g", label: "Today", items: [{ id: "x", title: "Task", line: "Details", meta: "Meta", tone: "done" }] }]} />);
    expect(getByText("Details")).toBeTruthy();
    expect(getByText("Meta")).toBeTruthy();
  });
  test("keeps groups and items in the supplied order, names its region, and renders its aside", () => {
    const { getByRole, getByText } = render(<ActivityFeed label="Activity" aside={<div>Summary aside</div>} groups={[
      { id: "later", label: "Yesterday", items: [{ id: "b", title: "Second", tone: "done" }] },
      { id: "first", label: "Today", items: [{ id: "a", title: "First", tone: "needs_you" }, { id: "c", title: "Third", tone: "working" }] },
    ]} />);
    expect(getByRole("region", { name: "Activity" })).toBeTruthy();
    expect(getByText("Summary aside")).toBeTruthy();
    const titles = [...document.querySelectorAll("li")].map((item) => item.textContent?.trim());
    expect(titles).toEqual(["DoneSecond", "Needs youFirst", "WorkingThird"]);
    expect(getByText("Yesterday")).toBeTruthy();
    expect(getByText("Today")).toBeTruthy();
  });

  test("renders every tone label and empty content when there are no groups", () => {
    const { getByText, queryByText } = render(<ActivityFeed label="Activity" empty={<p>Nothing here</p>} groups={[]} />);
    expect(getByText("Nothing here")).toBeTruthy();
    expect(queryByText("Needs you")).toBeNull();
    cleanup();
    const view = render(<ActivityFeed label="Activity" groups={[{ id: "g", label: "Today", items: [
      { id: "1", title: "A", tone: "needs_you" }, { id: "2", title: "B", tone: "working" }, { id: "3", title: "C", tone: "done" }, { id: "4", title: "D", tone: "plain" },
    ]}]} />);
    expect(view.getByText("Needs you")).toBeTruthy();
    expect(view.getByText("Working")).toBeTruthy();
    expect(view.getByText("Done")).toBeTruthy();
  });

  test("Show more announces its collapsed state and the extra rows appear on click", () => {
    const items = [1, 2, 3].map((n) => ({ id: String(n), title: `Row ${n}` }));
    const view = render(<ActivityFeed label="Activity" maxPerDay={2} groups={[{ id: "g", label: "Today", items }]} />);
    const button = view.getByRole("button", { name: "Show more" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(view.queryByText("Row 3")).toBeNull();
    fireEvent.click(button);
    expect(view.getByText("Row 3")).toBeTruthy();
    expect(view.queryByRole("button", { name: "Show more" })).toBeNull();
  });
});
