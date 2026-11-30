import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { StackFitAllocation } from "./StackFitAllocation";
import { FAKE_FIT } from "./fakeStackFit";

afterEach(cleanup);
const screen = within(document.body);
const label = (id: string): string => ({ chat: "Chat", pictures: "Pictures" })[id] ?? id;

test("each card gets its own bar, with its name and whether it is external", () => {
  render(<StackFitAllocation fit={FAKE_FIT} featureLabel={label} />);
  expect(screen.getByTestId("fit-device-gpu-internal").textContent).toContain("RTX 2070 Super");
  expect(screen.getByTestId("fit-device-gpu-egpu").textContent).toContain("External");
  expect(screen.getByTestId("fit-totals").textContent).toContain("not shared across cards");
});

test("the unplug toggle shows what survives and what stops", () => {
  render(<StackFitAllocation fit={FAKE_FIT} featureLabel={label} />);
  fireEvent.click(screen.getByText("If the external cards are removed"));
  expect(screen.queryByTestId("fit-device-gpu-egpu")).toBeNull();
  expect(screen.getByTestId("fit-allocation").textContent).toContain("Stops while unplugged: Pictures");
});

test("a machine with no external card has no toggle", () => {
  const solo = { ...FAKE_FIT, devices_seen: FAKE_FIT.devices_seen.filter((d) => !d.volatile) };
  render(<StackFitAllocation fit={solo} featureLabel={label} />);
  expect(screen.queryByText("If the external cards are removed")).toBeNull();
});
