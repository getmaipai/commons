// STORAGE-USAGE-01. The disk-use page over the fake client: the split per drive, models against everything else, the per-feature list, an unplugged
// drive, and the Stack's sentence when the read fails.
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { StackStoragePage, storageSegments } from "./StackStoragePage";
import { createFakeStackClient } from "./fakeStackClient";
import storageSeed from "./fakeStackStorage.json";
import type { StackStorageUsage } from "./StackClient";

afterEach(cleanup);
const screen = within(document.body);

describe("Storage page", () => {
  test("draws one bar per connected drive with each part's size", async () => {
    render(<StackStoragePage client={createFakeStackClient()} />);
    const main = await screen.findByTestId("storage-drive-main");
    expect(main.textContent).toContain("620 GB");
    for (const kind of ["models", "styles", "engines", "stack_data", "other"]) expect(within(main).getByTestId(`storage-segment-main-${kind}`)).toBeTruthy();
    expect(within(main).getByText("Stack data")).toBeTruthy();
    expect(within(screen.getByTestId("storage-drive-backup")).queryByTestId("storage-segment-backup-styles")).toBeNull();
  });
  test("an unplugged drive says it is not connected and draws no bar", async () => {
    render(<StackStoragePage client={createFakeStackClient()} />);
    const off = await screen.findByTestId("storage-drive-offline");
    expect(off.textContent).toContain("Not connected");
    expect(off.querySelector("[role=img]")).toBeNull();
  });
  test("the totals card sets models against everything else, and models are listed by feature across drives", async () => {
    render(<StackStoragePage client={createFakeStackClient()} />);
    await screen.findByTestId("storage-totals");
    expect(screen.getByTestId("storage-total-models").textContent).toContain("27%");
    expect(screen.getByTestId("storage-total-other").textContent).toContain("73%");
    expect(screen.getByTestId("storage-feature-chat").textContent).toContain("120 GB");
    expect(screen.getByTestId("storage-feature-music").textContent).toContain("90 GB");
  });
  test("Measure again asks for a fresh measurement", async () => {
    const client = createFakeStackClient();
    render(<StackStoragePage client={client} />);
    await screen.findByTestId("storage-totals");
    await act(async () => { fireEvent.click(screen.getByText("Measure again")); });
    expect(client.calls.filter((c) => c.method === "storage.usage").map((c) => c.args[0])).toEqual([false, true]);
  });
  test("a failed read shows the Stack's sentence", async () => {
    const client = createFakeStackClient();
    client.failNext("storage.usage", "The Stack could not read the disks. Try again in a minute.");
    render(<StackStoragePage client={client} />);
    expect((await screen.findByRole("alert")).textContent).toContain("could not read the disks");
  });
  test("segment shares never exceed the drive", () => {
    const pct = storageSegments((storageSeed as unknown as StackStorageUsage).drives[0]!).reduce((n, s) => n + s.percent, 0);
    expect(pct).toBeCloseTo(62, 5);
  });
});
