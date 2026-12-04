import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { TaskFloat } from "./task-float";

afterEach(cleanup);

test("shows the number of additional jobs", () => {
  const view = render(<TaskFloat jobs={[{ id: "1", title: "First" }, { id: "2", title: "Second" }, { id: "3", title: "Third" }]} onOpen={() => {}} onStop={() => {}} />);
  expect(view.getByText("+2")).toBeTruthy();
});
