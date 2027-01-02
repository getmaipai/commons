// The background list: a run that can be stopped carries its own Stop; the others carry none.
import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { BackgroundInbox, type BackgroundRun } from "./background-inbox";

afterEach(() => cleanup());

const runs: BackgroundRun[] = [
  { id: "a", title: "bun run dev", state: "running", elapsed: "", stoppable: true },
  { id: "b", title: "watch log", state: "running", elapsed: "" },
];

describe("BackgroundInbox stop", () => {
  test("only a stoppable run has Stop, and it names the run", () => {
    const stopped: string[] = [];
    const view = render(<BackgroundInbox runs={runs} heading="In the background" onStop={(id) => stopped.push(id)} />);
    expect(view.getByText("In the background")).toBeTruthy();
    expect(view.queryByRole("button", { name: "Stop watch log" })).toBeNull();
    fireEvent.click(view.getByRole("button", { name: "Stop bun run dev" }));
    expect(stopped).toEqual(["a"]);
  });
  test("without onStop there is no button", () => {
    const view = render(<BackgroundInbox runs={runs} />);
    expect(view.queryByRole("button")).toBeNull();
  });
});
