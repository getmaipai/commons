// A media_shelf with info_card: the More info overlay, its actions and "More like this"; locked rows never show in it.
import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { renderWithQueryClient } from "../../tests/renderWithQueryClient";
import { NodeRenderer } from "@/kit/schema/NodeRenderer";
import { MediaHostContext, type MediaHost } from "@/kit/schema/mediaHost";
import { PackageScopeContext } from "@/kit/schema/packageScope";
import { UiNodeSchema } from "@/kit/schema/types";

const ROWS = [
  { id: "v1", title: "Garden walk", channel: "Marsh", art: "/api/media/v1/art", about: "A walk round the beds.", tags: "Outdoors, Family" },
  { id: "v2", title: "River trip", channel: "Nova", art: "/api/media/v2/art" },
  { id: "v3", title: "Kite day", channel: "Marsh", art: "/api/media/v3/art" },
  { id: "v4", title: "Hidden one", channel: "Marsh", art: "/api/media/v4/art", locked: true },
];
const originalFetch = globalThis.fetch;
beforeEach(() => { globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify(ROWS), { status: 200 }))) as unknown as typeof fetch; });
afterEach(() => { cleanup(); globalThis.fetch = originalFetch; });

function draw() {
  const played: string[] = [];
  const host: MediaHost = { onPlay: (mediaId) => { played.push(mediaId); } };
  const node = UiNodeSchema.parse({ type: "media_shelf", bind: { source: "package", path: "rows" }, item_key_field: "id", item_label_field: "title", item_media_field: "art",
    info_card: { play: { play: { media_id: "{id}" } }, creator_field: "channel", description_field: "about", tags_field: "tags" } });
  const view = renderWithQueryClient(
    <MemoryRouter><PackageScopeContext.Provider value={{ packageId: "video" }}><MediaHostContext.Provider value={host}>
      <NodeRenderer node={node} state={{}} />
    </MediaHostContext.Provider></PackageScopeContext.Provider></MemoryRouter>,
  );
  return { view, played };
}

async function openInfo(view: ReturnType<typeof draw>["view"]) {
  const more = await view.findByRole("button", { name: "More actions for Garden walk" });
  more.focus();
  fireEvent.keyDown(more, { key: "Enter" });
  fireEvent.click(await view.findByRole("menuitem", { name: "More info" }));
  return view.findByTestId("media-info");
}

describe("media_shelf info_card", () => {
  test("the tile's menu opens More info with the row's facts, and Play plays that row", async () => {
    const { view, played } = draw();
    const info = await openInfo(view);
    expect(info.textContent).toContain("A walk round the beds.");
    expect(info.textContent).toContain("Outdoors");
    fireEvent.click(view.getByRole("button", { name: "Play: Garden walk" }));
    await waitFor(() => expect(played).toEqual(["v1"]));
  });

  test("More like this lists the same creator first and never a locked row", async () => {
    const { view } = draw();
    const info = await openInfo(view);
    const related = Array.from(info.querySelectorAll("section li")).map((li) => li.textContent);
    expect(related).toEqual(["Kite day", "River trip"]);
    expect(info.textContent).not.toContain("Hidden one");
  });

  test("a pointer resting on a tile grows the card, with Play, More info and the row's facts", async () => {
    const { view } = draw();
    const tile = (await view.findByRole("button", { name: "More actions for Garden walk" })).closest("li")!.querySelector("[data-slot=hover-card-trigger]")!;
    fireEvent.pointerEnter(tile, { pointerType: "mouse" });
    const card = await view.findByTestId("media-hover-card", {}, { timeout: 2000 });
    expect(card.textContent).toContain("Marsh");
    expect(view.getByRole("button", { name: "More info: Garden walk" })).toBeTruthy();
  });

  test("the card grows only with info_card", async () => {
    const node = UiNodeSchema.parse({ type: "media_shelf", bind: { source: "package", path: "rows" }, item_key_field: "id", item_label_field: "title", item_media_field: "art" });
    const view = renderWithQueryClient(<MemoryRouter><PackageScopeContext.Provider value={{ packageId: "video" }}><NodeRenderer node={node} state={{}} /></PackageScopeContext.Provider></MemoryRouter>);
    await view.findByRole("list");
    expect(view.container.querySelector("[data-slot=hover-card-trigger]")).toBeNull();
  });
});
