import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ChatHeader } from "@/kit/elements/chat-header";
import "../../tests/preload";

afterEach(cleanup);

describe("ChatHeader companion pane pill", () => {
  test("renders one pill button containing the companion name and opens the pane", () => {
    let opened = 0;
    const { getByRole, queryByRole } = render(<ChatHeader name="Marlow" media={<span>portrait</span>} identityMenu={<span>Choose another</span>} onOpenCompanionPane={() => opened++} />);
    const pill = getByRole("button", { name: "Companion settings" });
    expect(pill.textContent).toContain("Marlow");
    expect(pill.textContent).toContain("portrait");
    fireEvent.click(pill);
    expect(opened).toBe(1);
    expect(queryByRole("menu")).toBeNull();
    expect(queryByRole("listbox")).toBeNull();
  });

  test("reflects companionPane state through aria-expanded", () => {
    const { getByRole, rerender } = render(<ChatHeader name="Marlow" media={<span />} onOpenCompanionPane={() => {}} companionPane="closed" />);
    const pill = getByRole("button", { name: "Companion settings" });
    expect(pill.getAttribute("aria-expanded")).toBe("false");
    rerender(<ChatHeader name="Marlow" media={<span />} onOpenCompanionPane={() => {}} companionPane="open" />);
    expect(getByRole("button", { name: "Companion settings" }).getAttribute("aria-expanded")).toBe("true");
  });

  test("uses a native button for Enter and Space activation", () => {
    const { getByRole } = render(<ChatHeader name="Marlow" media={<span />} onOpenCompanionPane={() => {}} />);
    expect(getByRole("button", { name: "Companion settings" }).tagName).toBe("BUTTON");
  });

  test("lets the pill button and status text shrink inside the slot", () => {
    const { getByRole } = render(<ChatHeader name="Marlow" media={<span />} activityLine="A very long status that should truncate inside the companion pill" onOpenCompanionPane={() => {}} />);
    const pill = getByRole("button", { name: "Companion settings" });
    const buttonClasses = pill.className.split(/\s+/);
    expect(buttonClasses).not.toContain("shrink-0");
    expect(buttonClasses).toContain("min-w-0");
    expect(buttonClasses).toContain("overflow-hidden");
    expect(buttonClasses).toContain("max-w-full");
    expect(pill.querySelector("span.truncate.text-xs")).not.toBeNull();
    expect(pill.querySelector("svg.shrink-0")).not.toBeNull();
  });

  test("keeps the legacy switcher when no pane handler is supplied", async () => {
    const { getByRole, findByText } = render(<ChatHeader name="Marlow" media={<span />} identityMenu={<span>Choose another</span>} />);
    const trigger = getByRole("button", { name: "Change companion" });
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerId: 1 });
    fireEvent.click(trigger);
    expect(await findByText("Choose another")).toBeTruthy();
  });
});
