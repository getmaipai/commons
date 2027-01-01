import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { cleanup, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { renderWithQueryClient } from "../../tests/renderWithQueryClient";
import { stubMatchMedia } from "../../tests/stubMatchMedia";
import { NodeRenderer } from "@/kit/schema/NodeRenderer";
import { PackageScopeContext } from "@/kit/schema/packageScope";
import { PageNodeSchema, type UiNode } from "@/kit/schema/types";

const realMatchMedia = window.matchMedia;
const originalFetch = globalThis.fetch;
afterEach(() => { cleanup(); window.matchMedia = realMatchMedia; globalThis.fetch = originalFetch; });
beforeEach(() => stubMatchMedia({}));

describe("player source type", () => {
  test("a mapped content type reaches the media source", async () => {
    globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify([{ id: "v1", src: "/master.m3u8", title: "Fixture", media_type: "application/vnd.apple.mpegurl" }])))) as unknown as typeof fetch;
    const node = PageNodeSchema.parse({ type: "page", id: "p", title: "P", body: [{ type: "player", kind: "video", bind: { source: "package", path: "watch" }, fields: { type: "media_type" } }] }).body[0] as UiNode;
    const view = renderWithQueryClient(<MemoryRouter><PackageScopeContext.Provider value={{ packageId: "video" }}><NodeRenderer node={node} state={{}} /></PackageScopeContext.Provider></MemoryRouter>);
    await waitFor(() => expect(view.container.querySelector('source[type="application/vnd.apple.mpegurl"]')?.getAttribute("src")).toBe("/master.m3u8"));
  });
});
