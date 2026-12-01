// ACTIVITY-01. The Activity page over the fake client: running with progress and time left, the line with each reason, the computer, recent work,
// Pause and Stop going to the Stack, the read-only sentence, and honest silence where the Stack has no number.
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import axe from "axe-core";
import type { StackActivity, StackActivityItem } from "@maipai/spec/stack/ts/stack-activity";
import { StackActivityPage } from "./StackActivityPage";
import { createFakeStackClient } from "./fakeStackClient";
import { activityHeadline, durationText, outcomeText, roleLabel } from "./activityWords";

afterEach(cleanup);
const screen = within(document.body);
const GB = 1024 ** 3;
const item = (over: Partial<StackActivityItem> & { id: string }): StackActivityItem => ({ kind: "video.generate", label: "Video", role: "video", model: "ltx-video", state: "running", percent: 42, started_at: "2026-12-01T19:00:00Z", elapsed_s: 300, eta_s: 410, position: null, waiting_reason: null, can_pause: false, can_cancel: true, outcome: null, ...over });
const seed = (): StackActivity => ({
  sampled_at: "2026-12-01T19:05:00Z", health: "ok",
  running: [item({ id: "v1" })],
  queued: [item({ id: "p1", label: "Picture", kind: "image.generate", role: "image", model: "flux-schnell", state: "queued", percent: null, started_at: null, elapsed_s: null, eta_s: null, position: 1, waiting_reason: "Waiting for the video to finish. They cannot run together on this computer." })],
  recent: [item({ id: "d1", state: "done", percent: 100, eta_s: null, can_cancel: false, outcome: "Finished in 6 minutes." })],
  engines: [{ id: "ltx-video", role: "video", state: "loaded", bytes: 20 * GB, job_id: "v1" }],
  computer: { memory: { total_bytes: 64 * GB, free_bytes: 9 * GB, budget_bytes: 52 * GB, pressure: "warn" }, hottest_c: 61.5 },
  needs_attention: 2,
});
const click = (el: HTMLElement) => act(async () => { fireEvent.click(el); });

