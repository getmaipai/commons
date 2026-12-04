import { afterEach, expect, test, mock } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { ActivityPopover } from "./activity-popover";
afterEach(cleanup);
test("renders meters only when given and warns at 95 percent", async () => {
  const base = render(<ActivityPopover items={[]} onOpen={() => {}} />); fireEvent.click(base.getByRole("button", { name: "Activity" }));
  await waitFor(() => expect(base.getByText("Nothing is running.")).toBeTruthy()); expect(base.queryByText("This computer")).toBeNull(); cleanup();
  const view = render(<ActivityPopover items={[]} onOpen={() => {}} meters={{ memory: { used: 95, total: 100 } }} />); fireEvent.click(view.getByRole("button", { name: "Activity" }));
  await waitFor(() => expect(document.querySelector('[data-level="warn"]')).toBeTruthy());
});
test("requires two presses to stop a task", async () => {
  const onStop = mock(() => {}); const view = render(<ActivityPopover items={[{ id: "one", state: "running", title: "Making", progress: 42 }]} onOpen={() => {}} onStop={onStop} />);
  fireEvent.click(view.getByRole("button", { name: /Activity/ })); await waitFor(() => expect(view.getByText("Making")).toBeTruthy());
  fireEvent.click(view.getAllByRole("button", { name: "Stop" })[0]!); expect(onStop).not.toHaveBeenCalled();
  expect(view.getByText("Stop this task?")).toBeTruthy(); fireEvent.click(view.getAllByRole("button", { name: "Stop" }).at(-1)!); expect(onStop).toHaveBeenCalledWith("one");
});
