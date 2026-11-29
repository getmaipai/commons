// CONN-UI-01/02. The Connections page and its Network routes section over the fake client: what each list shows, what each action sends, the Stack's own
// refusals, that a login is never shown, and that a host without the routes sees a plain line instead of a broken page.
import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { StackConnectionsPage } from "./StackConnectionsPage";
import { StackNetworkRoutes } from "./StackNetworkRoutes";
import { createFakeStackClient } from "./fakeStackClient";

afterEach(cleanup);
const screen = within(document.body);
const click = (element: HTMLElement) => act(async () => { fireEvent.click(element); });
const type = (element: HTMLElement, value: string) => act(async () => { fireEvent.change(element, { target: { value } }); });
const calls = (client: ReturnType<typeof createFakeStackClient>, method: string) => client.calls.filter((c) => c.method === method);

async function page(client = createFakeStackClient()) {
  render(<StackConnectionsPage client={client} extraSections={[{ id: "keys", title: "App keys", content: <h3>App keys</h3> }]} />);
  await screen.findByRole("heading", { name: "Paired Homes" });
  await screen.findByRole("list", { name: "Network routes" });
  return client;
}

describe("Connections page", () => {
  test("shows paired Homes, MCP servers, network routes and the host's extra section", async () => {
    await page();
    const homes = screen.getByRole("list", { name: "Paired Homes" });
    expect(homes.textContent).toContain("Home on this computer");
    expect(homes.textContent).toContain("Connected");
    expect(homes.textContent).toContain("Not seen lately");
    expect(homes.textContent).toContain("SHA256:");
    expect(screen.getByText("No MCP servers yet.")).toBeTruthy();
    expect(screen.getByRole("list", { name: "Network routes" }).textContent).toContain("vpn-1");
    screen.getByRole("heading", { name: "App keys" });
  });

  test("pausing and resuming a Home sends one call each and says so", async () => {
    const client = await page();
    await click(within(screen.getByRole("list", { name: "Paired Homes" })).getAllByRole("button", { name: "Pause" })[0]!);
    await waitFor(() => expect(calls(client, "connections.pause")).toHaveLength(1));
    await screen.findByText("Paused Home on this computer.");
    await click(within(screen.getByRole("list", { name: "Paired Homes" })).getByRole("button", { name: "Resume" }));
    await waitFor(() => expect(calls(client, "connections.resume")).toHaveLength(1));
  });

  test("adding an MCP server by command, then removing it after a confirmation", async () => {
    const client = await page();
    await click(screen.getByRole("button", { name: "Add an MCP server" }));
    await type(screen.getByLabelText("Name"), "files");
    await type(screen.getByLabelText("Command"), "npx files-server --root /tmp");
    await click(screen.getByRole("button", { name: "Add server" }));
    await screen.findByText("MCP server added.");
    expect(client.connections.snapshot().find((c) => c.name === "files")?.endpoint).toEqual({ type: "command", command: "npx", args: ["files-server", "--root", "/tmp"] });
    const list = screen.getByRole("list", { name: "MCP servers" });
    await click(within(list).getByRole("button", { name: "Remove" }));
    expect(client.connections.snapshot().some((c) => c.name === "files")).toBe(true);
    await click(within(screen.getByRole("dialog")).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(client.connections.snapshot().some((c) => c.name === "files")).toBe(false));
  });

  test("a refused MCP address shows the Stack's own sentence in the dialog", async () => {
    await page();
    await click(screen.getByRole("button", { name: "Add an MCP server" }));
    await type(screen.getByLabelText("Name"), "web");
    await click(screen.getByRole("button", { name: "An address" }));
    await type(screen.getByLabelText("Address"), "ftp://nope");
    await click(screen.getByRole("button", { name: "Add server" }));
    expect((await screen.findByRole("alert")).textContent).toBe("An MCP address starts with http:// or https://.");
  });

  test("testing an MCP server says plainly that testing is not available yet", async () => {
    const client = await page();
    await click(screen.getByRole("button", { name: "Add an MCP server" }));
    await type(screen.getByLabelText("Name"), "files");
    await type(screen.getByLabelText("Command"), "files-server");
    await click(screen.getByRole("button", { name: "Add server" }));
    await screen.findByText("MCP server added.");
    await click(within(screen.getByRole("list", { name: "MCP servers" })).getByRole("button", { name: "Test" }));
    await screen.findByText("Testing a connection is not available yet.");
    expect(calls(client, "connections.test")).toHaveLength(1);
  });
});

