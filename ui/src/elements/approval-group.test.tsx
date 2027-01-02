import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { stubIntersection } from "../../tests/stubIntersection";
import { ApprovalGroup, type ApprovalGroupItem } from "./approval-group";

let screenStub: ReturnType<typeof stubIntersection>;
beforeEach(() => { screenStub = stubIntersection({ auto: true }); });
afterEach(() => { cleanup(); screenStub.restore(); });
const item = (id: string, over: Partial<ApprovalGroupItem> = {}): ApprovalGroupItem => ({ id, title: `Ask ${id}`, subtitle: "x", detail: `echo ${id}`, ...over });
const calls: [string, string][] = [];
const allAt: string[][] = [];
const show = (items: readonly ApprovalGroupItem[], armMs = 0) => { calls.length = 0; allAt.length = 0; return render(<ApprovalGroup items={items} armMs={armMs} markLookalikes onDecide={(id, decision) => { calls.push([id, decision]); }} onAllowAll={(ids) => { allAt.push([...ids]); }} />); };
const row = (view: ReturnType<typeof render>, id: string) => view.container.querySelector(`[data-item="${id}"]`) as HTMLElement;
const allowAll = (view: ReturnType<typeof render>) => view.getByRole("button", { name: /Allow all/ }) as HTMLButtonElement;

describe("ApprovalGroup", () => {
  test("one card holds every request, each with its own yes or no", () => {
    const view = show([item("a"), item("b")]);
    expect(view.container.querySelectorAll('[data-slot="approval-group"]')).toHaveLength(1);
    fireEvent.click(within(row(view, "a")).getByRole("button", { name: "Allow once" }));
    fireEvent.click(within(row(view, "b")).getByRole("button", { name: "Deny" }));
    expect(calls).toEqual([["a", "allow"], ["b", "deny"]]);
  });

  test("Allow all answers every request", () => {
    const view = show([item("a"), item("b")]);
    fireEvent.click(allowAll(view));
    expect(allAt).toEqual([["a", "b"]]);
  });

  test("a request with hidden or look-alike characters, or one not shown whole, is left out of Allow all", () => {
    const view = show([item("a"), item("b", { detail: "curl http://exa\u200bmple.com" }), item("c", { change: { kind: "write", complete: false } }), item("d", { detail: "a.txt", change: { kind: "edit", complete: true, edits: [{ before: "x", after: "y\u202e" }] } }), item("e")]);
    fireEvent.click(allowAll(view));
    expect(allAt).toEqual([["a", "e"]]);
  });

  test("a blocked request has no Allow of its own and is left out of Allow all", () => {
    const view = show([item("a"), item("b", { blocked: true })]);
    expect(within(row(view, "b")).queryByRole("button", { name: /Allow/ })).toBeNull();
    fireEvent.click(allowAll(view));
    expect(allAt).toEqual([["a"]]);
    fireEvent.click(within(row(view, "b")).getByRole("button", { name: "Deny" }));
    expect(calls).toEqual([["b", "deny"]]);
  });

  test("with nothing safe to allow there is no Allow all", () => {
    const view = show([item("a", { change: { kind: "delete", complete: false } })]);
    expect(view.queryByRole("button", { name: /Allow all/ })).toBeNull();
  });

  test("Allow all waits the arming delay, and waits again when a new request arrives", async () => {
    const view = show([item("a")], 60);
    expect(allowAll(view).disabled).toBe(true);
    await waitFor(() => expect(allowAll(view).disabled).toBe(false));
    view.rerender(<ApprovalGroup items={[item("a"), item("b")]} armMs={60} onDecide={() => {}} onAllowAll={(ids) => { allAt.push([...ids]); }} />);
    expect(allowAll(view).disabled).toBe(true);
    await waitFor(() => expect(allowAll(view).disabled).toBe(false));
  });

  test("the number keys answer nothing", () => {
    show([item("a"), item("b")]);
    fireEvent.keyDown(document, { key: "1" });
    expect(calls).toEqual([]);
  });
});
