import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { PlayerActions } from "@/kit/schema/PlayerActions";

afterEach(cleanup);

const call = (target: string) => ({ call: { target } });
const actions = [
  { label: "Like", icon: "thumbs-up", action: call("/like") },
  { label: "Watch later", menu: "Save", menu_icon: "bookmark", action: call("/later") },
  { label: "Share", icon: "share", action: call("/share") },
  { label: "Open original", menu: "More", action: call("/open") },
  { label: "Download", menu: "Save", action: call("/download") },
];
const quality = { options_field: "options", value_field: "height", action: call("/quality") };

describe("player action menus", () => {
  test("actions that name a menu share one button, and quality moves into the last menu", () => {
    const view = render(<PlayerActions actions={actions as never} quality={quality as never} item={{ options: [{ label: "1080p", value: 1080 }], height: 1080 }} dispatch={() => {}} />);
    const names = [...view.container.querySelectorAll("[data-slot=player-actions] button")].map((button) => button.getAttribute("aria-label") ?? button.textContent);
    expect(names).toEqual(["Like", "Save", "Share", "More"]);
    fireEvent.keyDown(view.getByRole("button", { name: "More" }), { key: "Enter" });
    expect(view.getByText("Open original")).toBeTruthy();
    expect(view.getByText("Quality: 1080p")).toBeTruthy();
  });
});
