// NOTIFY-01. The Notifications page over the fake client: lists, adds, tests, pauses, removes, event switches, the sent log, Home mode, and that a secret is never shown.
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { StackNotificationsPage } from "./StackNotificationsPage";
import { createFakeStackClient } from "./fakeStackClient";

afterEach(cleanup);
const screen = within(document.body);
const click = (element: HTMLElement) => act(async () => { fireEvent.click(element); });
const type = (element: HTMLElement, value: string) => act(async () => { fireEvent.change(element, { target: { value } }); });
const calls = (client: ReturnType<typeof createFakeStackClient>, method: string) => client.calls.filter((c) => c.method === method);

async function page(client = createFakeStackClient(), mode: "stack" | "home" = "stack") {
  render(<StackNotificationsPage client={client} mode={mode} />);
  await screen.findByRole("list", { name: "Channels" });
  return client;
}
async function addTelegram(client: ReturnType<typeof createFakeStackClient>, name: string, secret = "123:abc") {
  await click(screen.getByRole("button", { name: "Add a channel" }));
  await type(screen.getByLabelText("Name"), name);
  await type(screen.getByLabelText("Chat id"), "42");
  if (secret) await type(screen.getByLabelText("Bot token"), secret);
  await click(screen.getByRole("button", { name: "Add channel" }));
  return client;
}

describe("Notifications page", () => {
  test("lists the always-on bell with no way to pause or remove it", async () => {
    await page();
    const list = screen.getByRole("list", { name: "Channels" });
    expect(list.textContent).toContain("Admin bell");
    expect(within(list).queryByRole("button", { name: "Remove" })).toBeNull();
  });

  test("adding Telegram sends the token once and never shows it", async () => {
    const client = await page();
    await addTelegram(client, "Phone");
    await screen.findByText("Channel added. Press Test to check it.");
    const row = screen.getByRole("list", { name: "Channels" });
    expect(row.textContent).toContain("Phone");
    expect(row.textContent).toContain("Secret set");
    expect(document.body.textContent).not.toContain("123:abc");
    expect(client.notifications.snapshot().notifiers.find((n) => n.name === "Phone")?.secret_set).toBe(true);
  });

  test("a refused add shows the Stack's own sentence in the dialog", async () => {
    const client = await page();
    await addTelegram(client, "Phone", "");
    await screen.findByText("Telegram needs the bot token from BotFather. Paste it and try again.");
  });

  test("testing says what happened, pausing and removing work", async () => {
    const client = await page();
    await addTelegram(client, "Phone"); await screen.findByText("Channel added. Press Test to check it.");
    const list = () => screen.getByRole("list", { name: "Channels" });
    await click(within(list()).getByRole("button", { name: "Test" }));
    await screen.findByText("The test message was sent.");
    await click(within(list()).getByRole("button", { name: "Pause" }));
    await waitFor(() => expect(calls(client, "notifications.pause")).toHaveLength(1));
    await screen.findByText("Paused Phone.");
    await click(within(list()).getByRole("button", { name: "Remove" }));
    expect(client.notifications.snapshot().notifiers.some((n) => n.name === "Phone")).toBe(true);
    await click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(client.notifications.snapshot().notifiers.some((n) => n.name === "Phone")).toBe(false));
  });

  test("a failing test shows the fix", async () => {
    const client = await page();
    await addTelegram(client, "broken bot"); await screen.findByText("Channel added. Press Test to check it.");
    await click(within(screen.getByRole("list", { name: "Channels" })).getByRole("button", { name: "Test" }));
    await screen.findByText("Telegram refused the bot token. Paste a new one from BotFather.");
  });

  test("an event switch saves the choice", async () => {
    const client = await page();
    await click(screen.getByRole("button", { name: "Events" }));
    const sw = await screen.findByRole("switch", { name: "An update is available for {name}." });
    await click(sw);
    await waitFor(() => expect(calls(client, "notifications.setEvent")[0]?.args).toEqual(["update.available", true]));
  });

  test("the Sent tab lists the log, and the bell inbox can be marked read", async () => {
    const client = await page();
    await screen.findByText("Chat engine down");
    await click(screen.getByRole("button", { name: "Mark as read" }));
    await waitFor(() => expect(calls(client, "notifications.markRead")).toHaveLength(1));
    await click(screen.getByRole("button", { name: "Sent" }));
    const sent = await screen.findByRole("list", { name: "Sent messages" });
    expect(sent.textContent).toContain("engine.down");
  });

  test("Home mode hides the Sent tab and the bell inbox", async () => {
    await page(createFakeStackClient(), "home");
    expect(screen.queryByRole("button", { name: "Sent" })).toBeNull();
    expect(screen.queryByText("Chat engine down")).toBeNull();
  });

  test("a host without notifications sees a plain line", async () => {
    const client = createFakeStackClient(); delete (client as { notifications?: unknown }).notifications;
    render(<StackNotificationsPage client={client} />);
    await screen.findByText("This Stack does not offer notifications yet.");
  });
});
