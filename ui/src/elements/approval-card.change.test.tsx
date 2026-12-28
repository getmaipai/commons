import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { ApprovalCard } from "./approval-card";

afterEach(cleanup);
const base = { state: "request" as const, title: "Change a file", subtitle: "x" };
const slot = (view: ReturnType<typeof render>, name: string) => view.container.querySelector(`[data-slot="${name}"]`);

describe("ApprovalCard changes", () => {
  test("an edit shows the old and the new text", () => {
    const view = render(<ApprovalCard {...base} detail="a.txt" change={{ kind: "edit", complete: true, edits: [{ before: "colour = 1", after: "color = 2" }] }} onDecide={() => {}} />);
    expect(slot(view, "approval-change")!.textContent).toContain("colour = 1");
    expect(slot(view, "approval-change")!.textContent).toContain("color = 2");
  });

  test("a delete shows the count and the unsaved files", () => {
    const view = render(<ApprovalCard {...base} change={{ kind: "delete", complete: true, count: 3, unsaved: ["d/new.txt"] }} onDecide={() => {}} />);
    expect(view.getByText(/3 files/)).toBeTruthy();
    expect(view.getByText("d/new.txt")).toBeTruthy();
  });

  test("a change that cannot be shown whole offers no Allow, by button or number key", () => {
    const calls: string[] = [];
    const view = render(<ApprovalCard {...base} numbered scopes={["once", "session"]} change={{ kind: "delete", complete: false }} onDecide={(d) => calls.push(d)} />);
    expect(view.queryByRole("button", { name: /allow/i })).toBeNull();
    fireEvent.keyDown(document, { key: "1" });
    fireEvent.keyDown(document, { key: "2" });
    expect(calls).toEqual([]);
    fireEvent.click(view.getByRole("button", { name: "Deny" }));
    expect(calls).toEqual(["deny"]);
  });

  test("buttons and number keys do nothing until the arming delay has passed", async () => {
    const calls: string[] = [];
    const view = render(<ApprovalCard {...base} armMs={60} numbered scopes={["once"]} onDecide={(d) => calls.push(d)} />);
    fireEvent.keyDown(document, { key: "1" });
    fireEvent.click(view.getByRole("button", { name: "Allow once" }));
    expect(calls).toEqual([]);
    await waitFor(() => expect((view.getByRole("button", { name: "Allow once" }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.keyDown(document, { key: "1", repeat: true });
    fireEvent.keyDown(document, { key: "1" });
    expect(calls).toEqual(["allow"]);
  });

  test("No, do this instead sends the person's words", () => {
    const said: string[] = [];
    const view = render(<ApprovalCard {...base} onDecide={() => {}} onInstead={(text) => said.push(text)} />);
    fireEvent.click(view.getByRole("button", { name: "No, do this instead" }));
    fireEvent.change(view.getByRole("textbox"), { target: { value: "  use bun  " } });
    fireEvent.click(view.getByRole("button", { name: "Send" }));
    expect(said).toEqual(["use bun"]);
  });

  test("answers are off while one is on its way, and a lost one is said and can be chosen again", async () => {
    let settle: (outcome: "sent" | "lost") => void = () => {};
    const calls: string[] = [];
    const view = render(<ApprovalCard {...base} onDecide={(d) => { calls.push(d); return new Promise<"sent" | "lost">((r) => { settle = r; }); }} />);
    const allow = () => view.getByRole("button", { name: "Allow once" }) as HTMLButtonElement;
    fireEvent.click(allow());
    expect(allow().disabled).toBe(true);
    settle("lost");
    await waitFor(() => expect(view.getByRole("status").textContent).toContain("did not arrive"));
    fireEvent.click(allow());
    expect(calls).toEqual(["allow", "allow"]);
    settle("sent");
    await waitFor(() => expect(view.queryByRole("status")).toBeNull());
  });

  test("look-alike and hidden characters in a command are marked", () => {
    const view = render(<ApprovalCard {...base} markLookalikes detail={"curl https://ex\u0430mple.com\u202e"} onDecide={() => {}} />);
    const marks = [...view.container.querySelectorAll('[data-slot="lookalike"]')].map((m) => m.textContent);
    expect(marks).toEqual(["\u0430", "U+202E"]);
    expect(view.getByText(/look like others or are hidden/)).toBeTruthy();
    cleanup();
    const plain = render(<ApprovalCard {...base} markLookalikes detail="rm café.txt" onDecide={() => {}} />);
    expect(plain.container.querySelector('[data-slot="lookalike"]')).toBeNull();
  });
});
