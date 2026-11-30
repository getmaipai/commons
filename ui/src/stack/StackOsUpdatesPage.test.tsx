// OS-UPDATES-01. The updates page over the fake client: the summary, that Install asks first, that a restart is only offered when allowed and asks
// first, a failed run, a blocked apply, and a computer with nothing to report.
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { StackOsUpdatesPage, osUpdatesLine } from "./StackOsUpdatesPage";
import { createFakeStackClient } from "./fakeStackClient";

afterEach(cleanup);
const screen = within(document.body);
const click = (element: HTMLElement) => act(async () => { fireEvent.click(element); });
const calls = (client: ReturnType<typeof createFakeStackClient>, method: string) => client.calls.filter((c) => c.method === method);
const mount = async (client = createFakeStackClient()) => { render(<StackOsUpdatesPage client={client} pollMs={0} />); await screen.findByTestId("os-updates-card"); return client; };

describe("Computer updates", () => {
  test("says how many are waiting, how many are security, and that a restart is needed", async () => {
    await mount();
    expect(screen.getByTestId("os-summary").textContent).toBe("2 updates waiting (1 security), restart needed");
    expect(screen.getByTestId("os-pending").textContent).toContain("openssl");
    expect(screen.getByTestId("os-reboot").textContent).toContain("never restarts it by itself");
  });

  test("Install asks first and only Install now sends the call", async () => {
    const client = await mount();
    await click(screen.getByRole("button", { name: "Install 2 updates" }));
    expect(screen.getByTestId("os-confirm").textContent).toContain("does not restart the computer");
    expect(calls(client, "osUpdates.apply")).toHaveLength(0);
    await click(screen.getByRole("button", { name: "Install now" }));
    await waitFor(() => expect(calls(client, "osUpdates.apply")).toHaveLength(1));
    expect((await screen.findByTestId("os-running")).textContent).toContain("Installing updates");
  });

  test("restart is a separate, confirmed click and only when the Stack allows it", async () => {
    const client = await mount();
    await click(screen.getByRole("button", { name: "Restart the computer" }));
    expect(calls(client, "osUpdates.reboot")).toHaveLength(0);
    await click(screen.getByRole("button", { name: "Restart now" }));
    await waitFor(() => expect(calls(client, "osUpdates.reboot")).toHaveLength(1));
    cleanup();
    const off = createFakeStackClient(); off.osUpdates.set({ reboot_allowed: false });
    await mount(off);
    expect(screen.queryByRole("button", { name: "Restart the computer" })).toBeNull();
  });

  test("a blocked apply shows no Install button and says why", async () => {
    const client = createFakeStackClient(); client.osUpdates.set({ can_apply: false, apply_blocked: "Applying updates is off." });
    await mount(client);
    expect(screen.queryByRole("button", { name: /^Install/ })).toBeNull();
    expect(screen.getByTestId("os-blocked").textContent).toContain("Applying updates is off.");
  });

  test("a failed run shows the helper's words", async () => {
    const client = createFakeStackClient(); client.osUpdates.finish("failed", "Another update is already running.");
    await mount(client);
    expect(screen.getByTestId("os-failed").textContent).toContain("Another update is already running.");
  });

  test("a computer without a package manager says so", async () => {
    const client = createFakeStackClient(); client.osUpdates.set({ supported: false, reason: "Operating system updates are not available on this computer." });
    render(<StackOsUpdatesPage client={client} pollMs={0} />);
    expect((await screen.findByTestId("os-unsupported")).textContent).toContain("not available on this computer");
  });

  test("the Overview line", () => {
    const client = createFakeStackClient();
    expect(osUpdatesLine(client.osUpdates.snapshot())).toBe("2 updates waiting (1 security), restart needed");
    expect(osUpdatesLine({ ...client.osUpdates.snapshot(), pending: [], security_count: 0, reboot_required: false })).toBe("Up to date");
  });
});
