import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { ChatHeader } from "@/kit/elements/chat-header";


afterEach(cleanup);

const choices = Array.from({ length: 6 }, (_, index) => ({ value: `${index}`, label: `Choice ${index}` }));
const openPicker = (trigger: HTMLElement) => act(() => {
  fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false, pointerId: 1 });
  fireEvent.click(trigger);
});

describe("ChatHeader polish props", () => {
  test("passes the optional search placeholder to the picker input", () => {
    const { getByRole } = render(<ChatHeader name="Marlow" media={<span />} identityChoices={choices} identitySearchLabel="Search companions" identitySearchPlaceholder="Find a companion" />);
    openPicker(getByRole("button", { name: "Change companion" }));
    expect((getByRole("textbox", { name: "Search companions" }) as HTMLInputElement).placeholder).toBe("Find a companion");
  });

  test("pins the footer after a separately scrolling choices region", () => {
    const { getByRole } = render(<ChatHeader name="Marlow" media={<span />} identityChoices={choices} pinPickerFooter identityFooter={<a href="/manage">Manage companions</a>} />);
    openPicker(getByRole("button", { name: "Change companion" }));
    const footer = getByRole("link", { name: "Manage companions" });
    const scrollRegion = getByRole("menu").querySelector("[data-picker-scroll-region]");
    expect(scrollRegion).toBeTruthy();
    expect(scrollRegion?.className).toContain("overflow-y-auto");
    expect(scrollRegion?.contains(footer)).toBe(false);
    expect(footer.parentElement?.parentElement).not.toBe(scrollRegion);
  });

  test("uses the whole identity row as picker trigger when requested", async () => {
    const { getByRole, findByRole, queryByRole } = render(<ChatHeader name="Marlow" media={<span>portrait</span>} identityChoices={choices} identityOpensPicker onOpenIdentity={() => {}} />);
    const trigger = getByRole("button", { name: "Change companion" });
    expect(trigger.textContent).toContain("Marlow");
    expect(trigger.textContent).toContain("portrait");
    expect(queryByRole("button", { name: "Open Marlow" })).toBeNull();
    openPicker(trigger);
    expect(await findByRole("menu")).toBeTruthy();
  });

  test("gives the companion pill end spacing", () => {
    const { getByRole } = render(<ChatHeader name="Marlow" media={<span />} onOpenCompanionPane={() => {}} onMenu={() => {}} end={<button type="button">Overflow</button>} />);
    expect(getByRole("button", { name: "Companion settings" }).className).toContain("me-2");
  });
});
