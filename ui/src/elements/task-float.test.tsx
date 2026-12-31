import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { TaskFloat } from "./task-float";

afterEach(cleanup);

test("shows the number of additional jobs", () => {
  const view = render(<TaskFloat jobs={[{ id: "1", title: "First" }, { id: "2", title: "Second" }, { id: "3", title: "Third" }]} onOpen={() => {}} onStop={() => {}} />);
  expect(view.getByText("+2")).toBeTruthy();
});

test("a waiting item says Needs you, with no spinner, and is hidden rather than stopped", () => {
  const view = render(<TaskFloat jobs={[{ id: "1", title: "Okay", state: "waiting" }]} onOpen={() => {}} onStop={() => {}} />);
  expect(view.getByText("Needs you")).toBeTruthy();
  expect(view.queryByText("Working")).toBeNull();
  expect(view.queryByRole("progressbar")).toBeNull();
  expect(view.getByRole("button", { name: "Hide Okay" })).toBeTruthy();
});

test("leaves room for an open side pane", () => {
  const view = render(<TaskFloat jobs={[{ id: "1", title: "First" }]} onOpen={() => {}} onStop={() => {}} endInset="22rem" />);
  expect(view.container.querySelector<HTMLElement>('[data-slot="task-float"]')!.style.insetInlineEnd).toContain("22rem");
});
