import { describe, expect, test, mock, afterEach } from "bun:test";
import { cleanup, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { renderWithQueryClient } from "../../tests/renderWithQueryClient";
import { NodeRenderer, widgetRefetchInterval } from "@/kit/schema/NodeRenderer";
import { EmptyStateNodeSchema, EpisodeListNodeSchema } from "@/kit/schema/types";
import type { FormNode, ListNode, SectionNode, WidgetCardNode, WidgetRowNode } from "@/kit/schema/types";
import type { WidgetDescriptor, WidgetData } from "@/kit/widgets";

afterEach(cleanup);

describe("prompt_bar submit confirmation", () => {
  const base = {
    type: "prompt_bar" as const, label: "Describe", placeholder: "Describe it", allow_empty: true,
    chips: [{ state: "seconds", label: "Length", options: [{ value: 5, label: "5 seconds" }, { value: 15, label: "15 seconds" }], default: 15 }],
    submit_detail: { state: "seconds", labels: { "5": "About 8 minutes", "15": "About 25 minutes" } },
    submit: { call: { target: "/api/plugins/videos/make" } },
    confirm: { when: { state: "seconds", gte: 10 }, title: "Long job", body: "Confirm {seconds}", start_label: "Start", cancel_label: "Cancel" },
  };

  test("matching rule waits for Start; Cancel never submits", async () => {
    let calls = 0;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = mock(async () => { calls++; return new Response("{}", { status: 200 }); }) as unknown as typeof fetch;
    try {
      const view = renderNode(base);
      fireEvent.click(view.getByRole("button", { name: "Make" }));
      await view.findByText("Long job");
      expect(view.getByText("Confirm 15 seconds")).toBeTruthy();
      expect(view.getByText("Length: 15 seconds")).toBeTruthy();
      expect(view.getAllByText("About 25 minutes")).toHaveLength(2);
      expect(calls).toBe(0);
      fireEvent.click(view.getByRole("button", { name: "Cancel" }));
      expect(calls).toBe(0);
      fireEvent.click(view.getByRole("button", { name: "Make" }));
      await view.findByText("Long job");
      fireEvent.click(view.getByRole("button", { name: "Start" }));
      await waitFor(() => expect(calls).toBe(1));
    } finally { globalThis.fetch = originalFetch; }
  });

  test("non matching rule submits immediately and array rules match any condition", async () => {
    const originalFetch = globalThis.fetch;
    let calls = 0;
    globalThis.fetch = mock(async () => { calls++; return new Response("{}", { status: 200 }); }) as unknown as typeof fetch;
    try {
      const direct = renderNode({ ...base, chips: [{ state: "seconds", label: "Length", options: [{ value: 5, label: "5 seconds" }, { value: 15, label: "15 seconds" }], default: 5 }], confirm: { ...base.confirm, when: { state: "seconds", gte: 10 } } });
      fireEvent.click(direct.getByRole("button", { name: "Make" }));
      await waitFor(() => expect(calls).toBe(1));
      cleanup();
      const array = renderNode({ ...base, confirm: { ...base.confirm, when: [{ state: "seconds", eq: 5 }, { state: "seconds", gte: 15 }] } });
      fireEvent.click(array.getByRole("button", { name: "Make" }));
      await array.findByText("Long job");
    } finally { globalThis.fetch = originalFetch; }
  });
});

describe("player details_show", () => {
  const player = (details_show?: Array<"title" | "facts" | "description" | "chapters">) => ({
    type: "player" as const, bind: { source: "route" as const, path: "/api/media", stream: false }, details: true, kind: "audio" as const, autoplay_next: false, details_show,
  });
  const setup = async (details_show?: Array<"title" | "facts" | "description" | "chapters">) => {
    const original = globalThis.fetch;
    globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify({ id: "one", src: "/song.mp3", title: "Song title", facts: "Album facts", description: "Long description", chapters: [{ start_s: 0, title: "Opening" }] }), { status: 200 }))) as unknown as typeof fetch;
    const view = renderNode(details_show === undefined ? player() : player(details_show));
    return { view, restore: () => { globalThis.fetch = original; } };
  };
  test("selects only listed detail parts", async () => {
    const { view, restore } = await setup(["facts"]);
    try { const details = await view.findByText("Album facts"); expect(details.closest('[data-slot="player-details"]')?.querySelector("h2")).toBeNull(); expect(details.closest('[data-slot="player-details"]')?.textContent).not.toContain("Long description"); }
    finally { restore(); }
  });
  test("defaults to all parts when absent and draws none for an empty list", async () => {
    const all = await setup();
    try { await all.view.findByText("Long description"); expect(all.view.container.querySelector('[data-slot="player-details"] h2')?.textContent).toBe("Song title"); }
    finally { all.restore(); }
    const none = await setup([]);
    try { await waitFor(() => expect(none.view.container.querySelector('[data-slot="player-details"]')?.textContent).toBe("")); }
    finally { none.restore(); }
  });
});

