// NEEDS-ATTENTION-01. The needs-attention page over the fake client: worst first with a severity word each, the one fix (a Stack action or an
// `open_screen` the host handles), snooze only where the Stack allows it, good-to-know kept quiet, and the one status line every host shares.
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, within } from "@testing-library/react";
import { StackHealthPage, healthCounts, healthLine } from "./StackHealthPage";
import { createFakeStackClient } from "./fakeStackClient";

afterEach(cleanup);
const screen = within(document.body);
const click = (element: HTMLElement) => act(async () => { fireEvent.click(element); });
const mount = async (client = createFakeStackClient(), onOpenScreen?: (screen: string) => void) => { render(<StackHealthPage client={client} pollMs={0} onOpenScreen={onOpenScreen} />); await screen.findByTestId("health-page"); return client; };

describe("Needs attention", () => {
  test("lists the critical item first, then the warning, and keeps good-to-know in its own quiet list", async () => {
    await mount();
    const needs = await screen.findByTestId("health-needs");
    const codes = within(needs).getAllByRole("listitem").map((li) => li.getAttribute("data-testid"));
    expect(codes).toEqual(["health-item-care.alert.gpu-temp", "health-item-settings-restart.needed"]);
    expect(within(screen.getByTestId("health-item-care.alert.gpu-temp")).getByText("Critical")).toBeTruthy();
    expect(within(screen.getByTestId("health-item-settings-restart.needed")).getByText("Needs attention")).toBeTruthy();
    expect(within(screen.getByTestId("health-info")).getByTestId("health-item-os-updates.available").getAttribute("data-severity")).toBe("info");
  });

  test("an open_screen fix hands the screen id to the host and calls nothing on the Stack; a Stack action runs and the item goes", async () => {
    const opened: string[] = [];
    const client = await mount(createFakeStackClient(), (id) => opened.push(id));
    await click(await screen.findByRole("button", { name: "Open Hardware" }));
    expect(opened).toEqual(["hardware"]);
    expect(client.calls.filter((call) => call.method === "health.fix")).toHaveLength(0);
    await click(screen.getByRole("button", { name: "Restart the Stack" }));
    expect(client.calls.filter((call) => call.method === "health.fix")).toHaveLength(1);
    expect(screen.queryByTestId("health-item-settings-restart.needed")).toBeNull();
    expect((await screen.findByRole("status")).textContent).toContain("Done.");
  });

  test("a host that cannot open screens shows no button for an open_screen fix; Remind me tomorrow appears only for a snoozable item and hides it", async () => {
    const client = await mount();
    await screen.findByTestId("health-needs");
    expect(screen.queryByRole("button", { name: "Open Hardware" })).toBeNull();
    expect(screen.getAllByRole("button", { name: "Remind me tomorrow" })).toHaveLength(1);
    await click(screen.getByRole("button", { name: "Remind me tomorrow" }));
    expect(client.health.items.map((item) => item.code)).not.toContain("os-updates.available");
    expect(screen.queryByTestId("health-info")).toBeNull();
  });

  test("an empty list says all clear; a refused fix says the Stack's own sentence", async () => {
    const client = createFakeStackClient();
    client.health.items.splice(0, client.health.items.length);
    await mount(client);
    expect((await screen.findByTestId("health-clear")).textContent).toContain("All clear");
    cleanup();
    const second = createFakeStackClient();
    second.failNext("health.fix", "The Stack could not restart. Try again.");
    await mount(second);
    await click(await screen.findByRole("button", { name: "Restart the Stack" }));
    expect((await screen.findByRole("alert")).textContent).toContain("The Stack could not restart. Try again.");
  });
});

describe("Long and repeated text", () => {
  test("a cause that repeats the message is said once, and a long message is clamped", async () => {
    const client = createFakeStackClient();
    const long = "Engine exited before becoming healthy: ".concat("x".repeat(600));
    client.health.items.splice(0, client.health.items.length, { code: "engine.crashed.embed", severity: "error", title: "Embeddings engine failed to start", text: long, cause: long, since: "2026-11-30T09:00:00.000Z" });
    await mount(client);
    const row = await screen.findByTestId("health-item-engine.crashed.embed");
    expect(row.textContent!.split("Engine exited before becoming healthy").length).toBe(2);
    expect(row.querySelector("p")!.className).toContain("line-clamp");
  });
});

describe("The status line", () => {
  test("says the worst first and leaves good-to-know out", () => {
    expect(healthLine(healthCounts([{ severity: "critical" }, { severity: "warning" }, { severity: "info" }]))).toBe("1 critical, 1 to look at");
    expect(healthLine(healthCounts([{ severity: "error" }, { severity: "warning" }]))).toBe("2 to look at");
    expect(healthLine(healthCounts([{ severity: "critical" }]))).toBe("1 critical");
    expect(healthLine(healthCounts([{ severity: "info" }]))).toBe("Nothing needs you");
  });
});
