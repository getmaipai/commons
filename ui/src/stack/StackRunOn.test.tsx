import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { StackModelsPage } from "./StackModelsPage";
import { createFakeStackClient } from "./fakeStackClient";
import { fakeFit } from "./fakeStackFit";
import type { StackClient, StackFitView } from "./StackClient";

afterEach(cleanup);
const screen = within(document.body);
const click = (element: HTMLElement) => act(async () => { fireEvent.mouseDown(element); fireEvent.click(element); });

async function openLocation(client: StackClient, feature = "chat", name = /Chat/) {
  render(<StackModelsPage client={client} pollMs={0} />);
  await screen.findByText("Qwen3 8B");
  await click(within(screen.getByTestId(`feature-${feature}`)).getByRole("button", { name }));
  const sheet = await screen.findByRole("dialog");
  await click(within(sheet).getByRole("tab", { name: "Location" }));
  return sheet;
}
const withPreview = (client: StackClient, make: (body?: { features?: string[] }) => StackFitView): StackClient => ({ ...client, fitSolverPreview: async (body) => make(body) });

describe("Run on", () => {
  test("the Location tab offers only what a one-card machine has", async () => {
    const client = withPreview(createFakeStackClient(), (body) => fakeFit(body?.features, {}, true));
    const sheet = await openLocation(client, "stt", /Listening|Speech|Hearing/);
    await click(await within(sheet).findByRole("combobox", { name: "Run on" }));
    const options = screen.getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["Automatic", "Internal GPU (RTX 2070 Super)", "Processor"]);
  });

  test("a critical feature asks before it goes on the external card, and Keep Automatic stores nothing", async () => {
    const client = createFakeStackClient();
    const calls: unknown[] = [];
    const spy: StackClient = { ...client, setRunOn: async (role, body) => { calls.push([role, body]); return client.setRunOn!(role, body); } };
    const sheet = await openLocation(spy);
    await click(await within(sheet).findByRole("combobox", { name: "Run on" }));
    await click(screen.getByRole("option", { name: "External GPU (RTX 3070)" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Chat will run on the external GPU. If it is unplugged, Chat stops until it is plugged back in. Keep Chat running anyway?")).toBeTruthy();
    await click(within(dialog).getByRole("button", { name: "Keep Automatic" }));
    expect(calls).toEqual([]);
    await click(await within(sheet).findByRole("combobox", { name: "Run on" }));
    await click(screen.getByRole("option", { name: "External GPU (RTX 3070)" }));
    await click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Run on external GPU" }));
    await waitFor(() => expect(calls).toEqual([["chat", { run_on: "external", acknowledge_unplug_risk: true }]]));
  });

  test("an optional feature goes to the external card with no question", async () => {
    const client = createFakeStackClient();
    const calls: unknown[] = [];
    const spy: StackClient = { ...client, setRunOn: async (role, body) => { calls.push([role, body]); return client.setRunOn!(role, body); } };
    const sheet = await openLocation(spy, "pictures", /Pictures/);
    await click(await within(sheet).findByRole("combobox", { name: "Run on" }));
    await click(screen.getByRole("option", { name: "Internal GPU (RTX 2070 Super)" }));
    await waitFor(() => expect(calls).toEqual([["image", { run_on: "internal" }]]));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  test("a choice that could not be kept shows the Stack's reason", async () => {
    const client = withPreview(createFakeStackClient(), (body) => {
      const fit = fakeFit(body?.features, { pictures: "external" });
      fit.run_on = fit.run_on!.map((row) => row.feature === "pictures" ? { ...row, unmet: { got_device_id: null, reason: "Pictures is set to run on the external GPU, which is not available. Pictures is unavailable until it is." } } : row);
      return fit;
    });
    const sheet = await openLocation(client, "pictures", /Pictures/);
    expect((await within(sheet).findByTestId("run-on-unmet-pictures")).textContent).toContain("unavailable until it is");
  });

  test("the Memory for AI card shows where each feature runs, read-only, with Set by you and a Change link to the Location tab", async () => {
    const client = createFakeStackClient();
    await client.setRunOn!("image", { run_on: "internal" });
    render(<StackModelsPage client={client} pollMs={0} />);
    const where = await screen.findByTestId("fit-where-pictures");
    expect(where.textContent).toContain("Set by you");
    expect(within(screen.getByTestId("fit-where-chat")).queryByText("Set by you")).toBeNull();
    expect(within(screen.getByTestId("fit-memory")).queryByRole("combobox")).toBeNull();
    await click(within(where).getByRole("button", { name: "Change where Pictures runs" }));
    const sheet = await screen.findByRole("dialog");
    expect(within(sheet).getByRole("tab", { name: "Location" }).getAttribute("aria-selected")).toBe("true");
    expect(await within(sheet).findByRole("combobox", { name: "Run on" })).toBeTruthy();
  });

  test("a host without setRunOn shows no Run on anywhere", async () => {
    const client = { ...createFakeStackClient(), setRunOn: undefined };
    const sheet = await openLocation(client);
    expect(within(sheet).queryByRole("combobox", { name: "Run on" })).toBeNull();
    expect(screen.queryByRole("button", { name: /Change where/ })).toBeNull();
  });
});
