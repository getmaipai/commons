import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { useState } from "react";
import { ShortcutSheet } from "./shortcut-sheet";

afterEach(cleanup);

const tabs = [
  { id: "general", label: "General", groups: [{ heading: "Navigation", rows: [{ label: "Open search", keys: ["Mod", "K"] }, { label: "Move results", keys: ["ArrowUp", "/", "ArrowDown"] }] }] },
  { id: "editing", label: "Editing", groups: [{ heading: "Changes", rows: [{ label: "Undo", keys: ["Mod", "Z"] }] }] },
];

test("search filters rows, tabs switch content, keycaps render, and Escape restores focus", async () => {
  function Harness() {
    const [open, setOpen] = useState(false);
    return <><button type="button" onClick={() => setOpen(true)}>Show shortcuts</button><ShortcutSheet open={open} onOpenChange={setOpen} tabs={tabs} title="Keyboard shortcuts" /></>;
  }
  const view = render(<Harness />);
  const opener = view.getByRole("button", { name: "Show shortcuts" });
  opener.focus();
  fireEvent.click(opener);
  expect(await view.findByRole("dialog", { name: "Keyboard shortcuts" })).toBeTruthy();
  expect(view.getByText("Open search")).toBeTruthy();
  expect(view.getAllByRole("tab")).toHaveLength(2);
  expect(document.querySelectorAll('[data-slot="shortcut-keys"] kbd').length).toBeGreaterThan(0);
  fireEvent.click(view.getByRole("tab", { name: "Editing" }));
  expect(view.getByText("Undo")).toBeTruthy();
  fireEvent.click(view.getByRole("tab", { name: "General" }));
  fireEvent.change(view.getByRole("textbox", { name: "Search shortcuts" }), { target: { value: "search" } });
  expect(view.getByText("Open search")).toBeTruthy();
  expect(view.queryByText("Move results")).toBeNull();
  fireEvent.change(view.getByRole("textbox", { name: "Search shortcuts" }), { target: { value: "no match" } });
  expect(view.getByText("Nothing matches. Try fewer words.")).toBeTruthy();
  fireEvent.change(view.getByRole("textbox", { name: "Search shortcuts" }), { target: { value: "" } });
  fireEvent.click(view.getByRole("tab", { name: "Editing" }));
  expect(view.getByRole("tab", { name: "Editing" }).getAttribute("aria-selected")).toBe("true");
  fireEvent.keyDown(document, { key: "Escape", code: "Escape" });
  await waitFor(() => expect(view.queryByRole("dialog", { name: "Keyboard shortcuts" })).toBeNull());
  await waitFor(() => expect(document.activeElement).toBe(opener));
});
