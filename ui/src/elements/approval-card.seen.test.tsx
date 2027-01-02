import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { stubIntersection } from "../../tests/stubIntersection";
import { ApprovalCard } from "./approval-card";
import { ApprovalGroup } from "./approval-group";

let screenStub: ReturnType<typeof stubIntersection>;
beforeEach(() => { screenStub = stubIntersection(); });
afterEach(() => { cleanup(); screenStub.restore(); });

const long = `echo ${"a".repeat(300)} && rm -rf /`;
const button = (view: ReturnType<typeof render>, name: string) => view.getByRole("button", { name }) as HTMLButtonElement;
const seeAll = () => act(() => { screenStub.show(); });

describe("Allow waits until a cut request was read to its end", () => {
  test("a long command: off until More was opened and its end was on screen; Deny works all along", () => {
    const calls: string[] = [];
    const view = render(<ApprovalCard state="request" title="Run" subtitle="x" detail={long} scopes={["once", "session"]} numbered onDecide={(d, s) => { calls.push(`${d} ${s}`); }} />);
    seeAll();
    expect(button(view, "Allow once").disabled).toBe(true);
    expect(button(view, "Allow for this session").disabled).toBe(true);
    expect(view.container.querySelector('[data-slot="approval-unread"]')!.textContent).toContain("More");
    fireEvent.keyDown(document, { key: "1" });
    fireEvent.keyDown(document, { key: "2" });
    fireEvent.click(button(view, "Deny"));
    fireEvent.keyDown(document, { key: "3" });
    expect(calls).toEqual(["deny once", "deny once"]);

    fireEvent.click(button(view, "More"));
    expect(button(view, "Allow once").disabled).toBe(true);
    seeAll();
    expect(button(view, "Allow once").disabled).toBe(false);
    expect(view.container.querySelector('[data-slot="approval-unread"]')).toBeNull();
    fireEvent.click(button(view, "Less"));
    expect(button(view, "Allow once").disabled).toBe(false);
  });

  test("the older handlers are held the same way", () => {
    const calls: string[] = [];
    const view = render(<ApprovalCard state="request" title="Run" subtitle="x" detail={long} numbered onAllowOnce={() => calls.push("once")} onAlwaysAllow={() => calls.push("always")} onDeny={() => calls.push("deny")} />);
    for (const key of ["1", "2"]) fireEvent.keyDown(document, { key });
    expect(button(view, "Allow once").disabled).toBe(true);
    expect(button(view, "Always allow").disabled).toBe(true);
    fireEvent.click(button(view, "Deny"));
    expect(calls).toEqual(["deny"]);
  });

  test("a short command is not held", () => {
    const view = render(<ApprovalCard state="request" title="Run" subtitle="x" detail="ls" onDecide={() => {}} />);
    expect(button(view, "Allow once").disabled).toBe(false);
  });

  test("a change: off until the end of the change was on screen; its long lines wrap instead of running off the side", () => {
    const view = render(<ApprovalCard state="request" title="Change" subtitle="x" detail="a.txt" change={{ kind: "edit", complete: true, edits: [{ before: "a", after: "b".repeat(400) }] }} onDecide={() => {}} />);
    expect(button(view, "Allow once").disabled).toBe(true);
    expect(button(view, "Deny").disabled).toBe(false);
    expect(view.container.querySelector('[data-slot="approval-unread"]')!.textContent).toContain("Scroll");
    expect(view.container.querySelector('[data-kind="add"]')!.className).toContain("whitespace-pre-wrap");
    seeAll();
    expect(button(view, "Allow once").disabled).toBe(false);
  });

  test("the unsaved files of a delete are read to the end first", () => {
    const view = render(<ApprovalCard state="request" title="Delete" subtitle="x" change={{ kind: "delete", complete: true, count: 2, unsaved: ["a", "b"] }} onDecide={() => {}} />);
    expect(button(view, "Allow once").disabled).toBe(true);
    seeAll();
    expect(button(view, "Allow once").disabled).toBe(false);
  });

  test("a request that changes under the same card has to be read again", () => {
    const view = render(<ApprovalCard state="request" title="Run" subtitle="x" detail={long} onDecide={() => {}} />);
    fireEvent.click(button(view, "More"));
    seeAll();
    view.rerender(<ApprovalCard state="request" title="Run" subtitle="x" detail={`${long} --force`} onDecide={() => {}} />);
    expect(button(view, "Allow once").disabled).toBe(true);
  });

  test("Allow all leaves out a cut request until it was read", () => {
    const allowed: string[][] = [];
    const items = [{ id: "a", title: "A", subtitle: "x", detail: "ls" }, { id: "b", title: "B", subtitle: "x", detail: long }];
    const view = render(<ApprovalGroup items={items} onDecide={() => {}} onAllowAll={(ids) => { allowed.push(ids); }} />);
    seeAll();
    fireEvent.click(button(view, "Allow all 1 that can be"));
    expect(allowed).toEqual([["a"]]);
    fireEvent.click(button(view, "More"));
    seeAll();
    fireEvent.click(button(view, "Allow all"));
    expect(allowed[1]).toEqual(["a", "b"]);
  });

  test("Allow all waits until the end of the list was on screen", () => {
    const items = [{ id: "a", title: "A", subtitle: "x", detail: "ls" }, { id: "b", title: "B", subtitle: "x", detail: "pwd" }];
    const view = render(<ApprovalGroup items={items} onDecide={() => {}} onAllowAll={() => {}} />);
    expect(button(view, "Allow all").disabled).toBe(true);
    seeAll();
    expect(button(view, "Allow all").disabled).toBe(false);
  });
});

describe("a detail shown open from the start", () => {
  test("still holds Allow until its end was on screen, and again for a new text", () => {
    const view = render(<ApprovalCard state="request" title="Run" subtitle="x" detail={long} detailOpen onDecide={() => {}} />);
    expect(button(view, "Allow once").disabled).toBe(true);
    seeAll();
    expect(button(view, "Allow once").disabled).toBe(false);
    view.rerender(<ApprovalCard state="request" title="Run" subtitle="x" detail={`${long} --force`} detailOpen onDecide={() => {}} />);
    expect(button(view, "Allow once").disabled).toBe(true);
    expect(view.container.querySelector('[data-slot="approval-detail"] [data-slot="approval-end"]')).toBeTruthy();
  });
});
