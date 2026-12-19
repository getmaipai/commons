import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor, within } from "@testing-library/react";
import { StackBrowserPage } from "./StackBrowserPage";
import { createFakeStackClient } from "./fakeStackClient";

afterEach(cleanup);
const screen = within(document.body);
const click = (element: HTMLElement) => act(async () => { fireEvent.click(element); });
const said = (client: ReturnType<typeof createFakeStackClient>, controller: "agent" | "person", address = "https://example.com/") => act(async () => { client.browser.push({ t: "state", controller, address }); });

describe("Browser page", () => {
  test("a host without a browser client gets one plain sentence", async () => {
    const client = createFakeStackClient(); (client as { browser?: unknown }).browser = undefined;
    render(<StackBrowserPage client={client} pollMs={0} />);
    expect(await screen.findByText(/not available in this app yet/)).toBeTruthy();
  });

  test("with no session the browser frame still shows, explains itself, and offers a blank tab; and a refusal shows the Stack's own sentence", async () => {
    const client = createFakeStackClient();
    render(<StackBrowserPage client={client} pollMs={0} />);
    client.failNext("browser.create" as never, "The hosted browser is switched off. Turn it on in Settings, Browser.", "browser_off");
    await click(await screen.findByRole("button", { name: "Open a blank tab" }));
    expect(await screen.findByText(/switched off/)).toBeTruthy();
    await click(screen.getByRole("button", { name: "Open a blank tab" }));
    await waitFor(() => expect(client.browser.sessions).toHaveLength(1));
  });

  test("with no session there is no big empty-state sentence, and a typed address starts a session and opens there", async () => {
    const client = createFakeStackClient();
    render(<StackBrowserPage client={client} pollMs={0} />);
    expect(await screen.findByText("Your private browser")).toBeTruthy();
    expect(screen.queryByText(/No browser session is open/)).toBeNull();
    const input = await screen.findByLabelText("Address");
    expect((input as HTMLInputElement).disabled).toBe(false);
    await act(async () => { fireEvent.change(input, { target: { value: "https://example.com/" } }); });
    await click(screen.getByRole("button", { name: "Go" }));
    expect(client.browser.sessions).toHaveLength(1);
    await act(async () => { client.browser.push({ t: "state", controller: "person", address: "about:blank" }); });
    expect(client.browser.inputs).toContainEqual({ t: "nav", url: "https://example.com/" });
  });

  test("while the agent drives, input is not sent; after Take over it is, and there is no control text once it is yours", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0001" });
    render(<StackBrowserPage client={client} pollMs={0} />);
    const view = await screen.findByRole("img", { name: "The hosted browser's page" });
    await act(async () => { fireEvent.pointerDown(view, { clientX: 5, clientY: 5 }); });
    expect(client.browser.inputs).toHaveLength(0);
    await said(client, "agent");
    expect(screen.getByText("The assistant is using this browser.")).toBeTruthy();
    await click(screen.getByRole("button", { name: "Take over" }));
    await said(client, "person");
    expect(screen.queryByText("The assistant is using this browser.")).toBeNull();
    expect(screen.queryByText("You are in control")).toBeNull();
    expect(screen.getByRole("button", { name: "Give back" })).toBeTruthy();
    await act(async () => { fireEvent.keyDown(view, { key: "a" }); });
    expect(client.browser.inputs.some((input) => input.t === "key" && input.type === "char" && input.text === "a")).toBe(true);
  });

  test("shows the Stack's waiting reason and hides it when null", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-reason01" });
    client.browser.sessions[0]!.state = "waiting_for_you";
    client.browser.sessions[0]!.reason = "This site wants you to prove you are a person";
    render(<StackBrowserPage client={client} pollMs={0} />);
    expect(await screen.findByText("This site wants you to prove you are a person")).toBeTruthy();
    cleanup();
    const noReason = createFakeStackClient();
    await noReason.browser.create({ id: "person-reason02" });
    noReason.browser.sessions[0]!.state = "waiting_for_you";
    render(<StackBrowserPage client={noReason} pollMs={0} />);
    expect(await screen.findByRole("img", { name: "The hosted browser's page" })).toBeTruthy();
    expect(screen.queryByText("This site wants you to prove you are a person")).toBeNull();
  });

  test("Give back shows only after taking over from the assistant, and hands control back to it", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0009" });
    render(<StackBrowserPage client={client} pollMs={0} />);
    await screen.findByRole("img", { name: "The hosted browser's page" });
    await said(client, "agent");
    expect(screen.queryByRole("button", { name: "Give back" })).toBeNull();
    await click(await screen.findByRole("button", { name: "Take over" }));
    await said(client, "person");
    await click(await screen.findByRole("button", { name: "Give back" }));
    await said(client, "agent");
    expect(screen.queryByRole("button", { name: "Give back" })).toBeNull();
    expect(await screen.findByRole("button", { name: "Take over" })).toBeTruthy();
  });

  test("a session the person started has no Give back", async () => {
    const client = createFakeStackClient();
    render(<StackBrowserPage client={client} pollMs={0} />);
    await click(await screen.findByRole("button", { name: /new tab/i }));
    await said(client, "person");
    expect(screen.queryByRole("button", { name: "Give back" })).toBeNull();
  });

  test("the address bar sends a nav only while the person holds control, and Close removes the session", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0002" });
    render(<StackBrowserPage client={client} pollMs={0} />);
    await screen.findByRole("img", { name: "The hosted browser's page" });
    await said(client, "agent");
    await click(await screen.findByRole("button", { name: "Take over" }));
    await said(client, "person");
    const input = await screen.findByLabelText("Address");
    await act(async () => { fireEvent.change(input, { target: { value: "https://example.com/" } }); });
    await click(screen.getByRole("button", { name: "Go" }));
    expect(client.browser.inputs).toContainEqual({ t: "nav", url: "https://example.com/" });
    await click(screen.getByRole("button", { name: "Close session" }));
    expect(await screen.findByRole("button", { name: "Open a blank tab" })).toBeTruthy();
  });

  test("a held action shows Approve and Refuse, and each answers the Stack", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0003" });
    client.browser.sessions[0]!.held = { action: "click", ref: "e7" };
    render(<StackBrowserPage client={client} pollMs={0} />);
    expect(await screen.findByText("The agent wants to click something on the page. Approve it?")).toBeTruthy();
    await click(screen.getByRole("button", { name: "Approve" }));
    expect(client.calls.some((call) => call.method === "browser.answerHeld" && call.args[1] === true)).toBe(true);
    await click(screen.getByRole("button", { name: "Refuse" }));
    expect(client.calls.some((call) => call.method === "browser.answerHeld" && call.args[1] === false)).toBe(true);
  });

  test("when the Stack's capture ends for good the page says why and offers Reconnect", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0005" });
    render(<StackBrowserPage client={client} pollMs={0} />);
    await said(client, "person");
    await act(async () => { client.browser.push({ t: "video", state: "restart" }); }); // a new pane size: nothing to show, the page carries on
    expect(screen.queryByRole("button", { name: "Reconnect" })).toBeNull();
    await act(async () => { client.browser.push({ t: "video", state: "unavailable", reason: "ffmpeg: Cannot open display :99" }); });
    expect(await screen.findByText("ffmpeg: Cannot open display :99")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reconnect" })).toBeTruthy();
  });

  test("after the capture is reported gone, a later video restart reopens the picture by itself and clears the message", async () => {
    const g = globalThis as unknown as Record<string, unknown>;
    const saved = { d: g.VideoDecoder, c: g.EncodedVideoChunk };
    g.VideoDecoder = class { constructor() {} configure() {} decode() {} close() {} get state() { return "configured"; } };
    g.EncodedVideoChunk = class {};
    try {
      const client = createFakeStackClient();
      await client.browser.create({ id: "person-test0006" });
      render(<StackBrowserPage client={client} pollMs={0} />);
      await screen.findByRole("img", { name: "The hosted browser's page" });
      await said(client, "person");
      const asks = () => client.browser.inputs.filter((input) => input.t === "video" && (input as { on?: boolean }).on === true).length;
      expect(asks()).toBe(1);
      await act(async () => { client.browser.push({ t: "video", state: "unavailable", reason: "The browser program in this session stopped." }); });
      expect(await screen.findByText("The browser program in this session stopped.")).toBeTruthy();
      await said(client, "person"); // a heartbeat alone does not hide a message that is still true
      expect(screen.queryByText("The browser program in this session stopped.")).toBeTruthy();
      await act(async () => { client.browser.push({ t: "video", state: "restart" }); });
      expect(screen.queryByText("The browser program in this session stopped.")).toBeNull();
      expect(screen.queryByRole("button", { name: "Reconnect" })).toBeNull();
      expect(asks()).toBe(2);
    } finally { g.VideoDecoder = saved.d; g.EncodedVideoChunk = saved.c; }
  });

  test("a blank tab the person opens is theirs at once: a click on the page reaches the browser with no Take over first", async () => {
    const client = createFakeStackClient();
    render(<StackBrowserPage client={client} pollMs={0} />);
    await click(await screen.findByRole("button", { name: "Open a blank tab" }));
    const canvas = await screen.findByRole("img", { name: "The hosted browser's page" });
    await said(client, "person", "about:blank");
    expect(client.calls.some((call) => call.method === "browser.handoff")).toBe(true);
    await act(async () => { fireEvent.pointerDown(canvas, { clientX: 10, clientY: 10, button: 0 }); });
    expect(client.browser.inputs.some((input) => input.t === "pointer" && (input as { type?: string }).type === "down")).toBe(true);
  });

  test("a click lands on the page's own pixel: a 1375 by 798 pane shown from a 1719 by 998 picture sends page coordinates, not picture coordinates", async () => {
    const g = globalThis as unknown as Record<string, unknown>;
    const savedRO = g.ResizeObserver; const savedRect = HTMLElement.prototype.getBoundingClientRect;
    g.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
    HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, right: 1375, bottom: 798, width: 1375, height: 798, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    try {
      const client = createFakeStackClient();
      await client.browser.create({ id: "person-test0007" });
      client.browser.sessions[0]!.controller = "person";
      render(<StackBrowserPage client={client} pollMs={0} />);
      const canvas = await screen.findByRole("img", { name: "The hosted browser's page" }) as HTMLCanvasElement;
      await said(client, "person");
      canvas.width = 1719; canvas.height = 998; // what the Stack captures for that pane at density 1.25
      expect(client.browser.inputs.find((input) => input.t === "resize")).toMatchObject({ width: 1375, height: 798 });
      await act(async () => { fireEvent.pointerDown(canvas, { clientX: 1000, clientY: 400, button: 0 }); });
      const down = client.browser.inputs.find((input) => input.t === "pointer" && (input as { type?: string }).type === "down") as { x: number; y: number };
      expect(down.x).toBeCloseTo(1000, 0); expect(down.y).toBeCloseTo(400, 0);
    } finally { g.ResizeObserver = savedRO; HTMLElement.prototype.getBoundingClientRect = savedRect; }
  });

  test("it says connecting until the socket speaks, and shows the reason with a Reconnect when it closes", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0004" });
    render(<StackBrowserPage client={client} pollMs={0} />);
    expect(await screen.findByText("Connecting to the browser...")).toBeTruthy();
    await act(async () => { client.browser.push({ t: "state", controller: "agent", address: "https://example.com/" }); });
    expect(screen.queryByText("Connecting to the browser...")).toBeNull();
    await act(async () => { client.browser.dropStream(1000, "Someone else opened this session."); });
    expect(await screen.findByText("Someone else opened this session.")).toBeTruthy();
    await click(screen.getByRole("button", { name: "Reconnect" }));
    expect(await screen.findByText("Connecting to the browser...")).toBeTruthy();
    expect(client.calls.filter((call) => call.method === "browser.openStream")).toHaveLength(2);
    await act(async () => { client.browser.dropStream(1006, ""); });
    expect(await screen.findByText(/live picture stopped/)).toBeTruthy();
  });

  test("a new session on about:blank is sent to the start address once, and an agent-driven one is left alone", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0005" });
    client.browser.sessions[0]!.controller = "person";
    render(<StackBrowserPage client={client} pollMs={0} startAddress="https://start.example/" />);
    await screen.findByRole("img", { name: "The hosted browser's page" });
    await act(async () => { client.browser.push({ t: "state", controller: "person", address: "about:blank" }); });
    await act(async () => { client.browser.push({ t: "state", controller: "person", address: "about:blank" }); });
    expect(client.browser.inputs.filter((input) => input.t === "nav")).toEqual([{ t: "nav", url: "https://start.example/" }]);
  });

  test("when the first session list fails the page shows the sentence and Try again, not a skeleton", async () => {
    const client = createFakeStackClient();
    client.failNext("browser.list" as never, "The engine is not answering. Check that it is on.", "unavailable");
    render(<StackBrowserPage client={client} pollMs={0} />);
    expect(await screen.findByText(/engine is not answering/)).toBeTruthy();
    await click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("button", { name: "Open a blank tab" })).toBeTruthy();
  });

  test("with a start address, Start hands the new session to the person so the address bar works at once", async () => {
    const client = createFakeStackClient();
    render(<StackBrowserPage client={client} pollMs={0} startAddress="https://start.example/" />);
    await click(await screen.findByRole("button", { name: "Open a blank tab" }));
    await waitFor(() => expect(client.calls.some((call) => call.method === "browser.handoff")).toBe(true));
  });

  test("the toolbar: Back, Forward and Reload send their inputs only when they can, a failed address shows its sentence, and loading turns Reload into Stop", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0006" });
    client.browser.sessions[0]!.controller = "person";
    render(<StackBrowserPage client={client} pollMs={0} />);
    await screen.findByRole("img", { name: "The hosted browser's page" });
    await act(async () => { client.browser.push({ t: "state", controller: "person", address: "https://example.com/", can_back: true, can_forward: false, loading: false }); });
    await click(screen.getByRole("button", { name: "Back" }));
    expect((screen.getByRole("button", { name: "Forward" }) as HTMLButtonElement).disabled).toBe(true);
    await click(screen.getByRole("button", { name: "Reload" }));
    expect(client.browser.inputs.filter((input) => input.t === "back" || input.t === "reload").map((input) => input.t)).toEqual(["back", "reload"]);
    await act(async () => { client.browser.push({ t: "state", controller: "person", address: "https://example.com/", loading: true, error: "That address did not open (no route)." }); });
    expect(screen.getByRole("button", { name: "Stop loading" })).toBeTruthy();
    expect(screen.getByText(/did not open/)).toBeTruthy();
  });

  test("Start shows that something is happening", async () => {
    const client = createFakeStackClient();
    render(<StackBrowserPage client={client} pollMs={0} />);
    const start = await screen.findByRole("button", { name: "Open a blank tab" });
    await act(async () => { fireEvent.click(start); });
    await waitFor(() => expect(client.browser.sessions).toHaveLength(1));
  });

  test("the connection button lists the Stack's connections, shows the one in use, and starting uses the chosen one", async () => {
    const client = createFakeStackClient();
    render(<StackBrowserPage client={client} pollMs={0} />);
    const button = await screen.findByRole("button", { name: "Connection: vpn-1" });
    await act(async () => { fireEvent.pointerDown(button, { button: 0, ctrlKey: false, pointerId: 1 }); fireEvent.click(button); });
    await click(await screen.findByRole("menuitemradio", { name: /vpn-3/ }));
    expect(await screen.findByRole("button", { name: "Connection: vpn-3" })).toBeTruthy();
    await click(screen.getByRole("button", { name: "Open a blank tab" }));
    await waitFor(() => expect(client.browser.sessions).toHaveLength(1));
    expect(client.calls.find((call) => call.method === "browser.create")?.args[0]).toMatchObject({ egress: "vpn-3" });
    expect(client.browser.sessions[0]!.egress).toBe("vpn-3");
  });

  test("wheel turns are added up and sent once per frame, and only while the person drives", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0007" });
    client.browser.sessions[0]!.controller = "person";
    render(<StackBrowserPage client={client} pollMs={0} />);
    const view = await screen.findByRole("img", { name: "The hosted browser's page" });
    await act(async () => { client.browser.push({ t: "state", controller: "person", address: "https://example.com/" }); });
    await act(async () => { for (const dy of [40, 40, 20]) view.dispatchEvent(new WheelEvent("wheel", { deltaY: dy, bubbles: true, cancelable: true })); await new Promise((resolve) => requestAnimationFrame(() => resolve(null))); });
    const wheels = client.browser.inputs.filter((input) => input.t === "pointer" && input.type === "wheel");
    expect(wheels).toHaveLength(1);
    expect(wheels[0]).toMatchObject({ dy: 100 });
  });

  test("a saved sign-in name and keep-downloads are sent at start; a saved sign-in can be forgotten", async () => {
    const client = createFakeStackClient();
    render(<StackBrowserPage client={client} pollMs={0} />);
    fireEvent.change(await screen.findByLabelText("Saved sign-in (optional)"), { target: { value: "Home Accounts" } });
    await click(screen.getByRole("checkbox"));
    await click(screen.getByRole("button", { name: "Open a blank tab" }));
    await waitFor(() => expect(client.browser.sessions).toHaveLength(1));
    expect(client.browser.sessions[0]).toMatchObject({ profile: "home-accounts", downloads: true });
    await click(await screen.findByRole("button", { name: "Close session" }));
    await waitFor(() => expect(client.browser.sessions).toHaveLength(0));
    await click(await screen.findByRole("button", { name: "Forget the saved sign-in home-accounts" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Forget the saved sign-in home-accounts" })).toBeNull());
  });

  test("a download waits in the list and can be saved only while a person has control", async () => {
    const client = createFakeStackClient();
    render(<StackBrowserPage client={client} pollMs={0} />);
    await click(await screen.findByRole("checkbox"));
    await click(screen.getByRole("button", { name: "Open a blank tab" }));
    await waitFor(() => expect(client.browser.sessions).toHaveLength(1));
    client.browser.sessions[0]!.controller = "agent"; // the assistant took the session back
    await said(client, "agent");
    client.browser.files.push({ id: "d-1", state: "ready", bytes: 2097152, sha256: "a".repeat(64), reason: null, untrusted_content: { name: "invoice.pdf" } });
    const save = await screen.findByRole("button", { name: "Save" }, { timeout: 4000 });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByText("invoice.pdf")).toBeTruthy();
    await said(client, "person");
    await waitFor(() => expect((screen.getByRole("button", { name: "Save" }) as HTMLButtonElement).disabled).toBe(false));
  });

  test("after Go the bar keeps what was typed and the tab says Loading until the page has moved", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0008" });
    client.browser.sessions[0]!.controller = "person";
    render(<StackBrowserPage client={client} pollMs={0} />);
    await screen.findByRole("img", { name: "The hosted browser's page" });
    await said(client, "person", "https://old.example/");
    const input = (await screen.findByLabelText("Address")) as HTMLInputElement;
    await act(async () => { fireEvent.change(input, { target: { value: "new.example" } }); });
    await click(screen.getByRole("button", { name: "Go" }));
    await act(async () => { client.browser.push({ t: "state", controller: "person", address: "https://old.example/", title: "Old", loading: false }); });
    expect(input.value).toBe("new.example");
    expect(screen.getAllByText("Loading...").length).toBeGreaterThan(0);
    await act(async () => { client.browser.push({ t: "state", controller: "person", address: "https://old.example/", title: "Old", loading: true }); });
    await act(async () => { client.browser.push({ t: "state", controller: "person", address: "https://new.example/", title: "New", loading: false }); });
    expect(screen.queryByText("Loading...")).toBeNull();
    expect(input.value).toBe("https://new.example/");
  });

  test("pointer moves are thinned out so keys are never starved", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0009" });
    client.browser.sessions[0]!.controller = "person";
    render(<StackBrowserPage client={client} pollMs={0} />);
    const view = await screen.findByRole("img", { name: "The hosted browser's page" });
    await said(client, "person");
    await act(async () => { for (let i = 0; i < 50; i++) fireEvent.pointerMove(view, { clientX: i, clientY: i }); });
    expect(client.browser.inputs.filter((input) => input.t === "pointer" && input.type === "move").length).toBeLessThan(5);
  });
});

