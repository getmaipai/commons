// SELF-UPDATE-01. The Stack's own update card over the fake client: what it shows, that Update asks first, that a running update is
// waited for through a restart, that a rolled-back or failed run says so, and that an unmanaged Stack offers nothing.
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { StackSelfUpdate } from "./StackSelfUpdate";
import { createFakeStackClient } from "./fakeStackClient";
import type { FakeStackClient } from "./fakeStackClient";

afterEach(cleanup);
const screen = within(document.body);
const click = (element: HTMLElement) => act(async () => { fireEvent.click(element); });
const calls = (client: FakeStackClient, method: string) => client.calls.filter((call) => call.method === method);
const mount = async (client = createFakeStackClient(), pollMs = 0) => { render(<StackSelfUpdate client={client.selfUpdate} pollMs={pollMs} />); await screen.findByTestId("self-update-card"); return client; };

describe("The Stack itself", () => {
  test("it reads, asks for one check, and says an update is available with its installed version and last-checked time", async () => {
    const client = await mount();
    await screen.findByTestId("self-update-available");
    expect(screen.getByTestId("self-update-installed").textContent).toBe("Installed: v0.1.0");
    expect(screen.getByTestId("self-update-available").textContent).toBe("Update available: v0.2.0");
    expect(screen.getByTestId("self-update-checked").textContent).toMatch(/^Last checked .+\.$/);
    expect(calls(client, "selfUpdate.check")).toHaveLength(1);
  });

  test("with update checks off it makes no check and says where to turn them on", async () => {
    const client = createFakeStackClient();
    client.selfUpdate.setChecksEnabled(false);
    await mount(client);
    expect(screen.getByTestId("self-update-current").textContent).toContain("Checking for updates is off");
    expect(calls(client, "selfUpdate.check")).toHaveLength(0);
    expect((screen.getByRole("button", { name: "Check now" }) as HTMLButtonElement).disabled).toBe(true);
  });

  test("Update asks first, and only Update now sends the apply call with the found tag", async () => {
    const client = await mount();
    await click(await screen.findByRole("button", { name: "Update to v0.2.0" }));
    expect(screen.getByTestId("self-update-confirm").textContent).toContain("If the new version does not start, the old one comes back by itself.");
    expect(calls(client, "selfUpdate.apply")).toHaveLength(0);
    await click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByTestId("self-update-confirm")).toBeNull();
    await click(screen.getByRole("button", { name: "Update to v0.2.0" }));
    await click(screen.getByRole("button", { name: "Update now" }));
    await waitFor(() => expect(calls(client, "selfUpdate.apply")).toEqual([{ method: "selfUpdate.apply", args: ["v0.2.0"] }]));
    expect((await screen.findByTestId("self-update-running")).textContent).toContain("Updating to v0.2.0");
    expect(screen.queryByRole("button", { name: "Check now" })).toBeNull();
  });

  test("while it runs the card keeps reading, rides through a read that fails during the restart, and ends on the new version", async () => {
    const client = await mount(createFakeStackClient(), 20);
    await click(await screen.findByRole("button", { name: "Update to v0.2.0" }));
    await click(screen.getByRole("button", { name: "Update now" }));
    await screen.findByTestId("self-update-running");
    client.failNext("selfUpdate.read", "The Stack is restarting.");
    client.selfUpdate.finish("updated");
    await screen.findByTestId("self-update-done");
    expect(screen.getByTestId("self-update-done").textContent).toBe("Updated to v0.2.0.");
    expect(screen.getByTestId("self-update-installed").textContent).toBe("Installed: v0.2.0");
    expect(screen.getByRole("button", { name: "Go back to v0.1.0" })).toBeTruthy();
  });

  test("a build that did not start says the old one is running again, with the installer's reason", async () => {
    const client = await mount(createFakeStackClient(), 20);
    await click(await screen.findByRole("button", { name: "Update to v0.2.0" }));
    await click(screen.getByRole("button", { name: "Update now" }));
    await screen.findByTestId("self-update-running");
    client.selfUpdate.finish("rolled_back", "The new build did not answer on port 8770.");
    const alert = await screen.findByTestId("self-update-rolled-back");
    expect(alert.textContent).toContain("did not start, so v0.1.0 is running again");
    expect(alert.textContent).toContain("did not answer on port 8770");
  });

  test("a failed run shows the reason, and a refused call shows the Stack's sentence", async () => {
    const client = await mount();
    client.failNext("selfUpdate.apply", "An update is already running. Wait for it to finish.", "already_running");
    await click(await screen.findByRole("button", { name: "Update to v0.2.0" }));
    await click(screen.getByRole("button", { name: "Update now" }));
    expect((await screen.findByRole("alert")).textContent).toBe("An update is already running. Wait for it to finish.");
  });

  test("Go back asks first and sends one rollback", async () => {
    const client = await mount(createFakeStackClient(), 20);
    await click(await screen.findByRole("button", { name: "Update to v0.2.0" }));
    await click(screen.getByRole("button", { name: "Update now" }));
    client.selfUpdate.finish("updated");
    await click(await screen.findByRole("button", { name: "Go back to v0.1.0" }));
    expect(screen.getByTestId("self-update-confirm").textContent).toContain("runs the version it had before");
    expect(calls(client, "selfUpdate.rollback")).toHaveLength(0);
    await click(screen.getByRole("button", { name: "Go back now" }));
    await waitFor(() => expect(calls(client, "selfUpdate.rollback")).toHaveLength(1));
    expect((await screen.findByTestId("self-update-running")).textContent).toContain("Going back to v0.1.0");
  });

  test("a Stack that did not come from its own installer shows why and offers no button", async () => {
    const client = createFakeStackClient();
    client.selfUpdate.setManaged(false);
    await mount(client);
    expect(screen.getByTestId("self-update-unmanaged").textContent).toContain("cannot update itself");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
