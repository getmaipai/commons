// MEDIA-SCALE-01: an episode_list with `paging` asks for a page at a time, sends the last row's position back, and stops when a page runs short.
import { afterEach, beforeEach, expect, mock, test } from "bun:test";
import { cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { renderWithQueryClient } from "../../tests/renderWithQueryClient";
import { stubMatchMedia } from "../../tests/stubMatchMedia";
import { NodeRenderer } from "@/kit/schema/NodeRenderer";
import { PackageScopeContext } from "@/kit/schema/packageScope";
import { PageNodeSchema, type UiNode } from "@/kit/schema/types";

const originalFetch = globalThis.fetch;
const originalObserver = (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
let bodies: Array<Record<string, unknown>> = [];

// Every page: `size` rows numbered from `from`, each carrying its position; the list is 25 long.
const TOTAL = 25;
const rowsFor = (after: string | undefined, size: number) => {
  const start = after ? Number(after.replace("c", "")) : 0;
  return Array.from({ length: Math.max(0, Math.min(size, TOTAL - start)) }, (_, i) => ({ id: `e${start + i + 1}`, title: `Episode ${start + i + 1}`, meta: "m", summary: "s", thumbnail: "", duration_s: 60, cursor: `c${start + i + 1}` }));
};

beforeEach(() => {
  stubMatchMedia({});
  bodies = [];
  // Every watched element is "on screen" at once, as a short list on a tall screen would be.
  (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = class { constructor(private cb: (entries: Array<{ isIntersecting: boolean }>) => void) {} observe() { queueMicrotask(() => this.cb([{ isIntersecting: true }])); } disconnect() {} unobserve() {} };
  globalThis.fetch = mock((_input: RequestInfo | URL, init?: RequestInit) => {
    const body = init?.body ? JSON.parse(String(init.body)) as Record<string, unknown> : {};
    bodies.push(body);
    return Promise.resolve(new Response(JSON.stringify(rowsFor(body.after as string | undefined, Number(body.limit ?? 1000))), { status: 200 }));
  }) as unknown as typeof fetch;
});
afterEach(() => { cleanup(); globalThis.fetch = originalFetch; (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = originalObserver; });

const list = (extra: Record<string, unknown>) => PageNodeSchema.parse({ type: "page", id: "p", title: "P", body: [{
  type: "episode_list", bind: { source: "package", path: "directory", params: { scope: "show-episodes" } }, item_key_field: "id", item_title_field: "title", item_meta_field: "meta",
  item_summary_field: "summary", item_media_field: "thumbnail", item_duration_field: "duration_s", ...extra,
}] }).body[0] as UiNode;
const draw = (node: UiNode) => renderWithQueryClient(<MemoryRouter><PackageScopeContext.Provider value={{ packageId: "podcasts" }}><NodeRenderer node={node} state={{}} /></PackageScopeContext.Provider></MemoryRouter>);

test("a paged list loads page after page by position until a page runs short", async () => {
  const view = draw(list({ paging: { page_size: 10 } }));
  expect(await view.findByText("Episode 25")).toBeTruthy();
  expect(view.container.querySelectorAll("li").length).toBe(25);
  expect(bodies.map((body) => [body.limit, body.after])).toEqual([[10, undefined], [10, "c10"], [10, "c20"]]);
});

test("a list without paging is one plain request with no limit or cursor", async () => {
  const view = draw(list({}));
  expect(await view.findByText("Episode 25")).toBeTruthy();
  expect(bodies).toHaveLength(1);
  expect(bodies[0]).not.toHaveProperty("limit");
  expect(bodies[0]).not.toHaveProperty("after");
});

test("a vertical media shelf uses the shared end observer to load another page", async () => {
  const node = PageNodeSchema.parse({ type: "page", id: "s", title: "S", body: [{
    type: "media_shelf", bind: { source: "package", path: "directory", params: { scope: "show-episodes" } },
    item_key_field: "id", item_label_field: "title", item_media_field: "thumbnail", orientation: "vertical", layout: "grid", paging: { page_size: 10 },
  }] }).body[0] as UiNode;
  const view = draw(node);
  expect(await view.findByText("Episode 25")).toBeTruthy();
  expect(view.container.querySelector('[data-slot="shelf-more"]')).toBeNull();
  expect(bodies.map((body) => [body.limit, body.after])).toEqual([[10, undefined], [10, "c10"], [10, "c20"]]);
});