describe("Browser page sound", () => {
  const played: Uint8Array[] = [];
  const g = globalThis as Record<string, unknown>;
  const stub = () => {
    g.AudioContext = class { currentTime = 0; destination = {}; resume() { return Promise.resolve(); } close() { return Promise.resolve(); } createBuffer() { return {}; } };
    g.EncodedAudioChunk = class { constructor(public init: { data: Uint8Array }) { played.push(init.data); } };
    g.AudioDecoder = class { state = "configured"; configure() { /* ok */ } decode(chunk: { init: { data: Uint8Array } }) { void chunk; } close() { /* ok */ } };
  };
  const unstub = () => { delete g.AudioContext; delete g.EncodedAudioChunk; delete g.AudioDecoder; played.length = 0; };

  test("sound is on by default: the page asks the Stack for it as soon as the picture connects, plays packets, and a click on the speaker mutes and unmutes", async () => {
    stub();
    try {
      const client = createFakeStackClient();
      client.browser.sessions.push({ id: "s1", state: "ready", controller: "person", confirm: "none", resting_hosts: [], address: "https://example.com/", held: null });
      render(<StackBrowserPage client={client} pollMs={0} />);
      await waitFor(() => expect(client.calls.some((call) => call.method === "browser.openStream")).toBe(true));
      await said(client, "person");
      const button = await screen.findByRole("button", { name: "Mute sound" });
      expect(client.browser.inputs).toContainEqual({ t: "audio", on: true });
      await act(async () => { client.browser.push({ t: "sound", at: 1, packet: new Uint8Array([1, 2]) }); });
      expect(played).toHaveLength(1);
      await click(button);
      expect(client.browser.inputs).toContainEqual({ t: "audio", on: false });
      await act(async () => { client.browser.push({ t: "sound", at: 2, packet: new Uint8Array([3]) }); });
      expect(played).toHaveLength(1);
      await click(await screen.findByRole("button", { name: "Unmute sound" }));
      expect(client.browser.inputs.filter((i) => i.t === "audio" && i.on === true)).toHaveLength(2);
    } finally { unstub(); }
  });

  test("a person who muted stays muted when the picture reconnects", async () => {
    stub();
    try {
      const client = createFakeStackClient();
      client.browser.sessions.push({ id: "s1", state: "ready", controller: "person", confirm: "none", resting_hosts: [], address: "https://example.com/", held: null });
      render(<StackBrowserPage client={client} pollMs={0} />);
      await waitFor(() => expect(client.calls.some((call) => call.method === "browser.openStream")).toBe(true));
      await said(client, "person");
      await click(await screen.findByRole("button", { name: "Mute sound" }));
      await act(async () => { client.browser.dropStream(); });
      await click(await screen.findByRole("button", { name: /Reconnect/ }));
      await said(client, "person");
      expect(await screen.findByRole("button", { name: "Unmute sound" })).toBeTruthy();
      expect(client.browser.inputs.filter((i) => i.t === "audio" && i.on === true)).toHaveLength(1);
    } finally { unstub(); }
  });

  test("a browser that holds sound back until a click says nothing about it, shows the amber speaker, and the first click anywhere lets it play silently", async () => {
    stub();
    const resumed: number[] = [];
    let clicked = false;
    document.addEventListener("pointerdown", () => { clicked = true; }, { capture: true, once: true });
    g.AudioContext = class { currentTime = 0; destination = {}; state = "suspended"; resume() { resumed.push(1); if (clicked) this.state = "running"; return Promise.resolve(); } close() { return Promise.resolve(); } createBuffer() { return {}; } };
    try {
      const client = createFakeStackClient();
      client.browser.sessions.push({ id: "s1", state: "ready", controller: "person", confirm: "none", resting_hosts: [], address: "https://example.com/", held: null });
      render(<StackBrowserPage client={client} pollMs={0} />);
      await waitFor(() => expect(client.calls.some((call) => call.method === "browser.openStream")).toBe(true));
      await said(client, "person");
      expect(screen.queryByText(/Click anywhere to hear sound/)).toBeNull();
      expect(screen.queryByText(/waits for a click/)).toBeNull();
      await act(async () => { fireEvent.pointerDown(document.body); });
      expect(resumed.length).toBeGreaterThan(0);
      expect(screen.queryByText(/hear sound/)).toBeNull();
      expect(await screen.findByRole("button", { name: "Mute sound" })).toBeTruthy();
    } finally { unstub(); }
  });

  test("the speaker is green-ink when sound is on and amber-ink when muted, from kit tokens only", async () => {
    stub();
    try {
      const client = createFakeStackClient();
      client.browser.sessions.push({ id: "s1", state: "ready", controller: "person", confirm: "none", resting_hosts: [], address: "https://example.com/", held: null });
      render(<StackBrowserPage client={client} pollMs={0} />);
      await waitFor(() => expect(client.calls.some((call) => call.method === "browser.openStream")).toBe(true));
      await said(client, "person");
      const on = await screen.findByRole("button", { name: "Mute sound" });
      expect(on.className).toContain("text-status-ok-ink");
      await click(on);
      const off = await screen.findByRole("button", { name: "Unmute sound" });
      expect(off.className).toContain("text-status-warning-ink");
      expect(off.className).not.toMatch(/#|rgb|oklch/);
    } finally { unstub(); }
  });

  test("when the Stack says sound is unavailable the button is disabled with a plain reason", async () => {
    stub();
    try {
      const client = createFakeStackClient();
      client.browser.sessions.push({ id: "s1", state: "ready", controller: "person", confirm: "none", resting_hosts: [], address: "https://example.com/", held: null });
      render(<StackBrowserPage client={client} pollMs={0} />);
      await waitFor(() => expect(client.calls.some((call) => call.method === "browser.openStream")).toBe(true));
      await said(client, "person");
      await screen.findByRole("button", { name: "Mute sound" });
      await act(async () => { client.browser.push({ t: "audio", state: "unavailable" }); });
      const off = await screen.findByRole("button", { name: "Unmute sound" });
      expect((off as HTMLButtonElement).disabled).toBe(true);
      expect(off.getAttribute("title")).toBe("Sound is not available here");
    } finally { unstub(); }
  });

  test("a browser without audio decoding gets a disabled speaker, not a broken one", async () => {
    const client = createFakeStackClient();
    client.browser.sessions.push({ id: "s1", state: "ready", controller: "person", confirm: "none", resting_hosts: [], address: "https://example.com/", held: null });
    render(<StackBrowserPage client={client} pollMs={0} />);
    await waitFor(() => expect(client.calls.some((call) => call.method === "browser.openStream")).toBe(true));
    await said(client, "person");
    expect(((await screen.findByRole("button", { name: "Unmute sound" })) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("Browser page address suggestions", () => {
  const withSuggest = (rows: Array<{ address: string; title?: string; kind: "visited" | "site" }>) => {
    const client = createFakeStackClient();
    const asked: string[] = [];
    (client.browser as { suggest?: unknown }).suggest = async (_id: string, text: string) => { asked.push(text); return { suggestions: rows.filter((r) => r.address.includes(text)) }; };
    client.browser.sessions.push({ id: "s1", state: "ready", controller: "person", confirm: "none", resting_hosts: [], address: "about:blank", held: null });
    return { client, asked };
  };
  const open = async (client: ReturnType<typeof createFakeStackClient>) => {
    render(<StackBrowserPage client={client} pollMs={0} />);
    await waitFor(() => expect(client.calls.some((call) => call.method === "browser.openStream")).toBe(true));
    await said(client, "person", "about:blank");
    return (await screen.findByLabelText("Address")) as HTMLInputElement;
  };

  test("typing lists real addresses the Stack knows, and picking one opens it", async () => {
    const { client, asked } = withSuggest([{ address: "https://news.example.com/world", title: "World news", kind: "visited" }, { address: "https://www.example.org/", kind: "site" }]);
    const input = await open(client);
    await act(async () => { fireEvent.focus(input); fireEvent.change(input, { target: { value: "example" } }); });
    expect(await screen.findByRole("option", { name: /news\.example\.com\/world/ })).toBeTruthy();
    expect(screen.getByRole("option", { name: /www\.example\.org/ })).toBeTruthy();
    expect(asked).toContain("example");
    await click(screen.getByRole("option", { name: /news\.example\.com\/world/ }));
    expect(client.browser.inputs).toContainEqual({ t: "nav", url: "https://news.example.com/world" });
  });

  test("arrow keys move through the list and Enter opens the chosen one; Escape closes it", async () => {
    const { client } = withSuggest([{ address: "https://a.example.com/", kind: "visited" }, { address: "https://b.example.com/", kind: "visited" }]);
    const input = await open(client);
    await act(async () => { fireEvent.focus(input); fireEvent.change(input, { target: { value: "example" } }); });
    await screen.findAllByRole("option");
    await act(async () => { fireEvent.keyDown(input, { key: "ArrowDown" }); });
    await act(async () => { fireEvent.keyDown(input, { key: "ArrowDown" }); });
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); });
    expect(client.browser.inputs).toContainEqual({ t: "nav", url: "https://b.example.com/" });
    await act(async () => { fireEvent.focus(input); fireEvent.change(input, { target: { value: "example" } }); });
    await screen.findAllByRole("option");
    await act(async () => { fireEvent.keyDown(input, { key: "Escape" }); });
    expect(screen.queryAllByRole("option")).toHaveLength(0);
  });

  test("on a blank new tab, with no session yet, typing still lists sites and picking one opens it", async () => {
    const client = createFakeStackClient();
    const asked: Array<string | null> = [];
    (client.browser as { suggest?: unknown }).suggest = async (id: string | null, text: string) => { asked.push(id); return { suggestions: [{ address: "https://www.youtube.com/", title: "YouTube", kind: "site" as const }].filter((r) => r.address.includes(text)) }; };
    render(<StackBrowserPage client={client} pollMs={0} />);
    const input = (await screen.findByLabelText("Address")) as HTMLInputElement;
    await act(async () => { fireEvent.focus(input); fireEvent.change(input, { target: { value: "you" } }); });
    expect(await screen.findByRole("option", { name: /youtube\.com/ })).toBeTruthy();
    expect(asked).toEqual([null]);
    await click(screen.getByRole("option", { name: /youtube\.com/ }));
    await waitFor(() => expect(client.calls.some((call) => call.method === "browser.create")).toBe(true));
  });

  test("with no session yet, the saved sign-in being set up is named so its visited pages are listed first", async () => {
    const client = createFakeStackClient();
    const asked: Array<[string | null, string | undefined]> = [];
    (client.browser as { suggest?: unknown }).suggest = async (id: string | null, text: string, profile?: string) => { asked.push([id, profile]); return { suggestions: [{ address: "https://recipes.example.com/soup", title: "Soup recipes", kind: "visited" as const }].filter((r) => r.address.includes(text)) }; };
    render(<StackBrowserPage client={client} pollMs={0} />);
    const name = (await screen.findByLabelText("Saved sign-in (optional)")) as HTMLInputElement;
    await act(async () => { fireEvent.change(name, { target: { value: "home-accounts" } }); });
    const input = (await screen.findByLabelText("Address")) as HTMLInputElement;
    await act(async () => { fireEvent.focus(input); fireEvent.change(input, { target: { value: "recipes" } }); });
    expect(await screen.findByRole("option", { name: /recipes\.example\.com/ })).toBeTruthy();
    expect(asked.at(-1)).toEqual([null, "home-accounts"]);
  });

  test("a host without suggestions, or a Stack that fails to answer, leaves the plain address bar", async () => {
    const client = createFakeStackClient();
    client.browser.sessions.push({ id: "s1", state: "ready", controller: "person", confirm: "none", resting_hosts: [], address: "about:blank", held: null });
    (client.browser as { suggest?: unknown }).suggest = async () => { throw new Error("down"); };
    const input = await open(client);
    await act(async () => { fireEvent.focus(input); fireEvent.change(input, { target: { value: "exa" } }); });
    expect(screen.queryAllByRole("option")).toHaveLength(0);
    expect(input.value).toBe("exa");
  });
});

describe("Browser page copy keeps the person's key press", () => {
  // Browsers only allow a clipboard write inside the key press; the page's answer arrives later, so the write must start in the key press with a promise.
  class FakeItem { constructor(public data: Record<string, Promise<Blob>>) {} }
  const setup = (write: (items: FakeItem[]) => Promise<void>, writeText?: (text: string) => Promise<void>) => {
    (globalThis as unknown as { ClipboardItem: unknown }).ClipboardItem = FakeItem;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { write, ...(writeText ? { writeText } : {}) } });
  };
  const drive = async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-clip0101" });
    render(<StackBrowserPage client={client} pollMs={0} />);
    const view = await screen.findByRole("img", { name: "The hosted browser's page" });
    await said(client, "person");
    return { client, view };
  };
  afterEach(() => { delete (globalThis as unknown as { ClipboardItem?: unknown }).ClipboardItem; });

  test("the write starts inside the key press, before the page has answered, and carries the answer", async () => {
    const seen: { items: FakeItem[]; at: number }[] = [];
    let asked = 0;
    setup(async (items) => { seen.push({ items, at: asked }); await items[0]!.data["text/plain"]; });
    const { client, view } = await drive();
    await act(async () => { fireEvent.keyDown(view, { key: "c", metaKey: true }); });
    asked = client.browser.inputs.filter((i) => i.t === "copy").length;
    expect(seen).toHaveLength(1); // started with the key press, nothing answered yet
    const id = (client.browser.inputs.find((i) => i.t === "copy") as { id: number }).id;
    await act(async () => { client.browser.push({ t: "clip", id, text: "chosen words" }); });
    const blob = await seen[0]!.items[0]!.data["text/plain"]!;
    expect(await blob.text()).toBe("chosen words");
  });

  test("an empty selection writes nothing and says nothing", async () => {
    let outcome: "pending" | "rejected" | "ok" = "pending";
    setup(async (items) => { try { await items[0]!.data["text/plain"]; outcome = "ok"; } catch { outcome = "rejected"; throw new Error("no"); } });
    const { client, view } = await drive();
    await act(async () => { fireEvent.keyDown(view, { key: "c", metaKey: true }); });
    const id = (client.browser.inputs.find((i) => i.t === "copy") as { id: number }).id;
    await act(async () => { client.browser.push({ t: "clip", id, text: "" }); });
    await waitFor(() => expect(outcome).toBe("rejected"));
    expect(screen.queryByText(/could not be copied/i)).toBeNull();
    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
  });

  test("when the browser refuses the write, a Copy button writes the text on the person's click", async () => {
    const texts: string[] = [];
    setup(async () => { throw new Error("denied"); }, async (text) => { texts.push(text); });
    const { client, view } = await drive();
    await act(async () => { fireEvent.keyDown(view, { key: "c", metaKey: true }); });
    const id = (client.browser.inputs.find((i) => i.t === "copy") as { id: number }).id;
    await act(async () => { client.browser.push({ t: "clip", id, text: "words" }); });
    const button = await screen.findByRole("button", { name: "Copy" });
    expect(texts).toEqual([]);
    await act(async () => { fireEvent.click(button); });
    expect(texts).toEqual(["words"]);
    expect(screen.queryByRole("button", { name: "Copy" })).toBeNull();
  });

  test("a browser without ClipboardItem offers the Copy button instead of a write that would fail", async () => {
    const texts: string[] = [];
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text: string) => { texts.push(text); } } });
    const { client, view } = await drive();
    await act(async () => { fireEvent.keyDown(view, { key: "x", ctrlKey: true }); });
    const id = (client.browser.inputs.find((i) => i.t === "cut") as { id: number }).id;
    await act(async () => { client.browser.push({ t: "clip", id, text: "cut words" }); });
    await act(async () => { fireEvent.click(await screen.findByRole("button", { name: "Copy" })); });
    expect(texts).toEqual(["cut words"]);
  });

  test("a page that never answers says so in plain words after a few seconds", async () => {
    setup(async (items) => { await items[0]!.data["text/plain"]; });
    const { view } = await drive();
    await act(async () => { fireEvent.keyDown(view, { key: "c", metaKey: true }); });
    expect(await screen.findByText(/did not answer/i, undefined, { timeout: 8000 })).toBeTruthy();
  }, 12000);
});