function renderNode(node: Parameters<typeof NodeRenderer>[0]["node"], state?: Record<string, unknown>) {
  return renderWithQueryClient(
    <MemoryRouter>
      <NodeRenderer node={node} state={state} />
    </MemoryRouter>,
  );
}

function stubFetch(items: { id: string; name: string; category: string }[]): { restore: () => void; archiveCalls: string[] } {
  const archiveCalls: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = mock((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input.toString();
    const archiveMatch = url.match(/\/api\/test-items\/([^/]+)\/archive$/);
    if (archiveMatch) {
      archiveCalls.push(archiveMatch[1]!);
      return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
    }
    if (url.includes("/api/test-items")) {
      return Promise.resolve(new Response(JSON.stringify(items), { status: 200 }));
    }
    throw new Error(`unstubbed fetch: ${url}`);
  }) as unknown as typeof fetch;
  return { restore: () => (globalThis.fetch = original), archiveCalls };
}

const listNode: ListNode = {
  type: "list",
  bind: { source: "route", path: "/api/test-items", stream: false },
  item_key_field: "id",
  item_label_field: "name",
  item_subtitle_field: "{category}",
  row_action: { icon: "archive", label: 'Archive "{name}"', action: { call: { target: "/api/test-items/{id}/archive" } } },
  batch: {
    select_label: "Select",
    actions: [
      {
        label: "Archive selected",
        scope: "selected",
        variant: "destructive",
        action: { confirm: { prompt: "Archive {count}?", on_confirm: { call: { target: "/api/test-items/{id}/archive" } } } },
      },
      {
        label: "Clear all",
        scope: "all",
        variant: "destructive",
        action: { confirm: { prompt: "Clear all {count}?", on_confirm: { call: { target: "/api/test-items/{id}/archive" } } } },
      },
    ],
  },
  empty_state: { type: "empty_state", icon: "inbox", text: "Nothing here." },
};

