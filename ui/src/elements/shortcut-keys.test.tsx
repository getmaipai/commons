import { describe, expect, test } from "bun:test";
import { render } from "@testing-library/react";
import { ShortcutKeys, formatShortcut } from "./shortcut-keys";

describe("ShortcutKeys", () => {
  test("formats platform-specific labels", () => {
    expect(formatShortcut(["Mod", "Z"], "mac")).toBe("⌘Z");
    expect(formatShortcut(["Mod", "Z"], "win")).toBe("Ctrl+Z");
  });

  test("renders keycaps with slash-separated combinations", () => {
    const view = render(<ShortcutKeys keys={["Mod", "Z", "/", "Shift", "Tab"]} platform="mac" />);
    expect(view.getByLabelText("⌘Z / ⇧⇥")).toBeTruthy();
    expect(view.container.querySelectorAll("kbd")).toHaveLength(4);
    view.unmount();
  });
});
