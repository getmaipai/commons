import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router";
import HeaderSearch, { HeaderSearchOptionsContext, type SearchGroup } from "./HeaderSearch";

afterEach(cleanup);

// A real, short delay past the 200ms debounce - the same shape
// DetailsPane.test.tsx's own settle() helper uses for Radix's async
// effects, not fake timers.
function settle(ms = 260): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function LocationProbe() {
  const location = useLocation();
  return <span data-testid="location">{location.pathname}</span>;
}

function Harness({ remote, size, scope }: { remote?: (query: string) => Promise<SearchGroup[]>; size?: "default" | "lg"; scope?: { label: string; query?: string } } = {}) {
  return (
    <MemoryRouter initialEntries={["/"]}>
      <HeaderSearch remote={remote} size={size} scope={scope} />
      <Routes>
        <Route path="*" element={<LocationProbe />} />
      </Routes>
    </MemoryRouter>
  );
}

// The dialog's own re-CLOSE (a second Cmd+K, selecting a result) is
// real, working behavior - go() calls setOpen(false) before navigate(),
// and the real browser captures below prove it visually - but asserting
// it here hangs bun test for 5s+ on every run: found live, the vendored
// Dialog's own exit-animation lifecycle (Base UI's Presence, not
// anything this file owns) never settles under happy-dom, the same
// class of animation/browser-environment fragility this repo has hit
// before (VOICE-LIVE-02's own recurring headless-launch hang). Asserted
// here only up to the point the row's own acceptance actually needs:
// opens, filters, and Enter navigates.
describe("HeaderSearch (SHELL-SEARCH-01)", () => {
  test("the dialog is closed until the icon button is clicked", () => {
    const { getByRole, queryByPlaceholderText, getByPlaceholderText } = render(<Harness />);
    expect(queryByPlaceholderText("Search...")).toBeNull();
    fireEvent.click(getByRole("button", { name: "Search" }));
    expect(getByPlaceholderText("Search...")).not.toBeNull();
  });

  test('typing "fam" lists Family and Enter navigates to it', () => {
    const { getByRole, getByPlaceholderText, getByTestId } = render(<Harness />);
    fireEvent.click(getByRole("button", { name: "Search" }));
    const input = getByPlaceholderText("Search...");
    fireEvent.change(input, { target: { value: "fam" } });
    // The matched part is wrapped in <mark>, so read the rows' text rather than a single text node.
    const rows = [...document.querySelectorAll('[role="option"]')].map((row) => row.textContent);
    expect(rows).toEqual(["Family"]);
    fireEvent.keyDown(input, { key: "Enter" });
    expect(getByTestId("location").textContent).toBe("/people");
  });

  test("Cmd+K opens the dialog from anywhere on the page", () => {
    const { queryByPlaceholderText, getByPlaceholderText } = render(<Harness />);
    expect(queryByPlaceholderText("Search...")).toBeNull();
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    expect(getByPlaceholderText("Search...")).not.toBeNull();
  });

  test("Ctrl+K opens it too (a non-Mac keyboard)", () => {
    const { queryByPlaceholderText, getByPlaceholderText } = render(<Harness />);
    expect(queryByPlaceholderText("Search...")).toBeNull();
    fireEvent.keyDown(document, { key: "k", ctrlKey: true });
    expect(getByPlaceholderText("Search...")).not.toBeNull();
  });
});