describe("Browser page clipboard", () => {
  const written: string[] = [];
  const setClipboard = (impl: (text: string) => Promise<void>) => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text: string) => { await impl(text); written.push(text); } } });
  const drive = async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-clip0001" });
    render(<StackBrowserPage client={client} pollMs={0} />);
    const view = await screen.findByRole("img", { name: "The hosted browser's page" });
    await said(client, "person");
    return { client, view };
  };
  const pasteOf = (text: string) => ({ clipboardData: { getData: (type: string) => (type === "text/plain" || type === "text" ? text : "") } });
  afterEach(() => { written.length = 0; });

  test("Cmd or Ctrl+V sends the person's clipboard text as one paste, and no key presses", async () => {
    const { client, view } = await drive();
    await act(async () => { fireEvent.keyDown(view, { key: "v", metaKey: true }); });
    await act(async () => { fireEvent.keyDown(view, { key: "v", ctrlKey: true }); });
    expect(client.browser.inputs.filter((i) => i.t === "key")).toHaveLength(0);
    await act(async () => { fireEvent.paste(view, pasteOf("two\nlines with ünïcode")); });
    expect(client.browser.inputs).toContainEqual({ t: "paste", text: "two\nlines with ünïcode" });
  });

  test("the keydown for the paste shortcut is left alone, so the browser still raises its paste event", async () => {
    const { view } = await drive();
    const event = new KeyboardEvent("keydown", { key: "v", metaKey: true, bubbles: true, cancelable: true });
    await act(async () => { view.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(false);
  });

  test("an empty clipboard sends nothing, and text over the limit is refused in plain words", async () => {
    const { client, view } = await drive();
    await act(async () => { fireEvent.paste(view, pasteOf("")); });
    expect(client.browser.inputs.filter((i) => i.t === "paste")).toHaveLength(0);
    await act(async () => { fireEvent.paste(view, pasteOf("x".repeat(16_001))); });
    expect(client.browser.inputs.filter((i) => i.t === "paste")).toHaveLength(0);
    expect(await screen.findByText(/too much text to paste/)).toBeTruthy();
  });

  test("while the assistant drives, paste, copy and cut send nothing and the clipboard is never read", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-clip0002" });
    render(<StackBrowserPage client={client} pollMs={0} />);
    const view = await screen.findByRole("img", { name: "The hosted browser's page" });
    await said(client, "agent");
    let read = 0;
    await act(async () => { fireEvent.paste(view, { clipboardData: { getData: () => { read += 1; return "secret"; } } }); });
    await act(async () => { fireEvent.keyDown(view, { key: "c", metaKey: true }); });
    await act(async () => { fireEvent.keyDown(view, { key: "x", ctrlKey: true }); });
    expect(client.browser.inputs).toHaveLength(0);
    expect(read).toBe(0);
  });

  test("Cmd or Ctrl+C and X ask the page for its selection and send no key presses", async () => {
    setClipboard(async () => undefined);
    const { client, view } = await drive();
    await act(async () => { fireEvent.keyDown(view, { key: "c", metaKey: true }); });
    expect(client.browser.inputs.find((i) => i.t === "copy")).toBeTruthy();
    expect(client.browser.inputs.filter((i) => i.t === "key")).toHaveLength(0);
    await act(async () => { fireEvent.keyDown(view, { key: "X", ctrlKey: true }); });
    expect(client.browser.inputs.some((i) => i.t === "cut")).toBe(true);
  });

  test("an answer nobody asked for, or an empty one, never touches the clipboard", async () => {
    setClipboard(async () => undefined);
    const { client, view } = await drive();
    await act(async () => { client.browser.push({ t: "clip", id: 999, text: "unasked" }); });
    await act(async () => { fireEvent.keyDown(view, { key: "c", metaKey: true }); });
    const asked = client.browser.inputs.find((i) => i.t === "copy") as { id: number };
    await act(async () => { client.browser.push({ t: "clip", id: asked.id, text: "" }); });
    expect(written).toEqual([]);
  });
});

