import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { renderWithQueryClient } from "../../tests/renderWithQueryClient";
import { stubMatchMedia } from "../../tests/stubMatchMedia";
import { NodeRenderer } from "@/kit/schema/NodeRenderer";
import { PackageScopeContext } from "@/kit/schema/packageScope";
import { PageNodeSchema, type UiNode } from "@/kit/schema/types";

const originalFetch = globalThis.fetch;
const realMatchMedia = window.matchMedia;
afterEach(() => { cleanup(); globalThis.fetch = originalFetch; window.matchMedia = realMatchMedia; });
beforeEach(() => stubMatchMedia({}));
const call = (name: string) => ({ call: { target: `/api/plugins/video/${name}`, args: { on: "{on}" } } });

describe("player channel row and quality menu", () => {
  test("shows one follow toggle and sends the other state", async () => {
    const calls: Array<{ url: string; body: unknown }> = [];
    globalThis.fetch = mock((input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/data/watch")) return Promise.resolve(new Response(JSON.stringify([{ id: "v1", src: "/a.mp4", title: "Fixture", channel: "Bramble Workshop", subscribed: false, height: 720, qualities: [{ label: "720p", value: 720 }] }])));
      calls.push({ url, body: typeof init?.body === "string" ? JSON.parse(init.body) : undefined });
      return Promise.resolve(new Response(JSON.stringify({ ok: true })));
    }) as unknown as typeof fetch;
    const node = PageNodeSchema.parse({ type: "page", id: "p", title: "P", body: [{ type: "player", kind: "video", details: true, bind: { source: "package", path: "watch" }, channel: { name_field: "channel", action: { label: "Subscribe", on_label: "Subscribed", field: "subscribed", action: call("subscribe") } }, quality: { options_field: "qualities", value_field: "height", action: call("quality") } }] }).body[0] as UiNode;
    const view = renderWithQueryClient(<MemoryRouter><PackageScopeContext.Provider value={{ packageId: "video" }}><NodeRenderer node={node} state={{}} /></PackageScopeContext.Provider></MemoryRouter>);
    fireEvent.click(await view.findByRole("button", { name: "Subscribe" }));
    await waitFor(() => expect(calls.some((c) => c.url.endsWith("/subscribe"))).toBe(true));
    expect(view.queryByRole("button", { name: "Unsubscribe" })).toBeNull();
    expect(view.getByRole("button", { name: "Quality" }).textContent).toBe("720p");
  });

  test("draws the channel picture with the name's initial when it is missing, and opens the channel", async () => {
    const calls: string[] = [];
    globalThis.fetch = mock((input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/data/watch")) return Promise.resolve(new Response(JSON.stringify([{ id: "v1", src: "/a.mp4", title: "Fixture", channel: "Bramble Workshop", avatar: "" }])));
      calls.push(url);
      return Promise.resolve(new Response(JSON.stringify({ ok: true })));
    }) as unknown as typeof fetch;
    const node = PageNodeSchema.parse({ type: "page", id: "p", title: "P", body: [{ type: "player", kind: "video", details: true, bind: { source: "package", path: "watch" }, channel: { name_field: "channel", avatar_field: "avatar", open: call("open") } }] }).body[0] as UiNode;
    const view = renderWithQueryClient(<MemoryRouter><PackageScopeContext.Provider value={{ packageId: "video" }}><NodeRenderer node={node} state={{}} /></PackageScopeContext.Provider></MemoryRouter>);
    const button = await view.findByRole("button", { name: /Bramble Workshop/ });
    expect(button.querySelector('[data-slot="safe-image-initial"]')?.textContent).toBe("B");
    fireEvent.click(button);
    await waitFor(() => expect(calls.some((url) => url.endsWith("/open"))).toBe(true));
  });
});