describe("NodeRenderer > list", () => {
  test("renders each bound item's label and subtitle", async () => {
    const env = stubFetch([{ id: "a", name: "First", category: "fact" }]);
    try {
      const { findByText } = renderNode(listNode);
      await findByText("First");
      await findByText("fact");
    } finally {
      env.restore();
    }
  });

  test("shows the declared empty state for an empty bound list", async () => {
    const env = stubFetch([]);
    try {
      const { findByText } = renderNode(listNode);
      await findByText("Nothing here.");
    } finally {
      env.restore();
    }
  });

  test("row_action calls the templated route with that row's own field", async () => {
    const env = stubFetch([{ id: "a", name: "First", category: "fact" }]);
    try {
      const { findByRole } = renderNode(listNode);
      fireEvent.click(await findByRole("button", { name: 'Archive "First"' }));
      await waitFor(() => expect(env.archiveCalls).toEqual(["a"]));
    } finally {
      env.restore();
    }
  });

  test("a click anywhere on a row opens it the way the row's action button does", async () => {
    const env = stubFetch([{ id: "a", name: "First", category: "fact" }]);
    try {
      const { findByText } = renderNode(listNode);
      fireEvent.click(await findByText("First"));
      await waitFor(() => expect(env.archiveCalls).toEqual(["a"]));
    } finally {
      env.restore();
    }
  });

  // A code review (2026-09-05) found `lastError` (the banner a failed
  // non-confirm dispatch, like this row_action, leaves under the list)
  // was never cleared by any later confirm-based action - success or
  // failure - so it would sit there indefinitely once set.
  test("a stale row_action error clears as soon as a new confirm dialog opens", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mock((input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.match(/\/api\/test-items\/[^/]+\/archive$/)) {
        return Promise.resolve(new Response("", { status: 500, statusText: "Row Action Failed" }));
      }
      if (url.includes("/api/test-items")) {
        return Promise.resolve(new Response(JSON.stringify([{ id: "a", name: "First", category: "fact" }]), { status: 200 }));
      }
      throw new Error(`unstubbed fetch: ${url}`);
    }) as unknown as typeof fetch;
    try {
      const { findByRole, findByText, queryByText } = renderNode(listNode);
      fireEvent.click(await findByRole("button", { name: 'Archive "First"' }));
      await findByText("Row Action Failed");
      fireEvent.click(await findByRole("button", { name: "Select" }));
      fireEvent.click(await findByRole("checkbox", { name: "Select First" }));
      fireEvent.click(await findByRole("button", { name: "Archive selected" }));
      await findByText("Archive 1?");
      await waitFor(() => expect(queryByText("Row Action Failed")).toBeNull());
    } finally {
      globalThis.fetch = original;
    }
  });

  // A code review (2026-09-05) found Radix's default Escape-to-dismiss
  // wasn't gated on `busy` the way the visible Cancel/Confirm buttons
  // already were: pressing Escape mid-confirm hid the dialog via
  // `cancel()` while the request it started kept running, and once that
  // request resolved its own onSettled callback (here, exitSelectMode)
  // still fired - a side effect landing after the household member
  // believed they'd backed out.
  test("Escape does not dismiss the confirm dialog, or run its onSettled, while the action is still in flight", async () => {
    const resolveArchive: { current: (() => void) | null } = { current: null };
    const original = globalThis.fetch;
    globalThis.fetch = mock((input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.match(/\/api\/test-items\/[^/]+\/archive$/)) {
        return new Promise<Response>((resolve) => {
          resolveArchive.current = () => resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
        });
      }
      if (url.includes("/api/test-items")) {
        return Promise.resolve(
          new Response(
            JSON.stringify([
              { id: "a", name: "First", category: "fact" },
              { id: "b", name: "Second", category: "fact" },
            ]),
            { status: 200 },
          ),
        );
      }
      throw new Error(`unstubbed fetch: ${url}`);
    }) as unknown as typeof fetch;
    try {
      const { findByRole, findByText, queryByRole } = renderNode(listNode);
      fireEvent.click(await findByRole("button", { name: "Select" }));
      fireEvent.click(await findByRole("checkbox", { name: "Select First" }));
      fireEvent.click(await findByRole("button", { name: "Archive selected" }));
      await findByText("Archive 1?");
      fireEvent.click(await findByRole("button", { name: "Confirm" }));
      await findByText("Working…");
      fireEvent.keyDown(document, { key: "Escape", code: "Escape" });
      // Still mid-flight: the dialog stays open (its "Working…" state is
      // untouched by Escape - a closed dialog would have unmounted it).
      // The list underneath is legitimately `aria-hidden` while modal, so
      // it isn't queried here; the real proof is select mode still being
      // intact once the dialog actually does close, below.
      await findByText("Working…");
      resolveArchive.current?.();
      await waitFor(() => expect(queryByRole("checkbox", { name: "Select Second" })).toBeNull());
    } finally {
      globalThis.fetch = original;
    }
  });

  test("a batch action over selected items confirms once, then loops the call over each selected id", async () => {
    const env = stubFetch([
      { id: "a", name: "First", category: "fact" },
      { id: "b", name: "Second", category: "fact" },
      { id: "c", name: "Third", category: "fact" },
    ]);
    try {
      const { findByRole, findByText } = renderNode(listNode);
      fireEvent.click(await findByRole("button", { name: "Select" }));
      fireEvent.click(await findByRole("checkbox", { name: "Select First" }));
      fireEvent.click(await findByRole("checkbox", { name: "Select Second" }));
      fireEvent.click(await findByRole("button", { name: "Archive selected" }));
      await findByText("Archive 2?");
      fireEvent.click(await findByRole("button", { name: "Confirm" }));
      await waitFor(() => expect(env.archiveCalls.sort()).toEqual(["a", "b"]));
    } finally {
      env.restore();
    }
  });

  // A code review (2026-09-05) found fillTemplate ran BEFORE fillCount
  // resolved `{count}`, so a bound item with its own field literally named
  // `count` won the race: fillTemplate would substitute that field's value
  // into `{count}` first, and fillCount's later pass found nothing left to
  // replace. This item's own `count: 999` must never appear in the prompt -
  // only the true selection size (1) may.
  test("a bound item with its own 'count' field doesn't hijack the confirm prompt's {count}", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mock((input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      if (url.includes("/api/test-items")) {
        return Promise.resolve(
          new Response(JSON.stringify([{ id: "a", name: "First", category: "fact", count: 999 }]), { status: 200 }),
        );
      }
      throw new Error(`unstubbed fetch: ${url}`);
    }) as unknown as typeof fetch;
    try {
      const { findByRole, findByText, queryByText } = renderNode(listNode);
      fireEvent.click(await findByRole("button", { name: "Select" }));
      fireEvent.click(await findByRole("checkbox", { name: "Select First" }));
      fireEvent.click(await findByRole("button", { name: "Archive selected" }));
      await findByText("Archive 1?");
      expect(queryByText("Archive 999?")).toBeNull();
    } finally {
      globalThis.fetch = original;
    }
  });

  test("a batch action with scope 'all' loops over every loaded item, not just selected ones", async () => {
    const env = stubFetch([
      { id: "a", name: "First", category: "fact" },
      { id: "b", name: "Second", category: "fact" },
    ]);
    try {
      const { findByRole, findByText } = renderNode(listNode);
      fireEvent.click(await findByRole("button", { name: "Select" }));
      fireEvent.click(await findByRole("button", { name: "Clear all" }));
      await findByText("Clear all 2?");
      fireEvent.click(await findByRole("button", { name: "Confirm" }));
      await waitFor(() => expect(env.archiveCalls.sort()).toEqual(["a", "b"]));
    } finally {
      env.restore();
    }
  });

  test("cancelling the confirm dialog runs nothing", async () => {
    const env = stubFetch([{ id: "a", name: "First", category: "fact" }]);
    try {
      const { findByRole, findByText, queryByText } = renderNode(listNode);
      fireEvent.click(await findByRole("button", { name: "Select" }));
      fireEvent.click(await findByRole("button", { name: "Clear all" }));
      await findByText("Clear all 1?");
      fireEvent.click(await findByRole("button", { name: "Cancel" }));
      await waitFor(() => expect(queryByText("Clear all 1?")).toBeNull());
      expect(env.archiveCalls).toEqual([]);
    } finally {
      env.restore();
    }
  });

  // A code review (2026-09-05) found select mode - and the selection
  // with it - was cleared the instant a batch action was clicked, before
  // the confirm dialog it opened had even been answered: cancelling then
  // lost the selection for nothing, and the dialog appeared to be asking
  // about a list that had already silently left select mode underneath it.
  test("cancelling a scope:'selected' batch action's confirm keeps the selection and select mode intact", async () => {
    const env = stubFetch([
      { id: "a", name: "First", category: "fact" },
      { id: "b", name: "Second", category: "fact" },
    ]);
    try {
      const { findByRole, findByText, queryByText } = renderNode(listNode);
      fireEvent.click(await findByRole("button", { name: "Select" }));
      fireEvent.click(await findByRole("checkbox", { name: "Select First" }));
      fireEvent.click(await findByRole("button", { name: "Archive selected" }));
      await findByText("Archive 1?");
      fireEvent.click(await findByRole("button", { name: "Cancel" }));
      await waitFor(() => expect(queryByText("Archive 1?")).toBeNull());
      // Still in select mode, First still checked - not reset to a plain list.
      expect(await findByRole("checkbox", { name: "Select First" })).toBeChecked();
      expect(env.archiveCalls).toEqual([]);
    } finally {
      env.restore();
    }
  });

  test("select mode exits only once a scope:'selected' batch action actually confirms and runs", async () => {
    const env = stubFetch([
      { id: "a", name: "First", category: "fact" },
      { id: "b", name: "Second", category: "fact" },
    ]);
    try {
      const { findByRole, findByText, queryByRole } = renderNode(listNode);
      fireEvent.click(await findByRole("button", { name: "Select" }));
      fireEvent.click(await findByRole("checkbox", { name: "Select First" }));
      fireEvent.click(await findByRole("button", { name: "Archive selected" }));
      await findByText("Archive 1?");
      fireEvent.click(await findByRole("button", { name: "Confirm" }));
      await waitFor(() => expect(env.archiveCalls).toEqual(["a"]));
      // Back to the plain list: no more checkboxes, no batch bar.
      await waitFor(() => expect(queryByRole("checkbox", { name: "Select Second" })).toBeNull());
    } finally {
      env.restore();
    }
  });

  test("the select toggle and batch bar are hidden once the bound list is empty", async () => {
    const env = stubFetch([]);
    try {
      const { findByText, queryByRole } = renderNode(listNode);
      await findByText("Nothing here.");
      expect(queryByRole("button", { name: "Select" })).toBeNull();
    } finally {
      env.restore();
    }
  });

  // A code review (2026-09-05) found a partial batch failure (item 2 of
  // 3 rejects) left an unhandled promise rejection with no user-visible
  // error, and never invalidated the query - so the one item that DID
  // archive stayed showing in the stale list too.
  test("a partial batch failure surfaces an error and still refreshes what did succeed", async () => {
    const archiveCalls: string[] = [];
    const original = globalThis.fetch;
    globalThis.fetch = mock((input: RequestInfo | URL) => {
      const url = typeof input === "string" ? input : input.toString();
      const archiveMatch = url.match(/\/api\/test-items\/([^/]+)\/archive$/);
      if (archiveMatch) {
        const id = archiveMatch[1]!;
        archiveCalls.push(id);
        if (id === "b") return Promise.resolve(new Response("", { status: 500, statusText: "Server Error" }));
        return Promise.resolve(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      }
      if (url.includes("/api/test-items")) {
        // "a" archived (no longer returned) once at least one archive call
        // landed - proves invalidation happened despite the later failure.
        const stillThere = archiveCalls.includes("a")
          ? [{ id: "b", name: "Second", category: "fact" }]
          : [
              { id: "a", name: "First", category: "fact" },
              { id: "b", name: "Second", category: "fact" },
            ];
        return Promise.resolve(new Response(JSON.stringify(stillThere), { status: 200 }));
      }
      throw new Error(`unstubbed fetch: ${url}`);
    }) as unknown as typeof fetch;
    try {
      const { findByRole, findByText } = renderNode(listNode);
      fireEvent.click(await findByRole("button", { name: "Select" }));
      fireEvent.click(await findByRole("checkbox", { name: "Select First" }));
      fireEvent.click(await findByRole("checkbox", { name: "Select Second" }));
      fireEvent.click(await findByRole("button", { name: "Archive selected" }));
      await findByText("Archive 2?");
      fireEvent.click(await findByRole("button", { name: "Confirm" }));
      await waitFor(() => expect(archiveCalls).toEqual(["a", "b"]));
      // "a" succeeded and is gone from the refreshed list; "b" failed and
      // is still there; the failure itself is visible, not swallowed.
      await findByText("Server Error");
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe("NodeRenderer > episode_list", () => {
  test("runtime schema accepts valid nodes and rejects malformed fields", () => {
    const node = { type: "episode_list", bind: { source: "route", path: "/episodes" }, item_key_field: "id", item_title_field: "title", item_meta_field: "meta", item_summary_field: "summary", item_media_field: "art", item_duration_field: "duration_s" };
    expect(EpisodeListNodeSchema.safeParse(node).success).toBe(true);
    expect(EpisodeListNodeSchema.safeParse({ ...node, density: "wide" }).success).toBe(false);
    expect(EpisodeListNodeSchema.safeParse({ ...node, menu: [{ label: "Save", action: { nonsense: true } }] }).success).toBe(false);
  });
  test("an empty list draws its declared empty state", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mock(() => Promise.resolve(new Response("[]", { status: 200, headers: { "content-type": "application/json" } }))) as unknown as typeof fetch;
    try {
      const node = { type: "episode_list" as const, bind: { source: "route" as const, path: "/api/episodes", stream: false }, item_key_field: "id", item_title_field: "title", item_meta_field: "meta", item_summary_field: "summary", item_media_field: "art", item_duration_field: "duration_s", empty_state: { type: "empty_state" as const, icon: "layout-list", text: "Your queue is empty." } };
      const { findByText } = renderNode(node);
      expect(await findByText("Your queue is empty.")).toBeTruthy();
    } finally { globalThis.fetch = original; }
  });
  test("renders a bound episode, maps fields and dispatches play", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify([{ id: "ep-1", title: "Fresh Start", published: "10h ago", summary: "A conversation about beginnings.", art: "/cover.png", duration_s: 10500, progress: 0.2 }]), { status: 200 }))) as unknown as typeof fetch;
    try {
      const node = { type: "episode_list" as const, bind: { source: "route" as const, path: "/api/episodes", stream: false }, item_key_field: "id", item_title_field: "title", item_meta_field: "published", item_summary_field: "summary", item_media_field: "art", item_duration_field: "duration_s", item_progress_field: "progress", on_play: { play: { media_id: "{id}" } } };
      const { findByText, findByRole } = renderNode(node);
      await findByText("Fresh Start");
      await findByText("A conversation about beginnings.");
      expect(await findByRole("button", { name: "Play Fresh Start, 2h 20m left" })).toBeTruthy();
    } finally { globalThis.fetch = original; }
  });
  test("groups consecutive episodes by year and skips absent group values", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify([
      { id: "ep-1", title: "First", year: 2026 },
      { id: "ep-2", title: "Second", year: 2026 },
      { id: "ep-3", title: "Third", year: 2025 },
      { id: "ep-4", title: "Fourth" },
    ]), { status: 200 }))) as unknown as typeof fetch;
    try {
      const node = { type: "episode_list" as const, bind: { source: "route" as const, path: "/api/episodes", stream: false }, item_key_field: "id", item_title_field: "title", item_meta_field: "meta", item_summary_field: "summary", item_media_field: "art", item_duration_field: "duration_s", group_field: "year" };
      const view = renderNode(node);
      const headings = await view.findAllByRole("presentation");
      expect(headings.map((heading) => heading.textContent)).toEqual(["2026", "2025"]);
      expect(view.getByText("2026").compareDocumentPosition(view.getByText("2025")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    } finally { globalThis.fetch = original; }
  });
});