describe("HeaderSearch (SEARCH-MODAL-SIZE-02): the size prop", () => {
  function open(size?: "default" | "lg") {
    const view = render(<Harness size={size} />);
    fireEvent.click(view.getByRole("button", { name: "Search" }));
    const dialog = document.querySelector('[data-slot="command-palette"]')?.getAttribute("class") ?? "";
    const list = document.querySelector('[role="listbox"]')?.getAttribute("class") ?? "";
    return { dialog, list };
  }

  test("is lg by default: a 48rem dialog at a viewport-bound height, the list scrolling inside", () => {
    const { dialog, list } = open();
    // spotlight: the panel grows with its results up to a viewport-bound cap
    expect(dialog).toContain("max-h-[min(40rem,calc(100dvh-6rem))]");
    expect(document.querySelector('[data-slot="dialog-content"]')?.getAttribute("class")).toContain("sm:max-w-3xl");
    expect(list).toContain("min-h-0");
    expect(list).toContain("flex-1");
    expect(list).toContain("overflow-y-auto");
    expect(list).not.toContain("max-h-72");
  });

  test('size="default" keeps the small dialog and capped list', () => {
    const { dialog, list } = open("default");
    expect(document.querySelector('[data-slot="dialog-content"]')?.getAttribute("class")).not.toContain("sm:max-w-3xl");
    expect(dialog).not.toContain("100dvh");
    expect(list).toContain("max-h-72");
  });
});

describe("HeaderSearch (SHELL-SEARCH-02): the remote prop", () => {
  test("a scoped trigger shows its remembered query and opens with it prefilled for remote search", async () => {
    const remote = async (query: string) => query === "ambient jazz" ? [{ kind: "music", heading: "Tracks", results: [{ kind: "music", id: "1", title: "Blue Hour", href: "/track/1" }] }] : [];
    const view = render(<Harness remote={remote} scope={{ label: "Music", query: "ambient jazz" }} />);
    const trigger = view.getByRole("button", { name: "Search Music: ambient jazz" });
    expect(trigger.textContent).toContain("ambient jazz");
    fireEvent.click(trigger);
    const input = view.getByPlaceholderText("Search Music...") as HTMLInputElement;
    expect(input.value).toBe("ambient jazz");
    await settle();
    expect(view.getByText("Blue Hour")).not.toBeNull();
  });

  test("renders a caller's own remote groups as real command items, below the sidebar sections", async () => {
    const groups: SearchGroup[] = [{ kind: "conversation", heading: "Conversations", results: [{ kind: "conversation", id: "conv-1", title: "Pizza night plans", subtitle: "3 days ago", href: "/chat?conversation=conv-1" }] }];
    const remote = async (query: string) => (query === "pizza" ? groups : []);
    const { getByRole, getByPlaceholderText, getByText, getByTestId } = render(<Harness remote={remote} />);
    fireEvent.click(getByRole("button", { name: "Search" }));
    fireEvent.change(getByPlaceholderText("Search..."), { target: { value: "pizza" } });
    await settle();
    expect(getByText("Pizza night plans")).not.toBeNull();
    expect(getByText("3 days ago")).not.toBeNull();
    fireEvent.click(getByText("Pizza night plans"));
    expect(getByTestId("location").textContent).toBe("/chat");
  });

  // A review caught this: cmdk's own default `filter` re-scores every
  // `CommandItem` by a fuzzy match against the typed query, dropping a
  // remote result whose title has no textual resemblance to the query
  // - exactly the case a server-side relevance match (matched on body
  // text, a synonym, a tag) can produce. "sea" matching a person named
  // "Bramble" only by household-search relevance, not by any substring
  // of "Bramble" itself, is the regression case.
  test("a remote result with no textual resemblance to the query still renders - server relevance, not cmdk's own fuzzy filter", async () => {
    const groups: SearchGroup[] = [{ kind: "person", heading: "People", results: [{ kind: "person", id: "p-1", title: "Bramble", href: "/people" }] }];
    const remote = async (query: string) => (query === "sea" ? groups : []);
    const { getByRole, getByPlaceholderText, getByText } = render(<Harness remote={remote} />);
    fireEvent.click(getByRole("button", { name: "Search" }));
    fireEvent.change(getByPlaceholderText("Search..."), { target: { value: "sea" } });
    await settle();
    expect(getByText("Bramble")).not.toBeNull();
  });

  // Found live testing SHELL-SEARCH-02 (home, 8787): selecting a result
  // navigated, but the NEXT open of the dialog (any page - this
  // component is mounted once in FullLayout and outlives navigation)
  // still showed the previous query, with new typing appended onto it.
  // go()'s own bare setOpen(false) skipped onOpenChange's reset -
  // CommandDialog's onOpenChange only fires from the dialog's own close
  // triggers (Escape, outside click), never just because a parent
  // re-renders with a different `open` value.
  test("selecting a result clears the query - the next open starts fresh, not appended to the old one", async () => {
    const groups: SearchGroup[] = [{ kind: "app", heading: "Apps", results: [{ kind: "app", id: "weather", title: "Weather", href: "/apps/weather" }] }];
    const remote = async () => groups;
    const { getByRole, getByPlaceholderText, getByText, queryByText } = render(<Harness remote={remote} />);
    fireEvent.click(getByRole("button", { name: "Search" }));
    fireEvent.change(getByPlaceholderText("Search..."), { target: { value: "we" } });
    await settle();
    fireEvent.click(getByText("Weather"));
    fireEvent.click(getByRole("button", { name: "Search" }));
    expect((getByPlaceholderText("Search...") as HTMLInputElement).value).toBe("");
    expect(queryByText("Weather")).toBeNull();
  });

  test("never calls remote below two characters", async () => {
    let calls = 0;
    const remote = async () => {
      calls += 1;
      return [];
    };
    const { getByRole, getByPlaceholderText } = render(<Harness remote={remote} />);
    fireEvent.click(getByRole("button", { name: "Search" }));
    fireEvent.change(getByPlaceholderText("Search..."), { target: { value: "p" } });
    await settle();
    expect(calls).toBe(0);
  });

  test("a rejected remote call leaves the previous groups on screen, never a crash", async () => {
    const groups: SearchGroup[] = [{ kind: "app", heading: "Apps", results: [{ kind: "app", id: "weather", title: "Weather", href: "/apps/weather" }] }];
    let shouldFail = false;
    const remote = async () => {
      if (shouldFail) throw new Error("network hiccup");
      return groups;
    };
    const { getByRole, getByPlaceholderText, getByText } = render(<Harness remote={remote} />);
    fireEvent.click(getByRole("button", { name: "Search" }));
    fireEvent.change(getByPlaceholderText("Search..."), { target: { value: "we" } });
    await settle();
    expect(getByText("Weather")).not.toBeNull();
    shouldFail = true;
    fireEvent.change(getByPlaceholderText("Search..."), { target: { value: "wea" } });
    await settle();
    expect(getByText("Weather")).not.toBeNull();
  });

  test("with no remote prop, no remote group ever renders - unchanged from SHELL-SEARCH-01", async () => {
    const { getByRole, getByPlaceholderText, queryByText } = render(<Harness />);
    fireEvent.click(getByRole("button", { name: "Search" }));
    fireEvent.change(getByPlaceholderText("Search..."), { target: { value: "conversations" } });
    await settle();
    expect(queryByText("Conversations")).toBeNull();
  });
});

