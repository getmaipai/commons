// HW-CARE-01. The hardware page over the fake client: what it says the machine is, that readings and alerts show, that a change is refused in the
// page when the Stack says no, and that a held control can be given back.
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { StackHardwarePage } from "./StackHardwarePage";
import { createFakeStackClient } from "./fakeStackClient";

afterEach(cleanup);
const screen = within(document.body);
const click = (element: HTMLElement) => act(async () => { fireEvent.click(element); });
const calls = (client: ReturnType<typeof createFakeStackClient>, method: string) => client.calls.filter((c) => c.method === method);
const mount = async (client = createFakeStackClient()) => { render(<StackHardwarePage client={client} pollMs={0} />); await screen.findByTestId("care-page"); return client; };

describe("Hardware page", () => {
  test("says it is a laptop with an eGPU and shows each card's temperature and fan", async () => {
    await mount();
    expect(screen.getByTestId("care-summary").textContent).toBe("Laptop with an eGPU: 1 built-in graphics card, 1 external");
    expect(within(screen.getByTestId("care-sensor-nvidia.gpu1.temp")).getByText("25°C")).toBeTruthy();
    expect(within(screen.getByTestId("care-sensor-nvidia.gpu1.fan")).getByText("35%")).toBeTruthy();
    expect(within(screen.getByTestId("care-device-gpu1")).getByText("External")).toBeTruthy();
  });

  test("what this computer cannot read or change is listed with the reason", async () => {
    await mount();
    expect(screen.getByTestId("care-unavailable").textContent).toContain("without administrator rights");
  });

  test("a critical reading shows an alert sentence", async () => {
    const client = createFakeStackClient();
    client.care.setSensor("msi-ec.cpu.temp", 96);
    await mount(client);
    expect(screen.getByTestId("care-alerts").textContent).toContain("CPU temperature is 96 C");
  });

  test("a choice control sends the option and then offers to give it back", async () => {
    const client = await mount();
    await click(screen.getByRole("button", { name: "Basic curve" }));
    await waitFor(() => expect(calls(client, "care.set")).toEqual([{ method: "care.set", args: ["msi-ec.fan_mode", "basic"] }]));
    await click(await screen.findByRole("button", { name: "Give back to automatic" }));
    await waitFor(() => expect(calls(client, "care.revert")).toHaveLength(1));
  });

  test("a number control holds the typed value", async () => {
    const client = await mount();
    const input = screen.getByLabelText("Power limit") as HTMLInputElement;
    await act(async () => { fireEvent.change(input, { target: { value: "150" } }); });
    await click(screen.getByRole("button", { name: "Hold this" }));
    await waitFor(() => expect(calls(client, "care.set")).toEqual([{ method: "care.set", args: ["nvidia.gpu1.power_limit", 150] }]));
  });

  test("a control the helper cannot change is disabled and says why", async () => {
    await mount();
    const row = screen.getByTestId("care-control-razer-pad.fan");
    expect((within(row).getByRole("button", { name: "50%" }) as HTMLButtonElement).disabled).toBe(true);
    expect(row.textContent).toContain("The root helper is not installed");
  });

  test("the Stack's refusal is shown in the page's own words", async () => {
    const client = createFakeStackClient();
    client.failNext("care.set", "Hardware changes are off. Turn on the setting first.", "not_allowed");
    await mount(client);
    await click(screen.getByRole("button", { name: "Basic curve" }));
    expect((await screen.findByRole("alert")).textContent).toContain("Hardware changes are off");
  });
});