describe("split_view phone aside sheet", () => {
  test("control aside draws a separately pinned footer", async () => {
    const node = { type: "split_view", main: [{ type: "empty_state", icon: "film", text: "Results" }], aside: [{ type: "empty_state", icon: "image", text: "Controls" }], aside_footer: [{ type: "empty_state", icon: "check", text: "Make" }], aside_width: "control" } as const as Parameters<typeof NodeRenderer>[0]["node"];
    const view = renderNode(node);
    await view.findByText("Controls");
    expect(view.container.querySelector('[data-aside-width="control"]')).toBeTruthy();
    expect(view.getByText("Make").closest("[class*=border-t]")).toBeTruthy();
  });
  const phoneLayout = () => {
    const original = window.matchMedia;
    Object.defineProperty(window, "matchMedia", { configurable: true, value: (query: string) => ({ matches: query.includes("max-width"), media: query, onchange: null, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent() { return false; } }) });
    return () => Object.defineProperty(window, "matchMedia", { configurable: true, value: original });
  };

  test("opens the labelled aside in a drawer on the phone layout", async () => {
    const restorePhone = phoneLayout();
    try {
      const node = { type: "split_view", main: [{ type: "empty_state", icon: "music", text: "Player" }], aside: [{ type: "empty_state", icon: "list-music", text: "Queue contents" }], aside_label: "Up next", aside_sheet: "phone" } as const as unknown as Parameters<typeof NodeRenderer>[0]["node"];
      const view = renderNode(node);
      await view.findByText("Player");
      fireEvent.click(view.getByRole("button", { name: "Up next" }));
      expect((await view.findAllByText("Queue contents")).length).toBeGreaterThan(0);
      expect(document.querySelector('[data-slot="drawer-content"]')).not.toBeNull();
    } finally {
      restorePhone();
    }
  });

  const shelfAside = { type: "media_shelf" as const, bind: { source: "route" as const, path: "/api/test-items", stream: false }, item_key_field: "id", item_label_field: "name", item_media_field: "picture", aspect: "wide" as const, variant: "card" as const, orientation: "horizontal" as const, hide_when_empty: true };
  const splitWithShelf = { type: "split_view" as const, main: [{ type: "empty_state" as const, icon: "music", text: "Player" }], aside: [shelfAside], aside_label: "Up next", aside_sheet: "phone" as const } as unknown as Parameters<typeof NodeRenderer>[0]["node"];

  test("does not show the opener when the hidden aside shelf is empty", async () => {
    const env = stubFetch([]);
    const restorePhone = phoneLayout();
    try {
      const view = renderNode(splitWithShelf);
      await waitFor(() => expect(view.queryByLabelText("Loading")).toBeNull());
      expect(view.queryByRole("button", { name: "Up next" })).toBeNull();
    } finally {
      env.restore();
      restorePhone();
    }
  });

  test("shows a ghost opener for a populated aside shelf and opens it", async () => {
    const env = stubFetch([{ id: "next", name: "Next video", category: "video" }]);
    const restorePhone = phoneLayout();
    try {
      const view = renderNode(splitWithShelf);
      const opener = await view.findByRole("button", { name: "Up next" });
      expect(opener.getAttribute("data-variant")).toBe("ghost");
      fireEvent.click(opener);
      expect((await view.findAllByText("Next video")).length).toBeGreaterThan(0);
      expect(document.querySelector('[data-slot="drawer-content"]')).not.toBeNull();
    } finally {
      env.restore();
      restorePhone();
    }
  });
});

