// DOWNLOADS-01. The Downloads panel and chip over the fake client: rows, sums, pause/resume/stop, honest wording, nothing drawn when idle.
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import axe from "axe-core";
import { StackDownloads, StackDownloadsChip, StackDownloadsPage } from "./StackDownloads";
import { createFakeStackClient } from "./fakeStackClient";
import type { StackDownload } from "./StackClient";
import { chipText, timeLeftText } from "./downloadWords";

afterEach(cleanup);
const screen = within(document.body);
const GB = 1024 ** 3;
const row = (over: Partial<StackDownload> & { id: string }): StackDownload => ({ label: over.id, state: "running", percent: 50, completedBytes: 2 * GB, totalBytes: 4 * GB, bytesPerSecond: 20_000_000, status: "downloading", canPause: true, ...over });
const seed = () => [
  row({ id: "a", label: "qwen3-8b-q4.gguf", completedBytes: 2 * GB, totalBytes: 4 * GB }),
  row({ id: "b", label: "whisper-large.bin", state: "paused", bytesPerSecond: null, completedBytes: 1 * GB, totalBytes: 3 * GB }),
  row({ id: "c", label: "omlx environment", canPause: false, completedBytes: 0, totalBytes: 0, percent: 0, bytesPerSecond: null }),
];
const click = (el: HTMLElement) => act(async () => { fireEvent.click(el); });

describe("downloads panel", () => {
  test("shows each file with bytes done of total, speed and time left, and draws nothing when idle", async () => {
    const idle = render(<StackDownloads client={createFakeStackClient()} pollMs={0} />);
    await act(async () => {});
    expect(idle.container.innerHTML).toBe("");
    cleanup();
    render(<StackDownloads client={createFakeStackClient({ downloads: seed() })} pollMs={0} />);
    const a = await screen.findByTestId("download-a");
    expect(within(a).getByText("2.0 GB of 4.0 GB")).toBeTruthy();
    expect(within(a).getByText("20 MB/s")).toBeTruthy();
    expect(within(a).getByText(/left/)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/\d{8,}/);
  });

  test("pause, resume and stop go to the Stack and the row follows", async () => {
    const client = createFakeStackClient({ downloads: seed() });
    render(<StackDownloads client={client} pollMs={0} />);
    await click(await screen.findByRole("button", { name: "Pause qwen3-8b-q4.gguf" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Resume qwen3-8b-q4.gguf" })).toBeTruthy());
    expect(client.calls.some((c) => c.method === "downloads.pause" && c.args[0] === "a")).toBe(true);
    await click(screen.getByRole("button", { name: "Resume qwen3-8b-q4.gguf" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Pause qwen3-8b-q4.gguf" })).toBeTruthy());
    await click(screen.getByRole("button", { name: "Stop qwen3-8b-q4.gguf" }));
    await waitFor(() => expect(screen.queryByTestId("download-a")).toBeNull());
  });

  test("says honestly what pause keeps and that an engine download cannot be paused", async () => {
    render(<StackDownloads client={createFakeStackClient({ downloads: seed() })} pollMs={0} />);
    const b = await screen.findByTestId("download-b");
    expect(within(b).getByText(/What is downloaded so far is kept/)).toBeTruthy();
    const c = screen.getByTestId("download-c");
    expect(within(c).queryByRole("button", { name: /^Pause/ })).toBeNull();
    expect(within(c).getByText(/cannot be paused/)).toBeTruthy();
  });

  test("a failed write shows the Stack's sentence and the row stays", async () => {
    const client = createFakeStackClient({ downloads: seed() });
    render(<StackDownloads client={client} pollMs={0} />);
    client.failNext("downloads.stop", "That download already finished.");
    await click(await screen.findByRole("button", { name: "Stop qwen3-8b-q4.gguf" }));
    expect((await screen.findByRole("alert")).textContent).toBe("That download already finished.");
    expect(screen.getByTestId("download-a")).toBeTruthy();
  });

  test("has no accessibility violations", async () => {
    const { container } = render(<StackDownloads client={createFakeStackClient({ downloads: seed() })} pollMs={0} />);
    await screen.findByTestId("download-a");
    expect((await axe.run(container)).violations).toEqual([]);
  });
});

describe("downloads chip", () => {
  test("words: all moving, some paused, all paused, none", () => {
    const [a, b] = seed();
    expect(chipText([a!, { ...a!, id: "x" }])).toBe("Downloading 2, 50%");
    expect(chipText([a!, b!, { ...a!, id: "x" }])).toBe("Downloading 2 of 3, 45%");
    expect(chipText([b!])).toBe("1 download paused");
    expect(chipText([])).toBe("");
  });
  test("time left is empty when paused or the speed is unknown", () => {
    expect(timeLeftText(row({ id: "p", state: "paused" }))).toBe("");
    expect(timeLeftText(row({ id: "q", bytesPerSecond: null }))).toBe("");
  });
  test("shows while a download runs, is a button when the host gives onOpen, and hides when none", async () => {
    let opened = 0;
    render(<StackDownloadsChip client={createFakeStackClient({ downloads: seed() })} pollMs={0} onOpen={() => { opened += 1; }} />);
    await click(await screen.findByRole("button", { name: /Downloading 2 of 3/ }));
    expect(opened).toBe(1);
    cleanup();
    const none = render(<StackDownloadsChip client={createFakeStackClient()} pollMs={0} />);
    await act(async () => {});
    expect(none.container.innerHTML).toBe("");
  });
});

describe("downloads page", () => {
  test("says plainly when nothing is downloading and lists rows when something is", async () => {
    render(<StackDownloadsPage client={createFakeStackClient()} pollMs={0} />);
    expect(await screen.findByText("Nothing is downloading right now.")).toBeTruthy();
    cleanup();
    render(<StackDownloadsPage client={createFakeStackClient({ downloads: seed() })} pollMs={0} />);
    expect(await screen.findByTestId("download-a")).toBeTruthy();
    expect(screen.queryByText("Nothing is downloading right now.")).toBeNull();
  });
});

test("read-only: rows show, no Pause or Stop, and the host's sentence is said", async () => {
  render(<StackDownloadsPage client={createFakeStackClient({ downloads: seed() })} pollMs={0} readOnly="Only an admin can pause or stop downloads." />);
  expect(await screen.findByTestId("download-a")).toBeTruthy();
  expect(screen.getByText("Only an admin can pause or stop downloads.")).toBeTruthy();
  expect(screen.queryByRole("button")).toBeNull();
});