describe("activity page", () => {
  test("says what the job is and which app asked, in running, waiting and recent rows", async () => {
    const a = seed();
    a.running[0] = { ...a.running[0]!, label: "Video generation", detail: "Boost", source: "MaiPai Home" };
    a.queued[0] = { ...a.queued[0]!, label: "Picture", detail: null, source: "Notes app" };
    a.recent[0] = { ...a.recent[0]!, source: "Podcast ads" };
    render(<StackActivityPage client={createFakeStackClient({ activity: a })} pollMs={0} />);
    const run = await screen.findByTestId("activity-v1");
    expect(within(run).getByText("Video generation (Boost)")).toBeTruthy();
    expect(screen.getByTestId("activity-source-v1").textContent).toBe("Asked by MaiPai Home");
    expect(screen.getByTestId("activity-source-p1").textContent).toBe("Asked by Notes app");
    expect(screen.getByTestId(`activity-source-${a.recent[0]!.id}`).textContent).toBe("Asked by Podcast ads");
    expect(within(screen.getByTestId("activity-p1")).queryByText(/\(/)).toBeNull();
  });
  test("shows running work with percent and time left, the line with its reason, the computer and recent work", async () => {
    render(<StackActivityPage client={createFakeStackClient({ activity: seed() })} pollMs={0} />);
    const run = await screen.findByTestId("activity-v1");
    expect(within(run).getByText("42%")).toBeTruthy();
    expect(within(run).getByText("7 min left")).toBeTruthy();
    expect(within(run).getByTestId("activity-cost-v1").textContent).toBe("Uses 20 GB of memory (38% of the AI budget)");
    expect(within(run).getByText("5 min so far")).toBeTruthy();
    const queued = screen.getByTestId("activity-p1");
    expect(within(queued).getByText("#1")).toBeTruthy();
    expect(within(queued).getByText(/cannot run together/)).toBeTruthy();
    expect(screen.getByText("Memory is getting tight")).toBeTruthy();
    expect(screen.getByText(/Hottest part 62°C/)).toBeTruthy();
    expect(screen.getByTestId("activity-engine-ltx-video").textContent).toContain("In memory");
    expect(screen.getByTestId("activity-engine-ltx-video").textContent).toContain("Video");
    expect(screen.getByTestId("activity-tile-memory").textContent).toContain("86%");
    expect(screen.getByTestId("activity-budget").textContent).toContain("20 GB of 52 GB");
    expect(within(screen.getByTestId("activity-d1")).getByText("Finished in 6 minutes.")).toBeTruthy();
    expect(screen.getByTestId("activity-headline").textContent).toBe("1 job running, 1 waiting");
    expect(document.body.textContent).not.toMatch(/\d{9,}/);
  });

  test("an item the Stack cannot time shows no made-up time", async () => {
    const data = seed();
    data.running[0] = item({ id: "v1", percent: null, eta_s: null, elapsed_s: 90 });
    render(<StackActivityPage client={createFakeStackClient({ activity: data })} pollMs={0} />);
    const run = await screen.findByTestId("activity-v1");
    expect(within(run).queryByText(/left/)).toBeNull();
    expect(within(run).getByText("2 min so far")).toBeTruthy();
    expect(within(run).queryByRole("progressbar")).toBeNull();
  });

  test("Stop goes to the Stack and the row leaves; Pause shows only where the Stack allows it", async () => {
    const data = seed();
    data.running[0] = item({ id: "v1", can_pause: true });
    const client = createFakeStackClient({ activity: data });
    render(<StackActivityPage client={client} pollMs={0} />);
    await click(await screen.findByRole("button", { name: "Pause Video" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Resume Video" })).toBeTruthy());
    expect(screen.queryByRole("button", { name: "Pause Picture" })).toBeNull();
    await click(screen.getByRole("button", { name: "Stop Picture" }));
    await waitFor(() => expect(screen.queryByTestId("activity-p1")).toBeNull());
    expect(client.calls.some((c) => c.method === "activity.cancel" && c.args[0] === "p1")).toBe(true);
  });

  test("a person who may only look sees the sentence and no buttons", async () => {
    render(<StackActivityPage client={createFakeStackClient({ activity: seed() })} pollMs={0} readOnly="Ask an admin to pause or stop work." />);
    await screen.findByTestId("activity-v1");
    expect(screen.getByText("Ask an admin to pause or stop work.")).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Stop/ })).toBeNull();
  });

  test("idle says so, a failed read says what to do, needs-you links to Health", async () => {
    const idle = createFakeStackClient();
    render(<StackActivityPage client={idle} pollMs={0} />);
    await screen.findByText("Nothing is running right now.");
    expect(screen.getByTestId("activity-headline").textContent).toBe("Idle. Nothing is running or waiting.");
    cleanup();
    const bad = createFakeStackClient({ activity: seed() });
    bad.failNext("activity.read" as never, "The Stack did not answer. Check that it is running.", "down");
    render(<StackActivityPage client={bad} pollMs={0} onOpenScreen={() => {}} />);
    expect((await screen.findByRole("alert")).textContent).toContain("Check that it is running");
    cleanup();
    const opened: string[] = [];
    render(<StackActivityPage client={createFakeStackClient({ activity: seed() })} pollMs={0} onOpenScreen={(id) => opened.push(id)} />);
    await click(await screen.findByRole("button", { name: "Open Health" }));
    expect(opened).toEqual(["health"]);
  });

  test("draws nothing when the host has no activity client, and passes an accessibility scan", async () => {
    const none = createFakeStackClient();
    delete (none as { activity?: unknown }).activity;
    const empty = render(<StackActivityPage client={none} pollMs={0} />);
    await act(async () => {});
    expect(empty.container.innerHTML).toBe("");
    cleanup();
    const view = render(<StackActivityPage client={createFakeStackClient({ activity: seed() })} pollMs={0} />);
    await screen.findByTestId("activity-v1");
    const result = await axe.run(view.container);
    expect(result.violations.map((v) => v.id)).toEqual([]);
  });
});

describe("recent work", () => {
  test("shows the latest five, counts by kind, says 1 second, highlights a failure, and expands on request", async () => {
    const data = seed();
    data.recent = [
      item({ id: "r0", label: "Picture", state: "failed", outcome: "Ran out of memory.", can_cancel: false }),
      item({ id: "r1", label: "Media work", state: "done", outcome: "Finished in 1 seconds.", can_cancel: false }),
      ...[2, 3, 4, 5, 6].map((n) => item({ id: `r${n}`, label: "Media work", state: "done", outcome: "Finished in 4 seconds.", can_cancel: false })),
    ];
    render(<StackActivityPage client={createFakeStackClient({ activity: data })} pollMs={0} />);
    await screen.findByTestId("activity-r0");
    expect(screen.getByText("Finished in 1 second.")).toBeTruthy();
    expect(screen.queryByTestId("activity-r5")).toBeNull();
    expect(screen.getByTestId("activity-recent-counts").textContent).toContain("Media work ×6");
    expect(within(screen.getByTestId("activity-r0")).getByText("Failed")).toBeTruthy();
    await click(screen.getByRole("button", { name: "Show 2 more" }));
    expect(screen.getByTestId("activity-r6")).toBeTruthy();
  });
});

describe("activity words", () => {
  test("durations and headline", () => {
    expect(durationText(40)).toBe("40 s");
    expect(durationText(300)).toBe("5 min");
    expect(durationText(4800)).toBe("1 h 20 min");
    expect(durationText(null)).toBe("");
    expect(roleLabel("stt")).toBe("Listening");
    expect(outcomeText("Finished in 1 minutes.")).toBe("Finished in 1 minute.");
    expect(activityHeadline({ running: [], queued: [] })).toBe("Idle. Nothing is running or waiting.");
  });
});