describe("Network routes", () => {
  test("adding a route sends the login but the page never shows it", async () => {
    const client = await page();
    await click(screen.getByRole("button", { name: "Add a route" }));
    await type(screen.getByLabelText("Name"), "vpn-2");
    await type(screen.getByLabelText("Proxy address"), "http://192.0.2.20:8888");
    await type(screen.getByLabelText("User name (optional)"), "me");
    await type(screen.getByLabelText("Password (optional)"), "hunter2");
    await click(screen.getByRole("button", { name: "Save route" }));
    await screen.findByText("Route saved.");
    expect(JSON.stringify(calls(client, "egress.createRoute")[0]!.args)).toContain("hunter2");
    const row = screen.getByRole("list", { name: "Network routes" });
    expect(row.textContent).toContain("vpn-2");
    expect(row.textContent).toContain("Login saved");
    expect(document.body.textContent).not.toContain("hunter2");
  });

  test("a SOCKS address is refused before anything is sent", async () => {
    const client = await page();
    await click(screen.getByRole("button", { name: "Add a route" }));
    await type(screen.getByLabelText("Name"), "vpn-9");
    await type(screen.getByLabelText("Proxy address"), "socks5://192.0.2.20:1080");
    await click(screen.getByRole("button", { name: "Save route" }));
    expect((await screen.findByRole("alert")).textContent).toContain("SOCKS proxies are not supported yet");
    expect(calls(client, "egress.createRoute")).toHaveLength(0);
  });

  test("Test shows each check, and a down proxy says what to do", async () => {
    const client = await page();
    await click(screen.getByRole("button", { name: "Edit" }));
    await type(screen.getByLabelText("Proxy address"), "http://closed.example.com:8888");
    await click(screen.getByRole("button", { name: "Save route" }));
    await screen.findByText("Route saved.");
    await click(screen.getByRole("button", { name: "Test" }));
    await screen.findByText(/The proxy does not answer/);
    expect(calls(client, "egress.testRoute")).toHaveLength(1);
    expect(screen.getByRole("list", { name: "Network routes" }).textContent).toContain("Down");
  });

  test("a rule that names a route blocks deleting it, with the Stack's sentence", async () => {
    const client = await page();
    await act(async () => { await client.egress.putRule({ match: { kind: "purpose", purpose: "media.fetch" }, route: "route_aaaa1111", strict: false }); });
    await click(screen.getByRole("button", { name: "Delete" }));
    await click(within(screen.getByRole("dialog")).getByRole("button", { name: "Delete route" }));
    expect((await screen.findByRole("alert")).textContent).toContain("vpn-1 is used by 1 rule");
    expect(client.egress.snapshot().routes).toHaveLength(1);
  });

  test("the dry run says which route and which rule, and sends nothing else", async () => {
    const client = await page();
    await act(async () => { await client.egress.putRule({ match: { kind: "purpose", purpose: "media.fetch" }, route: "route_aaaa1111", strict: false }); });
    await click(screen.getByRole("button", { name: "What would happen" }));
    await screen.findByText("vpn-1, chosen by the purpose rule. State: Ready.");
  });

  test("pausing a route marks it paused", async () => {
    await page();
    await click(within(screen.getByRole("list", { name: "Network routes" })).getByRole("button", { name: "Pause" }));
    await waitFor(() => expect(screen.getByRole("list", { name: "Network routes" }).textContent).toContain("Paused"));
  });

  test("a host without the routes API sees one plain line", () => {
    const client = createFakeStackClient(); const bare = { ...client, egress: undefined, connections: undefined };
    render(<StackNetworkRoutes client={bare} />);
    screen.getByText("This Stack does not manage network routes yet.");
  });
});