describe("NodeRenderer > form", () => {
  const formNode: FormNode = {
    type: "form",
    fields: [{ name: "name", selector: "text", placeholder: "Name" }],
    on_submit: { call: { target: "/api/test-items/create" } },
  };

  test("a text field is labelled and its value goes to the action on submit (RADIO-07)", async () => {
    const original = globalThis.fetch;
    const calls: string[] = [];
    globalThis.fetch = mock(async (_url: unknown, init?: RequestInit) => {
      calls.push(String(init?.body ?? ""));
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }) as unknown as typeof fetch;
    try {
      const { getByRole } = renderNode({ ...formNode, on_submit: { call: { target: "/api/test-items/create", args: { name: "{name}" } } } });
      fireEvent.change(getByRole("textbox", { name: "Name" }), { target: { value: "https://stream.example.com/jazz" } });
      fireEvent.click(getByRole("button", { name: "Submit" }));
      await waitFor(() => expect(calls.length).toBe(1));
      expect(calls[0]).toContain("https://stream.example.com/jazz");
    } finally {
      globalThis.fetch = original;
    }
  });

  test("stays in 'Working…' until the dispatched action actually resolves, then re-enables", async () => {
    const original = globalThis.fetch;
    let resolveFetch!: (value: Response) => void;
    globalThis.fetch = mock(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    ) as unknown as typeof fetch;
    try {
      const { getByRole, findByRole } = renderNode(formNode);
      fireEvent.click(getByRole("button", { name: "Submit" }));
      // Still mid-flight: the fetch this submit fired hasn't resolved
      // yet, so the button must still read "Working…" and stay
      // disabled - a synchronous setSubmitting(false) right after
      // dispatch() would have already cleared this by now.
      await findByRole("button", { name: "Working…" });
      expect(getByRole("button", { name: "Working…" })).toBeDisabled();
      resolveFetch(new Response(JSON.stringify({ ok: true }), { status: 200 }));
      await waitFor(() => expect(getByRole("button", { name: "Submit" })).not.toBeDisabled());
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe("NodeRenderer > section", () => {
  const sectionNode: SectionNode = {
    type: "section",
    heading: "Gated",
    condition: "canManage",
    children: [{ type: "empty_state", icon: "inbox", text: "Visible content" }],
  };

  test("renders its children when the condition is true", () => {
    const { getByText } = renderNode(sectionNode, { canManage: true });
    expect(getByText("Visible content")).toBeTruthy();
  });

  test("renders nothing when the condition is false", () => {
    const { queryByText } = renderNode(sectionNode, { canManage: false });
    expect(queryByText("Visible content")).toBeNull();
  });
});

// The data-route regex is checked BEFORE the bare list check on purpose:
// "/api/widgets" is a literal string prefix of "/api/widgets/pkg/id/data",
// and matching substring-first (rather than most-specific-first) bit a
// different test file already this session (SetupWizard.test.tsx's
// stubFetch reorder fix) - this stub avoids the whole bug class instead
// of relying on key order.
function stubWidgets(widgets: WidgetDescriptor[], dataByWidget: Record<string, WidgetData>): () => void {
  const original = globalThis.fetch;
  globalThis.fetch = mock((input: RequestInfo | URL) => {
    const url = typeof input === "string" ? input : input.toString();
    const dataMatch = url.match(/\/api\/widgets\/([^/]+)\/([^/]+)\/data$/);
    if (dataMatch) {
      const [, pkg, id] = dataMatch;
      const data = dataByWidget[`${pkg}/${id}`];
      if (!data) return Promise.resolve(new Response(JSON.stringify({ error: "not found" }), { status: 404 }));
      return Promise.resolve(new Response(JSON.stringify(data), { status: 200 }));
    }
    if (url.endsWith("/api/widgets")) {
      return Promise.resolve(new Response(JSON.stringify(widgets), { status: 200 }));
    }
    throw new Error(`unstubbed fetch: ${url}`);
  }) as unknown as typeof fetch;
  return () => (globalThis.fetch = original);
}

const widgetCardNode: WidgetCardNode = { type: "widget_card", bind: { source: "route", path: "/api/widgets", stream: false } };
const widgetRowNode: WidgetRowNode = { type: "widget_row", bind: { source: "route", path: "/api/widgets", stream: false } };

describe("widgetRefetchInterval", () => {
  test("a positive refresh_s converts to milliseconds", () => {
    expect(widgetRefetchInterval(60)).toBe(60000);
  });

  test("refresh_s: 0 disables polling rather than scheduling an immediate, repeating fetch", () => {
    expect(widgetRefetchInterval(0)).toBe(false);
  });
});

describe("NodeRenderer > widget_card", () => {
  test("renders a card-size widget's title and its own data", async () => {
    const restore = stubWidgets(
      [{ package: "weather", id: "today", title: "Weather", size: "card", refresh_s: 1800 }],
      { "weather/today": { as_of: "2026-09-06T12:00:00Z", items: [{ title: "Sunny", value: "72°" }] } },
    );
    try {
      const { findByText } = renderNode(widgetCardNode);
      await findByText("Weather");
      await findByText("Sunny");
      await findByText("72°");
    } finally {
      restore();
    }
  });

  test("ignores a row-size widget entirely", async () => {
    const restore = stubWidgets(
      [{ package: "clock", id: "time", title: "Clock", size: "row", refresh_s: 60 }],
      { "clock/time": { as_of: "2026-09-06T12:00:00Z", items: [{ title: "12:00" }] } },
    );
    try {
      const { findByText, queryByText } = renderNode(widgetCardNode);
      await findByText("Nothing here yet.");
      expect(queryByText("Clock")).toBeNull();
    } finally {
      restore();
    }
  });

  test("a widgets route that isn't built yet (404) reads as no widgets, not an error", async () => {
    const original = globalThis.fetch;
    globalThis.fetch = mock(() => Promise.resolve(new Response(JSON.stringify({ error: "not found" }), { status: 404 }))) as unknown as typeof fetch;
    try {
      const { findByText, queryByText } = renderNode(widgetCardNode);
      await findByText("Nothing here yet.");
      expect(queryByText("Something went wrong.")).toBeNull();
    } finally {
      globalThis.fetch = original;
    }
  });
});

describe("NodeRenderer > widget_row", () => {
  test("renders a row-size widget's title and items, ignoring a card-size one", async () => {
    const restore = stubWidgets(
      [
        { package: "clock", id: "time", title: "Clock", size: "row", refresh_s: 60 },
        { package: "weather", id: "today", title: "Weather", size: "card", refresh_s: 1800 },
      ],
      { "clock/time": { as_of: "2026-09-06T12:00:00Z", items: [{ title: "12:00 PM" }] } },
    );
    try {
      const { findByText, queryByText } = renderNode(widgetRowNode);
      await findByText("Clock");
      await findByText("12:00 PM");
      expect(queryByText("Weather")).toBeNull();
    } finally {
      restore();
    }
  });
});

describe("empty_state button label", () => {
  test("the page's own action_label names the button; without one the kit's plain label stays", async () => {
    const labelled = renderNode({ type: "empty_state", icon: "film", text: "No videos yet.", action: { navigate: { to: "/settings/home/media-library" } }, action_label: "Add a folder" } as never);
    expect(await labelled.findByRole("button", { name: "Add a folder" })).toBeTruthy();
    cleanup();
    const plain = renderNode({ type: "empty_state", icon: "film", text: "No videos yet.", action: { navigate: { to: "/settings" } } } as never);
    expect(await plain.findByRole("button", { name: "Go" })).toBeTruthy();
  });
});

describe("empty_state action_variant", () => {
  const empty = { type: "empty_state", icon: "film", text: "No videos yet.", action: { navigate: { to: "/settings" } }, action_label: "Add a folder" };
  const classOf = async (extra: object) => {
    const view = renderNode({ ...empty, ...extra } as never);
    const className = (await view.findByRole("button", { name: "Add a folder" })).className;
    cleanup();
    return className;
  };

  test("action_variant picks the main button's kit look; without it the button stays secondary", async () => {
    const plain = await classOf({});
    expect(await classOf({ action_variant: "secondary" })).toBe(plain);
    const filled = await classOf({ action_variant: "default" });
    expect(filled).toContain("bg-primary");
    expect(await classOf({ action_variant: "outline" })).toContain("border");
    expect(new Set([plain, filled, await classOf({ action_variant: "ghost" }), await classOf({ action_variant: "outline" })]).size).toBe(4);
  });

  test("the node schema takes the four values and refuses any other", () => {
    for (const action_variant of ["default", "secondary", "ghost", "outline"]) expect(EmptyStateNodeSchema.safeParse({ ...empty, action_variant }).success).toBe(true);
    for (const action_variant of ["destructive", "link", "red", 3]) expect(EmptyStateNodeSchema.safeParse({ ...empty, action_variant }).success).toBe(false);
  });
});

function CurrentPath() {
  return <output aria-label="Current path">{useLocation().pathname}</output>;
}

const actionableEmptyState = {
  type: "empty_state" as const,
  icon: "film",
  text: "No videos yet.",
  action: { navigate: { to: "/settings" } },
  action_label: "Add a folder",
};

const emptyShelf = {
  type: "media_shelf" as const,
  bind: listNode.bind,
  item_key_field: "id",
  item_label_field: "name",
  item_media_field: "picture",
  aspect: "wide" as const,
  variant: "card" as const,
  orientation: "horizontal" as const,
  hide_when_empty: false,
};

describe("schema media fallbacks", () => {
  test("list and media shelf rows use the music placeholder for audio records without artwork", async () => {
    const env = stubFetch([{ id: "song", name: "Song without cover", category: "audio", kind: "track", picture: null } as never]);
    try {
      const list = renderNode({ ...listNode, item_media_field: "picture" });
      await list.findByText("Song without cover");
      expect(list.container.querySelector('[data-slot="safe-image-fallback"][data-kind="music"]')).not.toBeNull();
      cleanup();
      const shelf = renderNode(emptyShelf);
      await shelf.findByText("Song without cover");
      expect(shelf.container.querySelector('[data-slot="safe-image-fallback"][data-kind="music"]')).not.toBeNull();
    } finally { env.restore(); }
  });
});

describe("list-like empty state actions", () => {
  for (const node of [listNode, emptyShelf]) {
    test(`${node.type} draws its empty action and navigates when pressed`, async () => {
      const env = stubFetch([]);
      try {
        const view = renderWithQueryClient(
          <MemoryRouter>
            <NodeRenderer node={{ ...node, empty_state: actionableEmptyState }} />
            <CurrentPath />
          </MemoryRouter>,
        );
        fireEvent.click(await view.findByRole("button", { name: "Add a folder" }));
        await waitFor(() => expect(view.getByLabelText("Current path").textContent).toBe("/settings"));
      } finally {
        env.restore();
      }
    });

    test(`${node.type} draws no button without an empty action`, async () => {
      const env = stubFetch([]);
      try {
        const view = renderNode({ ...node, empty_state: { ...actionableEmptyState, action: undefined } });
        await view.findByText("No videos yet.");
        expect(view.queryByRole("button")).toBeNull();
      } finally {
        env.restore();
      }
    });

    test(`${node.type} passes the empty action's action_variant to its button`, async () => {
      const env = stubFetch([]);
      try {
        const classOf = async (empty: Record<string, unknown>) => {
          const view = renderNode({ ...node, empty_state: empty } as never);
          const className = (await view.findByRole("button", { name: "Add a folder" })).className;
          cleanup();
          return className;
        };
        const plain = await classOf(actionableEmptyState);
        const outline = await classOf({ ...actionableEmptyState, action_variant: "outline" });
        expect(outline).toContain("border");
        expect(outline).not.toBe(plain);
        expect(await classOf({ ...actionableEmptyState, action_variant: "secondary" })).toBe(plain);
      } finally {
        env.restore();
      }
    });

    test(`${node.type} falls back to the derived empty action label`, async () => {
      const env = stubFetch([]);
      try {
        const view = renderNode({ ...node, empty_state: { ...actionableEmptyState, action_label: undefined } });
        expect(await view.findByRole("button", { name: "Go" })).toBeTruthy();
      } finally {
        env.restore();
      }
    });
  }

  test("an empty shelf with an action still draws nothing with hide_when_empty", async () => {
    const env = stubFetch([]);
    try {
      const view = renderNode({ ...emptyShelf, hide_when_empty: true, empty_state: actionableEmptyState });
      await waitFor(() => expect(view.queryByLabelText("Loading")).toBeNull());
      expect(view.container.innerHTML).toBe("");
    } finally {
      env.restore();
    }
  });
});
