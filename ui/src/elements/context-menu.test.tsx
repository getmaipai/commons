import { afterEach, describe, expect, test, jest } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { ContextMenu, type ContextMenuItem } from "./context-menu";

afterEach(() => { cleanup(); });

const items: ContextMenuItem[] = [
  { id: "open", label: "Open", shortcut: ["Mod", "O"] },
  { id: "locked", label: "Locked", disabledReason: "Requires a saved item" },
  { id: "delete", label: "Delete", danger: true },
];

describe("ContextMenu", () => {
  test("contextmenu opens items in order", async () => {
    const view = render(<ContextMenu items={items}><button>Target</button></ContextMenu>);
    fireEvent.contextMenu(view.getByRole("button", { name: "Target" }), { clientX: 40, clientY: 60 });
    await waitFor(() => expect(view.getByRole("menu")).toBeTruthy());
    expect([...view.getAllByRole("menuitem")].map((item) => item.querySelector("span.flex-1")?.textContent)).toEqual(["Open", "Locked", "Delete"]);
  });

  test("disabled row exposes its reason and danger row is marked", async () => {
    const select = () => { throw new Error("A disabled item was selected. Remove the disabled interaction before retrying."); };
    const view = render(<ContextMenu items={[{ ...items[1]!, onSelect: select }, items[2]!]}><button>Target</button></ContextMenu>);
    fireEvent.contextMenu(view.getByRole("button", { name: "Target" }));
    const disabled = await view.findByRole("menuitem", { name: "Locked" });
    expect(disabled.getAttribute("aria-disabled")).toBe("true");
    expect(disabled.getAttribute("title")).toBe("Requires a saved item");
    expect(view.getByRole("menuitem", { name: "Delete" }).getAttribute("data-danger")).toBe("");
    fireEvent.click(disabled);
  });

  test("Escape closes and returns focus to target", async () => {
    const view = render(<ContextMenu items={items}><button>Target</button></ContextMenu>);
    const target = view.getByRole("button", { name: "Target" });
    fireEvent.contextMenu(target);
    await view.findByRole("menu");
    fireEvent.keyDown(document.activeElement ?? document.body, { key: "Escape" });
    await waitFor(() => expect(view.queryByRole("menu")).toBeNull());
    expect(document.activeElement).toBe(target);
  });

  test("touch hold opens after 500ms and drift cancels it", async () => {
    jest.useFakeTimers();
    try {
      const view = render(<ContextMenu items={items}><button>Target</button></ContextMenu>);
      const target = view.getByRole("button", { name: "Target" });
      fireEvent.touchStart(target, { touches: [{ clientX: 10, clientY: 10 }] });
      act(() => { jest.advanceTimersByTime(500); });
      await waitFor(() => expect(view.getByRole("menu")).toBeTruthy());
      view.unmount();
      const again = render(<ContextMenu items={items}><button>Target</button></ContextMenu>);
      const secondTarget = again.getByRole("button", { name: "Target" });
      fireEvent.touchStart(secondTarget, { touches: [{ clientX: 10, clientY: 10 }] });
      fireEvent.touchMove(secondTarget, { touches: [{ clientX: 18, clientY: 10 }] });
      act(() => { jest.advanceTimersByTime(500); });
      expect(again.queryByRole("menu")).toBeNull();
      again.unmount();
    } finally { jest.useRealTimers(); }
  });

  test("type-ahead focuses the matching row", async () => {
    const view = render(<ContextMenu items={[{ id: "copy", label: "Copy" }, { id: "rename", label: "Rename" }]}><button>Target</button></ContextMenu>);
    fireEvent.contextMenu(view.getByRole("button", { name: "Target" }));
    const rename = await view.findByRole("menuitem", { name: "Rename" });
    fireEvent.keyDown(view.getByRole("menu"), { key: "r" });
    await waitFor(() => expect(document.activeElement).toBe(rename));
  });
});