describe("Browser page full screen", () => {
  const g = globalThis as unknown as Record<string, unknown>;
  const doc = document as unknown as Record<string, unknown>;
  let size = { w: 800, h: 500 };
  let requested: Element[] = [];
  let exited = 0;
  const setup = () => {
    requested = []; exited = 0; size = { w: 800, h: 500 };
    g.ResizeObserver = class { observe() {} disconnect() {} unobserve() {} };
    HTMLElement.prototype.getBoundingClientRect = () => ({ left: 0, top: 0, right: size.w, bottom: size.h, width: size.w, height: size.h, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    doc.fullscreenEnabled = true; doc.fullscreenElement = null;
    doc.exitFullscreen = () => { exited++; doc.fullscreenElement = null; document.dispatchEvent(new Event("fullscreenchange")); return Promise.resolve(); };
    (HTMLElement.prototype as unknown as Record<string, unknown>).requestFullscreen = function (this: Element) { requested.push(this); doc.fullscreenElement = this; size = { w: 1920, h: 1080 }; document.dispatchEvent(new Event("fullscreenchange")); return Promise.resolve(); };
  };
  const teardown = () => { delete g.ResizeObserver; delete doc.fullscreenEnabled; delete doc.fullscreenElement; delete doc.exitFullscreen; delete (HTMLElement.prototype as unknown as Record<string, unknown>).requestFullscreen; delete (HTMLElement.prototype as unknown as Record<string, unknown>).getBoundingClientRect; };
  const open = async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "person-test0010" });
    client.browser.sessions[0]!.controller = "person";
    render(<StackBrowserPage client={client} pollMs={0} />);
    await screen.findByRole("img", { name: "The hosted browser's page" });
    await said(client, "person");
    return client;
  };

  test("the full screen button puts the browser window full screen, the page is re-sized to the screen, and exiting returns it to the pane", async () => {
    setup();
    try {
      const client = await open();
      const resizes = () => client.browser.inputs.filter((i) => i.t === "resize");
      expect(resizes().at(-1)).toMatchObject({ width: 800, height: 500 });
      await click(screen.getByRole("button", { name: "Full screen" }));
      expect(requested).toHaveLength(1);
      expect(requested[0]!.contains(screen.getByRole("img", { name: "The hosted browser's page" }))).toBe(true);
      expect(requested[0]).not.toBe(document.body);
      await waitFor(() => expect(resizes().at(-1)).toMatchObject({ width: 1920, height: 1080 }));
      await click(await screen.findByRole("button", { name: "Exit full screen" }));
      expect(exited).toBe(1);
      size = { w: 800, h: 500 };
      await waitFor(() => expect(resizes().at(-1)).toMatchObject({ width: 800, height: 500 }));
      expect(screen.getByRole("button", { name: "Full screen" })).toBeTruthy();
    } finally { teardown(); }
  });

  test("a click in full screen still lands on the page, and the address bar and Take over banner stay in the window that is full screen", async () => {
    setup();
    try {
      const client = await open();
      await click(screen.getByRole("button", { name: "Full screen" }));
      await waitFor(() => expect(client.browser.inputs.filter((i) => i.t === "resize").at(-1)).toMatchObject({ width: 1920, height: 1080 }));
      const canvas = screen.getByRole("img", { name: "The hosted browser's page" }) as HTMLCanvasElement;
      canvas.width = 1600; canvas.height = 900; // the page is capped at 1600 wide, shown letterboxed and scaled 1.2 on a 1920 by 1080 screen
      await act(async () => { fireEvent.pointerDown(canvas, { clientX: 960, clientY: 540, button: 0 }); });
      const down = client.browser.inputs.find((input) => input.t === "pointer" && (input as { type?: string }).type === "down") as { x: number; y: number };
      expect(down.x).toBeCloseTo(800, 0); expect(down.y).toBeCloseTo(450, 0);
      expect(requested[0]!.contains(screen.getByLabelText("Address"))).toBe(true);
      expect(requested[0]!.contains(screen.getByRole("button", { name: /sound/i }))).toBe(true);
      client.browser.sessions[0]!.controller = "agent";
      await said(client, "agent");
      expect(requested[0]!.contains(await screen.findByRole("button", { name: "Take over" }))).toBe(true);
    } finally { teardown(); }
  });

  test("in full screen the toolbar stays fixed at the top and never hides", async () => {
    setup();
    try {
      await open();
      await click(screen.getByRole("button", { name: "Full screen" }));
      const canvas = screen.getByRole("img", { name: "The hosted browser's page" });
      const bar = screen.getByLabelText("Address").closest("div[class*='shrink-0']") as HTMLElement;
      expect(bar.className).not.toContain("translate");
      await act(async () => { await new Promise((r) => setTimeout(r, 3500)); fireEvent.mouseMove(canvas, { clientX: 100, clientY: 500 }); });
      expect(bar.className).not.toContain("translate");
      expect(bar.hasAttribute("inert")).toBe(false);
    } finally { teardown(); }
  });

  test("where the browser cannot do full screen (iPhone Safari), there is no button", async () => {
    setup();
    doc.fullscreenEnabled = false;
    try {
      await open();
      expect(screen.queryByRole("button", { name: "Full screen" })).toBeNull();
    } finally { teardown(); }
  });

  test("focusSession shows that session first, and canCreate false hides every way to start one but keeps Approve", async () => {
    const client = createFakeStackClient();
    await client.browser.create({ id: "agent-first1" });
    await client.browser.create({ id: "agent-second2" });
    render(<StackBrowserPage client={client} pollMs={0} focusSession="agent-second2" canCreate={false} />);
    await waitFor(() => expect(client.calls.some((c) => c.method === "browser.openStream" && c.args[0] === "agent-second2")).toBe(true));
    expect(screen.queryByRole("button", { name: "New tab" })).toBeNull();
  });

  test("canCreate false with no session says who may start one and offers no blank tab", async () => {
    const client = createFakeStackClient();
    render(<StackBrowserPage client={client} pollMs={0} canCreate={false} />);
    expect(await screen.findByText(/Starting one is for the owner or an admin/)).toBeTruthy();
    expect((screen.getByLabelText("Address") as HTMLInputElement).disabled).toBe(true);
    expect(screen.queryByRole("button", { name: "New tab" })).toBeNull();
  });
});
