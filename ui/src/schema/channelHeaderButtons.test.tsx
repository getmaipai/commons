// The channel header's icon buttons: one per declared action, named by its label, hidden when its show_when_field is empty.
import { afterEach, beforeEach, expect, test } from "bun:test";
import { cleanup, waitFor } from "@testing-library/react";
import { stubMatchMedia } from "../../tests/stubMatchMedia";
import { hub, mountBlock, parseNode } from "../../tests/blockHarness";

const realMatchMedia = window.matchMedia;
const originalFetch = globalThis.fetch;
beforeEach(() => stubMatchMedia({}));
afterEach(() => { cleanup(); window.matchMedia = realMatchMedia; globalThis.fetch = originalFetch; });

test("buttons draw by label and skip an empty show_when_field", async () => {
  hub({ checks: { title: "Bramble Workshop", share: "/apps/video/x" } });
  const view = mountBlock(parseNode({
    type: "channel_header", bind: { source: "package", path: "checks" }, name_field: "title",
    buttons: [
      { icon: "share", label: "Share channel", show_when_field: "share", action: { navigate: { to: "/apps/video" } } },
      { icon: "settings-2", label: "Channel settings", show_when_field: "settings", action: { navigate: { to: "/apps/video" } } },
    ],
  }));
  await waitFor(() => expect(view.getByRole("button", { name: "Share channel" })).toBeTruthy());
  expect(view.queryByRole("button", { name: "Channel settings" })).toBeNull();
});
