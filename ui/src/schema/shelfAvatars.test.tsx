import { afterEach, describe, expect, test } from "bun:test";
import { cleanup } from "@testing-library/react";
import { hub, mountBlock, parseNode } from "../../tests/blockHarness";

afterEach(() => cleanup());

describe("channel avatars and eager shelf images", () => {
  test("an empty address uses the named initial, while no name field keeps the old markup", async () => {
    hub({ items: [{ id: "1", title: "Track", art: "/art.jpg", avatar: "", channel: "Moss Radio" }] });
    const base = { type: "media_shelf", bind: { source: "package", path: "items" }, item_key_field: "id", item_label_field: "title", item_media_field: "art", item_avatar_field: "avatar" };
    const withName = mountBlock(parseNode({ ...base, item_avatar_name_field: "channel" }));
    await withName.findByText("Track");
    expect(withName.container.querySelector('[data-slot="shelf-avatar-caption"] [data-slot="safe-image-initial"]')?.textContent).toBe("M");
    withName.unmount();
    const oldMarkup = mountBlock(parseNode(base));
    await oldMarkup.findByText("Track");
    expect(oldMarkup.container.querySelector('[data-slot="shelf-avatar-caption"]')).toBeNull();
  });

  test("eager_count marks only the first two rows eager and high priority", async () => {
    hub({ items: [1, 2, 3].map((id) => ({ id: String(id), title: `Track ${id}`, art: `/art-${id}.jpg`, avatar: `/avatar-${id}.jpg`, channel: `Name ${id}` })) });
    const view = mountBlock(parseNode({ type: "media_shelf", bind: { source: "package", path: "items" }, item_key_field: "id", item_label_field: "title", item_media_field: "art", item_avatar_field: "avatar", item_avatar_name_field: "channel", eager_count: 2 }));
    await view.findByText("Track 3");
    const imgs = [...view.container.querySelectorAll("img")];
    expect(imgs).toHaveLength(6);
    expect(imgs.filter((img) => img.loading === "eager")).toHaveLength(4);
    expect(imgs.filter((img) => img.getAttribute("fetchpriority") === "high")).toHaveLength(4);
    expect(imgs.filter((img) => img.loading === "lazy")).toHaveLength(2);
  });

  test("channel_header renders the shared channel row and initial", async () => {
    hub({ channel: [{ id: "c1", name: "Silver Pine", avatar: "" }] });
    const view = mountBlock(parseNode({ type: "channel_header", bind: { source: "package", path: "channel" }, name_field: "name", avatar_field: "avatar" }));
    await view.findByText("Silver Pine");
    expect(view.container.querySelector('[data-slot="player-channel"] [data-slot="safe-image-initial"]')?.textContent).toBe("S");
  });

  test("channel_header with no banner and no avatar draws the channel row and no picture", async () => {
    hub({ channel: [{ id: "c1", name: "Silver Pine", banner: "" }] });
    const view = mountBlock(parseNode({ type: "channel_header", bind: { source: "package", path: "channel" }, name_field: "name", banner_field: "banner" }));
    await view.findByText("Silver Pine");
    expect(view.container.querySelector('[data-slot="channel-header"]')?.getAttribute("data-banner")).toBe("false");
    expect(view.container.querySelector('[data-slot="channel-header"] img')).toBeNull();
  });
});
