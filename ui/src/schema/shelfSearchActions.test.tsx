import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { stubMatchMedia } from "../../tests/stubMatchMedia";
import { calls, hub, mountBlock, parseNode } from "../../tests/blockHarness";

const realMatchMedia = window.matchMedia;
beforeEach(() => stubMatchMedia({}));
afterEach(() => { cleanup(); window.matchMedia = realMatchMedia; });

describe("media_shelf search", () => {
  test("filters bound rows case-insensitively and shows the plain no-match line", async () => {
    hub({ items: [{ id: "1", title: "Blue Harbor", owner: "Iris" }, { id: "2", title: "Red Hills", owner: "Nova" }] });
    const view = mountBlock(parseNode({ type: "media_shelf", bind: { source: "package", path: "items" }, item_key_field: "id", item_label_field: "title", item_media_field: "image", search: { placeholder: "Search pictures", fields: ["title", "owner"] }, empty_state: { type: "empty_state", icon: "image", text: "No pictures" } }));
    const input = await view.findByPlaceholderText("Search pictures");
    fireEvent.change(input, { target: { value: "IRIS" } });
    await waitFor(() => expect(view.getByText("Blue Harbor")).toBeTruthy());
    expect(view.queryByText("Red Hills")).toBeNull();
    fireEvent.change(input, { target: { value: "missing" } });
    expect(await view.findByText("Nothing matches")).toBeTruthy();
  });
});

describe("item actions", () => {
  test("accept share_with, choose and download declarations", () => {
    const node = parseNode({ type: "media_shelf", bind: { source: "package", path: "items" }, item_key_field: "id", item_label_field: "title", item_media_field: "image", row_actions: [
      { icon: "share", label: "Share with", action: { share_with: { kind: "picture", id: "{id}" } } },
      { icon: "folder", label: "Add to collection", action: { choose: { bind: { source: "package", path: "collections" }, item_key_field: "id", item_label_field: "name", title: "Add to collection", empty_state: "No collections", then: { call: { target: "/api/plugins/pictures/add", args: { id: "{id}" } } } } } },
      { icon: "download", label: "Download", action: { download: { media_id: "{media_id}", filename_field: "filename" } } },
    ] });
    expect(node).toBeTruthy();
  });

  test("a row opens ShareDialog through the host and choose passes the selection in call args", async () => {
    hub({ items: [{ id: "picture-7", title: "Harbor", image: "/harbor.jpg", media_id: "media-7", filename: "Harbor.png" }] });
    const shareWith = mock(() => {});
    const choose = mock(async () => ({ id: "collection-2", name: "Favorites" }));
    const node = parseNode({ type: "media_shelf", bind: { source: "package", path: "items" }, orientation: "vertical", item_key_field: "id", item_label_field: "title", item_media_field: "image", row_actions: [
      { icon: "share", label: "Share with", action: { share_with: { kind: "picture", id: "{id}" } } },
      { icon: "folder", label: "Add to collection", action: { choose: { bind: { source: "package", path: "collections" }, item_key_field: "id", item_label_field: "name", title: "Add to collection", empty_state: "No collections", then: { call: { target: "/api/plugins/videos/add", args: { picture_id: "{id}" } } } } } },
      { icon: "download", label: "Download", action: { download: { media_id: "{media_id}", filename_field: "filename" } } },
    ] });
    const view = mountBlock(node, { host: { onPlay: () => {}, shareWith, choose } });
    fireEvent.click(await view.findByRole("button", { name: /Share with: Harbor/ }));
    expect(shareWith).toHaveBeenCalledWith({ kind: "picture", id: "picture-7" });
    fireEvent.click(view.getByRole("button", { name: /Add to collection: Harbor/ }));
    await waitFor(() => expect(calls.some((call) => call.url.endsWith("/add") && (call.body as Record<string, unknown>)?.choice !== undefined)).toBe(true));
    const originalClick = HTMLAnchorElement.prototype.click;
    const clicked = mock(function (this: HTMLAnchorElement) { expect(this.download).toBe("Harbor.png"); expect(this.href).toContain("/api/media/media-7/file"); });
    HTMLAnchorElement.prototype.click = clicked;
    try {
      fireEvent.click(view.getByRole("button", { name: /Download: Harbor/ }));
      await waitFor(() => expect(clicked).toHaveBeenCalledTimes(1));
    } finally { HTMLAnchorElement.prototype.click = originalClick; }
  });
});