describe("HeaderSearch (SEARCH-MODERN-04): tabs, rich rows, Ask", () => {
  const groups: SearchGroup[] = [
    { kind: "conversation", heading: "Conversations", results: [{ kind: "conversation", id: "c1", title: "Northern lights chat", snippet: "Charged particles from the solar wind", meta: "Mar 14", href: "/chat?conversation=c1", match: [0, 8] }] },
    { kind: "reference", heading: "Wikipedia", results: [{ kind: "reference", id: "aurora", title: "Aurora", source: "Wikipedia", snippet: "A natural light display", action: "Open", href: "/reference/wiki/Aurora" }] },
  ];

  test("a typed query shows tabs; Chats keeps only chat results; rich fields render", async () => {
    const { getByRole, getByPlaceholderText, queryByText, getByText } = render(<Harness remote={async () => groups} />);
    fireEvent.click(getByRole("button", { name: "Search" }));
    fireEvent.change(getByPlaceholderText("Search..."), { target: { value: "aurora" } });
    await settle();
    expect(getByText("Charged particles from the solar wind")).not.toBeNull();
    expect(getByText("A natural light display")).not.toBeNull();
    fireEvent.click(getByRole("tab", { name: "Chats" }));
    expect(queryByText("A natural light display")).toBeNull();
    expect(getByText("Charged particles from the solar wind")).not.toBeNull();
  });

  test("the Ask row is last and calls onAsk with the typed text", async () => {
    const asked: string[] = [];
    const view = render(
      <MemoryRouter initialEntries={["/"]}>
        <HeaderSearch onAsk={(q) => asked.push(q)} />
      </MemoryRouter>,
    );
    fireEvent.click(view.getByRole("button", { name: "Search" }));
    const input = view.getByPlaceholderText("Search...");
    fireEvent.change(input, { target: { value: "zzzz nothing" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(asked).toEqual(["zzzz nothing"]);
  });
});

describe("HeaderSearch (SEARCH-MODERN-04): options from context", () => {
  test("recents and Ask come from the context provider when no prop is given", () => {
    const asked: string[] = [];
    const view = render(
      <HeaderSearchOptionsContext.Provider value={{ recents: [{ kind: "conversation", id: "c9", title: "Pizza night plans", href: "/chat?conversation=c9" }], onAsk: (q) => asked.push(q) }}>
        <MemoryRouter initialEntries={["/"]}>
          <HeaderSearch />
        </MemoryRouter>
      </HeaderSearchOptionsContext.Provider>,
    );
    fireEvent.click(view.getByRole("button", { name: "Search" }));
    expect([...document.querySelectorAll('[role="option"]')].map((row) => row.textContent)).toContain("Pizza night plans");
    const input = view.getByPlaceholderText("Search...");
    fireEvent.change(input, { target: { value: "qqqq" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(asked).toEqual(["qqqq"]);
  });
});

describe("HeaderSearch actions", () => {
  test("shows Actions only when actions exist", () => {
    const empty = render(<MemoryRouter><HeaderSearch /></MemoryRouter>);
    fireEvent.click(empty.getByRole("button", { name: "Search" }));
    expect(empty.queryByRole("tab", { name: "Actions" })).toBeNull();
    empty.unmount();

    const view = render(<MemoryRouter><HeaderSearch actions={[{ kind: "action", id: "archive", label: "Archive" }]} onAction={() => {}} /></MemoryRouter>);
    fireEvent.click(view.getByRole("button", { name: "Search" }));
    expect(view.getByRole("tab", { name: "Actions" })).not.toBeNull();
  });

  test("disabled actions show their reason and Enter cannot run them", () => {
    const ran: string[] = [];
    const view = render(<MemoryRouter><HeaderSearch actions={[{ kind: "action", id: "export", label: "Export", disabled: true, disabledReason: "Save the project first." }]} onAction={(action) => ran.push(action.id)} /></MemoryRouter>);
    fireEvent.click(view.getByRole("button", { name: "Search" }));
    fireEvent.click(view.getByRole("tab", { name: "Actions" }));
    const row = view.getByRole("option", { name: /Export/ });
    expect(row.textContent).toContain("Save the project first.");
    expect(row.getAttribute("aria-disabled")).toBe("true");
    fireEvent.keyDown(view.getByPlaceholderText("Search..."), { key: "Enter" });
    expect(ran).toEqual([]);
  });
});

describe("HeaderSearch (WEB-TAB-02): the Web tab", () => {
  function setup(webSearch: (q: string) => Promise<{ results: { kind: string; id: string; title: string; href: string; source?: string; snippet?: string; action?: string }[]; note?: string }>) {
    const view = render(
      <MemoryRouter initialEntries={["/"]}>
        <HeaderSearch webSearch={webSearch} />
      </MemoryRouter>,
    );
    fireEvent.click(view.getByRole("button", { name: "Search" }));
    const input = view.getByPlaceholderText("Search...");
    fireEvent.change(input, { target: { value: "tea" } });
    return { view, input };
  }

  test("no Web tab without a webSearch function", () => {
    const view = render(
      <MemoryRouter initialEntries={["/"]}>
        <HeaderSearch />
      </MemoryRouter>,
    );
    fireEvent.click(view.getByRole("button", { name: "Search" }));
    fireEvent.change(view.getByPlaceholderText("Search..."), { target: { value: "tea" } });
    expect(view.queryByRole("tab", { name: "Web" })).toBeNull();
  });

  test("typing never calls webSearch; Enter on the Web tab calls it once and shows the rows", async () => {
    const calls: string[] = [];
    const { view, input } = setup(async (q) => {
      calls.push(q);
      return { results: [{ kind: "web", id: "w1", title: "How to brew tea", href: "https://example.com/tea", source: "example.com", snippet: "Steep for three minutes", action: "Open" }] };
    });
    await settle();
    fireEvent.click(view.getByRole("tab", { name: "Web" }));
    expect(calls).toEqual([]);
    expect(document.body.textContent).toContain("Nothing is sent to the web until you press Enter.");
    expect(document.body.textContent).toContain("Press Enter to search the web · Esc to close");
    fireEvent.keyDown(input, { key: "Enter" });
    await settle();
    expect(calls).toEqual(["tea"]);
    expect([...document.querySelectorAll('[role="option"]')].map((row) => row.textContent).join("|")).toContain("How to brew tea");
  });

  test("the route's own reason is shown when there are no rows, and a failed search says it did not answer", async () => {
    const reason = setup(async () => ({ results: [], note: "Web search is off for this household." }));
    fireEvent.click(reason.view.getByRole("tab", { name: "Web" }));
    fireEvent.keyDown(reason.input, { key: "Enter" });
    await settle();
    expect(document.body.textContent).toContain("Web search is off for this household.");
    cleanup();
    const failed = setup(async () => {
      throw new Error("boom");
    });
    fireEvent.click(failed.view.getByRole("tab", { name: "Web" }));
    fireEvent.keyDown(failed.input, { key: "Enter" });
    await settle();
    expect(document.body.textContent).toContain("Web search did not answer");
  });

  test("a web row opens in a new tab with no opener, and editing the query hides stale rows", async () => {
    const opened: unknown[][] = [];
    const original = window.open;
    window.open = ((...args: unknown[]) => {
      opened.push(args);
      return null;
    }) as typeof window.open;
    try {
      const { view, input } = setup(async () => ({ results: [{ kind: "web", id: "w1", title: "Tea guide", href: "https://example.com/tea" }] }));
      fireEvent.click(view.getByRole("tab", { name: "Web" }));
      fireEvent.keyDown(input, { key: "Enter" });
      await settle();
      fireEvent.change(input, { target: { value: "tea bags" } });
      expect(document.body.textContent).not.toContain("Tea guide");
      fireEvent.change(input, { target: { value: "tea" } });
      fireEvent.keyDown(input, { key: "Enter" });
      expect(opened).toEqual([["https://example.com/tea", "_blank", "noopener,noreferrer"]]);
    } finally {
      window.open = original;
    }
  });
});

describe("HeaderSearch (MEDIA-HEADER-01): the scope prop", () => {
  test("the trigger is named for the app and opens a dialog titled and worded for it", () => {
    const { getByRole, getByPlaceholderText, queryByRole } = render(<Harness scope={{ label: "Music" }} />);
    expect(queryByRole("button", { name: "Search" })).toBeNull();
    fireEvent.click(getByRole("button", { name: "Search Music" }));
    expect(getByPlaceholderText("Search Music...")).not.toBeNull();
    expect(document.body.textContent).toContain("Search Music \u00b7 Esc to close");
  });

  test("it lists no shell pages and Cmd+K does not open it", () => {
    const { getByRole, getByPlaceholderText, queryByPlaceholderText } = render(<Harness scope={{ label: "Music" }} />);
    fireEvent.keyDown(document, { key: "k", metaKey: true });
    expect(queryByPlaceholderText("Search Music...")).toBeNull();
    fireEvent.click(getByRole("button", { name: "Search Music" }));
    expect(document.querySelectorAll('[role="option"]').length).toBe(0);
    fireEvent.change(getByPlaceholderText("Search Music..."), { target: { value: "fam" } });
    expect(document.querySelectorAll('[role="option"]').length).toBe(0);
  });

  test("a typed query shows the caller's results with no tabs and no Ask row", async () => {
    const groups: SearchGroup[] = [{ kind: "media", heading: "Songs", results: [{ kind: "media", id: "s1", title: "Blue Hour", href: "/apps/music/play?id=s1" }] }];
    const { getByRole, getByPlaceholderText, getByText, queryByText, queryByRole } = render(
      <HeaderSearchOptionsContext.Provider value={{ onAsk: () => {} }}>
        <Harness remote={async () => groups} scope={{ label: "Music" }} />
      </HeaderSearchOptionsContext.Provider>,
    );
    fireEvent.click(getByRole("button", { name: "Search Music" }));
    fireEvent.change(getByPlaceholderText("Search Music..."), { target: { value: "blue" } });
    await settle();
    expect(getByText("Blue Hour")).not.toBeNull();
    expect(queryByText(/^Ask:/)).toBeNull();
    expect(queryByRole("tab")).toBeNull();
  });
});

describe("HeaderSearch (spotlight look)", () => {
  const media: SearchGroup[] = [
    { kind: "media", heading: "Media", results: [
      { kind: "media", id: "m1", title: "Neon Rain", source: "Music", thumbnail: "/neon.jpg", href: "/media/m1" },
      { kind: "media", id: "m2", title: "Neon Rain (Bass)", source: "Music", href: "/media/m2" },
    ] },
  ];

  test("the palette uses the spotlight variant", () => {
    const view = render(<Harness />);
    fireEvent.click(view.getByRole("button", { name: "Search" }));
    expect(document.querySelector('[data-slot="command-palette"]')?.getAttribute("data-variant")).toBe("spotlight");
  });

  test("a typed query shows the first result alone as the Top hit, with its picture in the tile", async () => {
    const view = render(<Harness remote={async () => media} />);
    fireEvent.click(view.getByRole("button", { name: "Search" }));
    fireEvent.change(view.getByPlaceholderText("Search..."), { target: { value: "neon" } });
    await settle();
    const top = view.getByRole("group", { name: "Top hit" });
    expect(top.textContent).toContain("Neon Rain");
    expect(top.querySelector("img")?.getAttribute("src")).toBe("/neon.jpg");
    expect(view.getByRole("group", { name: "Media" }).textContent).toContain("Neon Rain (Bass)");
  });

  test("when only the Ask row exists there is no Top hit", () => {
    const view = render(
      <MemoryRouter initialEntries={["/"]}>
        <HeaderSearch onAsk={() => {}} />
      </MemoryRouter>,
    );
    fireEvent.click(view.getByRole("button", { name: "Search" }));
    fireEvent.change(view.getByPlaceholderText("Search..."), { target: { value: "zzzz nothing" } });
    expect(view.queryByRole("group", { name: "Top hit" })).toBeNull();
  });

  test("the empty state lists Recent before the shell pages", () => {
    const view = render(
      <HeaderSearchOptionsContext.Provider value={{ recents: [{ kind: "conversation", id: "c9", title: "Pizza night plans", href: "/chat?conversation=c9" }] }}>
        <MemoryRouter initialEntries={["/"]}>
          <HeaderSearch />
        </MemoryRouter>
      </HeaderSearchOptionsContext.Provider>,
    );
    fireEvent.click(view.getByRole("button", { name: "Search" }));
    const labels = view.getAllByRole("group").map((group) => group.getAttribute("aria-label"));
    expect(labels[0]).toBe("Recent");
    expect(labels.length).toBeGreaterThan(1);
  });
});
