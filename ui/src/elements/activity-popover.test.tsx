import { afterEach, describe, expect, test, mock } from "bun:test";
import { cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { StatusCard } from "./status-card";
import { ActivityPopover, type ActivityPopoverItem } from "./activity-popover";

afterEach(cleanup);

const entries: ActivityPopoverItem[] = [
  { id: "done-old", state: "done", title: "Old result", at: "2026-11-10T10:00:00Z" },
  { id: "running-old", state: "running", title: "Running old", progress: 34, at: "2026-11-10T10:00:00Z" },
  { id: "failed-new", state: "failed", title: "Failed new", at: "2026-11-11T12:00:00Z" },
  { id: "running-new", state: "running", title: "Running new", progress: 68, at: "2026-11-11T12:00:00Z" },
  { id: "done-new", state: "done", title: "New result", at: "2026-11-11T11:00:00Z" },
];

describe("ActivityPopover", () => {
  test("renders the optional footer link when idle", async () => {
    const view = render(<ActivityPopover items={[]} onOpen={() => {}} footerHref="/activity" footerLabel="View activity" />);
    fireEvent.click(view.getByRole("button", { name: "Activity" }));
    const link = await view.findByRole("link", { name: "View activity" });
    expect(link.getAttribute("href")).toBe("/activity");
  });
  test("orders running items first and then completed or failed items newest first", async () => {
    const view = render(<ActivityPopover items={entries} limit={10} onOpen={() => {}} emptyLabel="Nothing here" />);
    fireEvent.click(view.getByRole("button", { name: "Activity" }));
    await waitFor(() => expect(view.getByText("Running new")).toBeTruthy());
    expect([...document.querySelectorAll("[data-slot=activity-popover-list] li section > div > div:nth-child(1)")].map((el) => el.textContent)).toEqual(["Running new", "Running old", "Failed new", "New result", "Old result"]);
  });

  test("shows running count, opens selected item, and exposes the progress value", async () => {
    const onOpen = mock(() => {});
    const view = render(<ActivityPopover items={entries} limit={10} onOpen={onOpen} emptyLabel="Nothing here" />);
    const bell = view.getByRole("button", { name: "Activity" });
    expect(bell.textContent).toContain("2");
    fireEvent.click(bell);
    await waitFor(() => expect(view.getByLabelText("68%")).toBeTruthy());
    const row = view.getByText("New result").closest("section") as HTMLElement;
    fireEvent.click(within(row).getByRole("button", { name: "Open" }));
    expect(onOpen).toHaveBeenCalledWith("done-new");
  });

  test("renders empty copy and returns focus to the bell on close", async () => {
    const view = render(<ActivityPopover items={[]} onOpen={() => {}} emptyLabel="Nothing here" />);
    const bell = view.getByRole("button", { name: "Activity" });
    fireEvent.click(bell);
    await waitFor(() => expect(view.getByText("Nothing here")).toBeTruthy());
    fireEvent.keyDown(document.activeElement ?? bell, { key: "Escape" });
    await waitFor(() => expect(document.activeElement).toBe(bell));
  });

  test("uses token colors and readable text and hit areas", () => {
    const { container, getByRole } = render(<ActivityPopover items={entries} onOpen={() => {}} emptyLabel="Nothing here" />);
    const bell = getByRole("button", { name: "Activity" });
    expect(bell.className).toContain("size-12");
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b|\brgb\(/i);
    expect(container.innerHTML).not.toMatch(/text-(?:\[\d+px\]|\[\d+\.\d+px\])/);
  });

  test("keeps the bell trigger by default with the running badge", () => {
    const view = render(<ActivityPopover items={entries} onOpen={() => {}} emptyLabel="Nothing here" />);
    const trigger = view.getByRole("button", { name: "Activity" });
    expect(trigger.className).toContain("size-12");
    expect(trigger.textContent).toContain("2");
    expect(trigger.querySelector('[role="progressbar"]')).toBeNull();
  });

  test("shows a capsule with normalized running progress and a stable percent slot", () => {
    const view = render(<ActivityPopover trigger="capsule" items={[{ id: "run", state: "running", title: "Run", progress: 0.42 }]} onOpen={() => {}} emptyLabel="Nothing here" />);
    const trigger = view.getByRole("button", { name: "Activity, making 42 percent" });
    const ring = trigger.querySelector('[role="progressbar"]');
    expect(trigger.textContent).toContain("Making 42%");
    expect(ring?.getAttribute("aria-valuenow")).toBe("42");
    expect(trigger.querySelector("[data-slot=activity-percent]")?.className).toContain("min-w-[3ch]");
    expect(trigger.querySelector("[data-slot=activity-percent]")?.className).toContain("tabular-nums");
  });

  test("shows indeterminate making copy when running progress is unknown", () => {
    const view = render(<ActivityPopover trigger="capsule" items={[{ id: "run", state: "running", title: "Run" }]} onOpen={() => {}} emptyLabel="Nothing here" />);
    const trigger = view.getByRole("button", { name: "Activity, making" });
    expect(trigger.textContent).toContain("Making");
    expect(trigger.querySelector('[role="progressbar"]')?.hasAttribute("aria-valuenow")).toBe(false);
  });

  test("normalizes 0 to 100 progress and reports additional running jobs", () => {
    const view = render(<ActivityPopover trigger="capsule" items={[{ id: "one", state: "running", title: "One", progress: 42 }, { id: "two", state: "running", title: "Two", progress: 0.8 }, { id: "three", state: "running", title: "Three" }]} onOpen={() => {}} emptyLabel="Nothing here" />);
    const trigger = view.getByRole("button", { name: "Activity, making 42 percent" });
    expect(trigger.textContent).toContain("Making 42%");
    expect(trigger.textContent).toContain("+2");
    expect(trigger.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow")).toBe("42");
  });

  test("shows blocked state without a progress ring", () => {
    const view = render(<ActivityPopover trigger="capsule" blocked items={entries} onOpen={() => {}} emptyLabel="Nothing here" />);
    const trigger = view.getByRole("button", { name: "Activity, Paused" });
    expect(trigger.textContent).toContain("Paused");
    expect(trigger.querySelector('[role="progressbar"]')).toBeNull();
    expect(trigger.querySelector("[data-slot=activity-blocked-dot]")?.className).toContain("status-warning");
  });

  test("uses the bell while idle even when done items exist", () => {
    const view = render(<ActivityPopover trigger="capsule" items={[{ id: "done", state: "done", title: "Finished" }]} onOpen={() => {}} emptyLabel="Nothing here" />);
    const trigger = view.getByRole("button", { name: "Activity" });
    expect(trigger.className).toContain("size-12");
    expect(trigger.querySelector("[data-slot=activity-capsule]")).toBeNull();
  });

  test("preserves Escape close and focus return in capsule mode", async () => {
    const view = render(<ActivityPopover trigger="capsule" items={[{ id: "run", state: "running", title: "Run", progress: 0.42 }]} onOpen={() => {}} emptyLabel="Nothing here" />);
    const trigger = view.getByRole("button", { name: "Activity, making 42 percent" });
    fireEvent.click(trigger);
    await waitFor(() => expect(view.getByText("Run")).toBeTruthy());
    fireEvent.keyDown(document.activeElement ?? trigger, { key: "Escape" });
    await waitFor(() => expect(document.activeElement).toBe(trigger));
  }, 20_000); // Passes in seconds alone; the full suite on a busy machine passed the 5 s default.

  test("shows at most limit rows (default 5) then a See all row that calls onSeeAll", async () => {
    const many: ActivityPopoverItem[] = Array.from({ length: 8 }, (_, i) => ({ id: `n${i}`, state: "done" as const, title: `Item ${i}`, at: `2026-11-1${i}T10:00:00Z` }));
    const onSeeAll = mock(() => {});
    const view = render(<ActivityPopover items={many} onOpen={() => {}} onSeeAll={onSeeAll} emptyLabel="Nothing here" />);
    fireEvent.click(view.getByRole("button", { name: "Activity" }));
    await waitFor(() => expect(document.querySelectorAll("[data-slot=activity-popover-list] li").length).toBe(5));
    fireEvent.click(view.getByRole("button", { name: "See all" }));
    expect(onSeeAll).toHaveBeenCalledTimes(1);
  });

  test("honors a custom limit and seeAllLabel, and hides See all when everything fits", async () => {
    const three = entries.slice(0, 3);
    const view = render(<ActivityPopover items={three} limit={2} seeAllLabel="Show everything" onSeeAll={() => {}} onOpen={() => {}} emptyLabel="Nothing here" />);
    fireEvent.click(view.getByRole("button", { name: "Activity" }));
    await waitFor(() => expect(view.getByRole("button", { name: "Show everything" })).toBeTruthy());
    expect(document.querySelectorAll("[data-slot=activity-popover-list] li").length).toBe(2);
    cleanup();
    const fits = render(<ActivityPopover items={three} limit={3} onSeeAll={() => {}} onOpen={() => {}} emptyLabel="Nothing here" />);
    fireEvent.click(fits.getByRole("button", { name: "Activity" }));
    await waitFor(() => expect(fits.getByText("Running old")).toBeTruthy());
    expect(fits.queryByRole("button", { name: "See all" })).toBeNull();
  });

  test("draws each row with the same markup as a StatusCard", async () => {
    const item: ActivityPopoverItem = { id: "a", state: "done", title: "Cover art", line: "Made in Pictures.", stateWord: "Done", kind: "picture", thumbnailUrl: "/t.webp" };
    const view = render(<ActivityPopover items={[item]} onOpen={() => {}} emptyLabel="Nothing here" />);
    fireEvent.click(view.getByRole("button", { name: "Activity" }));
    await waitFor(() => expect(view.getByText("Cover art")).toBeTruthy());
    const row = document.querySelector("[data-slot=activity-popover-list] li section") as HTMLElement;
    const ref = render(<StatusCard kind="done" stateWord="Done" title="Cover art" line="Made in Pictures." thumb="/t.webp" action={{ label: "Open", onSelect: () => {}, tone: "primary" }} />);
    const refSection = ref.container.querySelector("section") as HTMLElement;
    expect(row.getAttribute("data-status-kind")).toBe("done");
    expect(row.className).toBe(refSection.className);
    expect(row.getAttribute("style")).toBe(refSection.getAttribute("style"));
    expect(row.innerHTML).toBe(refSection.innerHTML);
  });

  test("uses a kind icon when a done row has no thumbnail", async () => {
    const items: ActivityPopoverItem[] = [
      { id: "m", state: "done", title: "A song", kind: "music" },
      { id: "v", state: "done", title: "A film", kind: "video" },
      { id: "p", state: "done", title: "A picture", kind: "picture" },
    ];
    const view = render(<ActivityPopover items={items} onOpen={() => {}} emptyLabel="Nothing here" />);
    fireEvent.click(view.getByRole("button", { name: "Activity" }));
    await waitFor(() => expect(view.getByText("A song")).toBeTruthy());
    const icons = items.map((item) => view.getByText(item.title).closest("section")!.querySelector("svg")?.getAttribute("class") ?? "");
    expect(icons[0]).toContain("music");
    expect(icons[1]).toContain("video");
    expect(icons[2]).toContain("image");
    expect(document.querySelectorAll("[data-slot=activity-popover-list] img").length).toBe(0);
  });
});


describe("ActivityPopover VC5 additions", () => {
  test("renders optional meters and notices alongside the legacy cards", async () => {
    const view = render(<ActivityPopover items={[{ id: "run", state: "running", title: "Making" }]} onOpen={() => {}} meters={{ memory: { used: 95, total: 100 } }} notices={[{ id: "notice", title: "Check this", tone: "attention" }]} />);
    fireEvent.click(view.getByRole("button", { name: /Activity/ }));
    await waitFor(() => expect(view.getByText("Check this")).toBeTruthy());
    expect(document.querySelector('[data-level="warn"]')).toBeTruthy();
  });

  test("requires confirmation before stopping a running card", async () => {
    const onStop = mock(() => {});
    const view = render(<ActivityPopover items={[{ id: "one", state: "running", title: "Making" }]} onOpen={() => {}} onStop={onStop} />);
    fireEvent.click(view.getByRole("button", { name: "Activity" }));
    await waitFor(() => expect(view.getAllByText("Making").length).toBeGreaterThan(0));
    fireEvent.click(view.getAllByRole("button", { name: "Stop" })[0]!);
    expect(onStop).not.toHaveBeenCalled();
    expect(view.getByText("Stop this task?")).toBeTruthy();
    fireEvent.click(view.getAllByRole("button", { name: "Stop" })[1]!);
    expect(onStop).toHaveBeenCalledWith("one");
  });
});
