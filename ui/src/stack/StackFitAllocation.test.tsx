import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { StackFitAllocation } from "./StackFitAllocation";
import { fakeFit } from "./fakeStackFit";

afterEach(cleanup);
const screen = within(document.body);
const label = (id: string): string => ({ chat: "Chat", pictures: "Pictures", voice: "Voice" })[id] ?? id;

test("each device gets its own bar with its name, its segments and what is free", () => {
  render(<StackFitAllocation fit={fakeFit()} featureLabel={label} />);
  expect(screen.getByTestId("fit-device-gpu-internal").textContent).toContain("RTX 2070 Super");
  expect(screen.getByTestId("fit-device-gpu-egpu").textContent).toContain("Plugged in");
  expect(screen.getByTestId("fit-free-gpu-internal").textContent).toMatch(/GB free/);
  expect(screen.getByTestId("fit-reserve")).toBeTruthy();
  expect(screen.getByTestId("fit-details").textContent).toContain("not shared between cards");
});

test("a slice's hover gives the model file and the context and working space", () => {
  render(<StackFitAllocation fit={fakeFit()} featureLabel={label} />);
  const title = screen.getByTestId("fit-segment-chat").getAttribute("title") ?? "";
  expect(title).toContain("Qwen3 8B");
  expect(title).toContain("context and working space");
  expect(title).toContain("measured");
});

test("switching a feature off leaves its room free", () => {
  const withPictures = fakeFit(["chat", "pictures"]);
  const without = fakeFit(["chat"]);
  expect(without.full.totals.free_bytes).toBeGreaterThan(withPictures.full.totals.free_bytes);
});

test("the unplug link shows what stays and what stops, and is absent with no external card", () => {
  render(<StackFitAllocation fit={fakeFit()} featureLabel={label} />);
  fireEvent.click(screen.getByText("See what stays if the external cards are unplugged"));
  expect(screen.queryByTestId("fit-device-gpu-egpu")).toBeNull();
  expect(screen.getByTestId("fit-allocation").textContent).toContain("Stops while unplugged: Pictures");
  cleanup();
  const solo = { ...fakeFit(), devices_seen: fakeFit().devices_seen.filter((d) => !d.volatile) };
  render(<StackFitAllocation fit={solo} featureLabel={label} />);
  expect(screen.queryByText("See what stays if the external cards are unplugged")).toBeNull();
});
