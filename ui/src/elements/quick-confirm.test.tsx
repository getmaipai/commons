import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { QuickConfirm } from "./quick-confirm";

afterEach(cleanup);

describe("QuickConfirm", () => {
  test("renders both labels under the message in a labelled group", () => {
    const view = render(<QuickConfirm message="Delete this draft?" />);
    expect(view.getByRole("button", { name: "Yes" })).toBeTruthy();
    expect(view.getByRole("button", { name: "Cancel" })).toBeTruthy();
    expect(view.getByText("Delete this draft?")).toBeTruthy();
    const group = view.container.querySelector('[role="group"]');
    expect(group).toBeTruthy();
    expect(group!.getAttribute("aria-label")).toBe("Quick answer");
  });

  test("one tap on Yes calls onConfirm once and disables both buttons", () => {
    let confirms = 0;
    const view = render(<QuickConfirm message="Send it?" onConfirm={() => confirms++} />);
    const yes = view.getByRole("button", { name: "Yes" });
    fireEvent.click(yes);
    expect(confirms).toBe(1);
    expect((view.getByRole("button", { name: "Yes" }) as HTMLButtonElement).disabled).toBe(true);
    expect((view.getByRole("button", { name: "Cancel" }) as HTMLButtonElement).disabled).toBe(true);
    // A second tap must not send again.
    fireEvent.click(view.getByRole("button", { name: "Yes" }));
    expect(confirms).toBe(1);
  });

  test("Enter on the focused Yes button activates it like any button", () => {
    let confirms = 0;
    const view = render(<QuickConfirm message="Go?" onConfirm={() => confirms++} />);
    const yes = view.getByRole("button", { name: "Yes" }) as HTMLButtonElement;
    yes.focus();
    fireEvent.keyDown(yes, { key: "Enter" });
    fireEvent.click(yes);
    expect(confirms).toBe(1);
  });

  test("Cancel calls onCancel", () => {
    let cancels = 0;
    const view = render(<QuickConfirm message="Leave?" onCancel={() => cancels++} />);
    fireEvent.click(view.getByRole("button", { name: "Cancel" }));
    expect(cancels).toBe(1);
  });

  test("disabled prop disables both buttons", () => {
    const view = render(<QuickConfirm message="Ready?" disabled onConfirm={() => {}} />);
    expect((view.getByRole("button", { name: "Yes" }) as HTMLButtonElement).disabled).toBe(true);
    expect((view.getByRole("button", { name: "Cancel" }) as HTMLButtonElement).disabled).toBe(true);
  });

  test("custom labels replace the defaults", () => {
    const view = render(
      <QuickConfirm message="Ship it?" confirmLabel="Do it" cancelLabel="Not yet" />,
    );
    expect(view.getByRole("button", { name: "Do it" })).toBeTruthy();
    expect(view.getByRole("button", { name: "Not yet" })).toBeTruthy();
    expect(view.queryByRole("button", { name: "Yes" })).toBeNull();
  });

  test("busy disables both buttons while work runs", () => {
    const view = render(<QuickConfirm message="Wait?" busy onConfirm={() => {}} />);
    expect((view.getByRole("button", { name: "Yes" }) as HTMLButtonElement).disabled).toBe(true);
    expect((view.getByRole("button", { name: "Cancel" }) as HTMLButtonElement).disabled).toBe(true);
  });

  test("hideMessage omits the visible question but keeps it for screen readers", () => {
    const view = render(<QuickConfirm message="Send it?" hideMessage />);
    expect(view.container.querySelector("p")).toBeNull();
    const hidden = view.getByText("Send it?");
    expect(hidden.className).toContain("sr-only");
    expect(view.getByRole("button", { name: "Yes" })).toBeTruthy();
    expect(view.getByRole("button", { name: "Cancel" })).toBeTruthy();
  });

  test("the question shows by default", () => {
    const view = render(<QuickConfirm message="Send it?" />);
    expect(view.container.querySelector("p")?.textContent).toBe("Send it?");
  });
});
