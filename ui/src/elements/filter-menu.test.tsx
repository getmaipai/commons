import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { FilterMenu } from "./filter-menu";

afterEach(cleanup);
const groups = [
  { id: "kind", label: "Kind", value: undefined, options: [{ value: "chat", label: "Chat" }, { value: "code", label: "Code" }] },
  { id: "project", label: "Project", value: undefined, options: [] },
  { id: "state", label: "State", value: "working", options: [{ value: "working", label: "Working" }] },
];

describe("FilterMenu", () => {
  test("opens a menu of the groups that have options and reports a choice", async () => {
    const onChange = mock(() => {});
    const view = render(<FilterMenu label="Filter" groups={groups} onChange={onChange} />);
    fireEvent.keyDown(view.getByRole("button", { name: "Filter" }), { key: "Enter" });
    expect(await view.findByText("Kind")).toBeTruthy();
    expect(view.queryByText("Project")).toBeNull();
    fireEvent.click(await view.findByText("Code"));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith("kind", "code"));
  });
  test("All clears a group", async () => {
    const onChange = mock(() => {});
    const view = render(<FilterMenu label="Filter" groups={groups} onChange={onChange} />);
    fireEvent.keyDown(view.getByRole("button", { name: "Filter" }), { key: "Enter" });
    const alls = await view.findAllByText("All");
    fireEvent.click(alls[1]!);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith("state", undefined));
  });
  test("a dot marks an active filter", () => {
    const on = render(<FilterMenu label="Filter" groups={groups} onChange={() => {}} />);
    expect(on.container.querySelector("[data-slot=filter-menu-dot]")).toBeTruthy();
    cleanup();
    const off = render(<FilterMenu label="Filter" groups={[groups[0]!]} onChange={() => {}} />);
    expect(off.container.querySelector("[data-slot=filter-menu-dot]")).toBeNull();
  });
});
