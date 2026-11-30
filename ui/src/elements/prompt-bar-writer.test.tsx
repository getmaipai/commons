import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { PromptBar, type PromptBarWriter } from "./prompt-bar";

afterEach(cleanup);

const writerOf = (over: Partial<PromptBarWriter> = {}): PromptBarWriter => ({ busy: false, written: false, onWrite: () => {}, onUndo: () => {}, ...over });

describe("PromptBar writer (WRITE-IT-01)", () => {
  test("a Write it for me button asks the writer; with words it says better", () => {
    const calls: boolean[] = [];
    const empty = render(<PromptBar label="Describe" value="" onValueChange={() => {}} onSubmit={() => {}} writer={writerOf({ onWrite: (a) => calls.push(a) })} />);
    fireEvent.click(empty.getByRole("button", { name: "Write it for me" }));
    expect(calls).toEqual([false]);
    empty.unmount();
    const typed = render(<PromptBar label="Describe" value="a dog" onValueChange={() => {}} onSubmit={() => {}} writer={writerOf()} />);
    expect(typed.getByRole("button", { name: "Write it better for me" })).toBeTruthy();
  });

  test("Make on an empty box writes first and makes nothing", () => {
    let made = 0; const writes: boolean[] = [];
    const { getByRole } = render(<PromptBar label="Describe" value="" onValueChange={() => {}} onSubmit={() => { made += 1; }} writer={writerOf({ onWrite: (a) => writes.push(a) })} />);
    const make = getByRole("button", { name: "Make" });
    expect(make).not.toBeDisabled();
    fireEvent.click(make);
    expect(made).toBe(0);
    expect(writes).toEqual([false]);
  });

  test("Make with words still makes", () => {
    let made = 0;
    const { getByRole } = render(<PromptBar label="Describe" value="a dog runs" onValueChange={() => {}} onSubmit={() => { made += 1; }} writer={writerOf()} />);
    fireEvent.click(getByRole("button", { name: "Make" }));
    expect(made).toBe(1);
  });

  test("written text is marked, with Undo and Write another", () => {
    const calls: string[] = [];
    const { getByText, getByRole } = render(<PromptBar label="Describe" value="A dog runs." onValueChange={() => {}} onSubmit={() => {}} writer={writerOf({ written: true, onUndo: () => calls.push("undo"), onWrite: (a) => calls.push(a ? "another" : "write") })} />);
    expect(getByText("Written for you")).toBeTruthy();
    fireEvent.click(getByRole("button", { name: "Undo" }));
    fireEvent.click(getByRole("button", { name: "Write another" }));
    expect(calls).toEqual(["undo", "another"]);
  });

  test("busy shows a status, and an error shows as an alert", () => {
    const { getByRole, rerender } = render(<PromptBar label="Describe" value="" onValueChange={() => {}} onSubmit={() => {}} writer={writerOf({ busy: true })} />);
    expect(getByRole("status").textContent).toContain("Writing it for you");
    rerender(<PromptBar label="Describe" value="" onValueChange={() => {}} onSubmit={() => {}} writer={writerOf({ error: "The writer is not ready yet." })} />);
    expect(getByRole("alert").textContent).toContain("not ready");
  });
});
