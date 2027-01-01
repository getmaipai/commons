import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, useRemoteThreadListRuntime, type ChatModelAdapter, type RemoteThreadListAdapter } from "@assistant-ui/react";
import { ThreadListItems, ThreadListRoot, type ThreadListRowInfo } from "./thread-list.aui";

afterEach(cleanup);

const chat: ChatModelAdapter = { async *run() { yield { content: [] }; } };
const useChatRuntime = () => useLocalRuntime(chat);
const now = new Date();
const adapter = (): RemoteThreadListAdapter => ({
  list: async () => ({ threads: [
    { status: "regular" as const, remoteId: "a", title: "Alpha", lastMessageAt: now },
    { status: "regular" as const, remoteId: "b", title: "Beta", lastMessageAt: new Date(now.getTime() - 1000) },
    { status: "regular" as const, remoteId: "c", title: "Gamma", lastMessageAt: new Date(now.getTime() - 2000) },
  ] }),
  rename: async () => {}, updateCustom: async () => {}, archive: async () => {}, unarchive: async () => {}, delete: async () => {},
  initialize: async (threadId: string) => ({ remoteId: threadId, externalId: undefined }), generateTitle: async () => new ReadableStream(),
}) as unknown as RemoteThreadListAdapter;

function Harness({ rows, needsYouLabel }: { rows?: Record<string, ThreadListRowInfo>; needsYouLabel?: string }) {
  const runtime = useRemoteThreadListRuntime({ runtimeHook: useChatRuntime, adapter: adapter() });
  return <AssistantRuntimeProvider runtime={runtime}><ThreadListRoot><ThreadListItems density="compact" rows={rows} labels={needsYouLabel ? { needsYou: needsYouLabel } : undefined} /></ThreadListRoot></AssistantRuntimeProvider>;
}

describe("ThreadList rows", () => {
  test("a row with details shows its kind icon, second line and waited time", async () => {
    const view = render(<Harness rows={{ a: { icon: "code", line: "bramble-notes · Claude Code asks", badge: "needs_you", attention: true, waited: "11m" } }} />);
    const title = await view.findByText("Alpha");
    const item = title.closest("[data-slot=aui_thread-list-item]") as HTMLElement;
    expect(item.querySelector("[data-slot=aui_thread-list-item-kind] svg")).toBeTruthy();
    expect(item.querySelector("[data-slot=aui_thread-list-item-badge][data-badge=needs_you]")).toBeTruthy();
    expect(item.querySelector("[data-slot=aui_thread-list-item-line]")?.textContent).toBe("bramble-notes · Claude Code asks");
    expect(item.querySelector("[data-slot=aui_thread-list-item-waited]")?.textContent).toBe("11m");
  });

  test("attention rows lead under a Needs you heading and leave their day group", async () => {
    const view = render(<Harness rows={{ b: { icon: "code", line: "x", badge: "needs_you", attention: true, waited: "5m" } }} needsYouLabel="Needs you" />);
    await view.findByText("Alpha");
    const labels = [...view.container.querySelectorAll("[data-slot=aui_thread-list-group-label]")].map((n) => n.textContent);
    expect(labels).toEqual(["Needs you", "Today"]);
    const titles = [...view.container.querySelectorAll("[data-slot=aui_thread-list-item-title]")].map((n) => n.textContent);
    expect(titles).toEqual(["Beta", "Alpha", "Gamma"]);
  });

  test("a running row shows the activity glyph in the icon slot", async () => {
    const view = render(<Harness rows={{ c: { icon: "code", line: "Working", running: true } }} />);
    const item = (await view.findByText("Gamma")).closest("[data-slot=aui_thread-list-item]") as HTMLElement;
    expect(item.querySelector("[data-slot=aui_thread-list-item-kind] [data-slot=activity-glyph]")).toBeTruthy();
  });

  test("a row with details has the roomy Pro typography; a plain row keeps its size", async () => {
    const view = render(<Harness rows={{ a: { icon: "code", line: "bramble-notes" } }} />);
    const item = (await view.findByText("Alpha")).closest("[data-slot=aui_thread-list-item]") as HTMLElement;
    expect(item.className).toContain("min-h-14");
    expect(item.className).toContain("my-px");
    expect(item.querySelector("[data-slot=aui_thread-list-item-trigger]")!.className).toContain("py-2");
    const title = item.querySelector("[data-slot=aui_thread-list-item-title]") as HTMLElement;
    expect(title.className).toContain("var(--pro-text-body");
    expect(title.className).toContain("font-normal");
    expect(item.querySelector("[data-slot=aui_thread-list-item-line]")!.className).toContain("text-xs");
    const plain = (await view.findByText("Beta")).closest("[data-slot=aui_thread-list-item]") as HTMLElement;
    expect(plain.className).not.toContain("min-h-14");
    expect(plain.className).not.toContain("my-px");
  });

  test("a row with helpers counts them, with a dot only while one runs, and none shows nothing", async () => {
    const view = render(<Harness rows={{ a: { icon: "code", line: "x", helpers: { count: 2, running: true } }, b: { icon: "code", line: "y", helpers: { count: 1, running: false } }, c: { icon: "code", line: "z", helpers: { count: 0, running: false } } }} />);
    const row = async (title: string) => (await view.findByText(title)).closest("[data-slot=aui_thread-list-item]") as HTMLElement;
    const two = (await row("Alpha")).querySelector("[data-slot=aui_thread-list-item-helpers]") as HTMLElement;
    expect(two.querySelectorAll("svg").length).toBe(2);
    expect(two.textContent).toBe("22 helpers, running");
    expect(two.querySelector("[data-slot=aui_thread-list-item-helpers-running]")).toBeTruthy();
    const one = (await row("Beta")).querySelector("[data-slot=aui_thread-list-item-helpers]") as HTMLElement;
    expect(one.textContent).toBe("11 helper");
    expect(one.querySelector("[data-slot=aui_thread-list-item-helpers-running]")).toBeNull();
    expect((await row("Gamma")).querySelector("[data-slot=aui_thread-list-item-helpers]")).toBeNull();
  });

  test("without rows the list is unchanged", async () => {
    const view = render(<Harness />);
    await view.findByText("Alpha");
    expect(view.container.querySelector("[data-slot=aui_thread-list-item-kind]")).toBeNull();
    expect(view.container.querySelector("[data-slot=aui_thread-list-item-line]")).toBeNull();
  });
});

describe("ThreadList sub-sessions", () => {
  test("a child nests under its parent, outside every group, and Needs you carries the parent", async () => {
    const rows = {
      a: { icon: "code", line: "Local working, 2 helpers", attention: true, badge: "needs_you" as const },
      b: { icon: "code", line: "Codex", parentId: "a", badge: "needs_you" as const },
      c: { icon: "code", line: "Local", parentId: "a" },
    };
    const view = render(<Harness rows={rows} />);
    await view.findByText("Alpha");
    const kids = view.container.querySelector("[data-slot=aui_thread-list-children]") as HTMLElement;
    expect(kids).toBeTruthy();
    expect([...kids.querySelectorAll("[data-slot=aui_thread-list-item-title]")].map((n) => n.textContent)).toEqual(["Beta", "Gamma"]);
    expect(kids.previousElementSibling?.textContent).toContain("Alpha");
    const labels = [...view.container.querySelectorAll("[data-slot=aui_thread-list-group-label]")].map((n) => n.textContent);
    expect(labels).toEqual(["Needs you"]);
  });
});

describe("ThreadList row companion picture", () => {
  test("shows the companion picture before the line, and the initial only without a picture", async () => {
    const view = render(<Harness rows={{ a: { icon: "message-circle", line: "Hi", lineAvatar: { src: "/p.png", initial: "I" } }, b: { icon: "message-circle", line: "Yo", lineAvatar: { initial: "N" } } }} />);
    await view.findByText("Alpha");
    const a = (await view.findByText("Alpha")).closest("[data-slot=aui_thread-list-item]") as HTMLElement;
    expect(a.querySelector("img[data-slot=aui_thread-list-item-line-avatar]")?.getAttribute("src")).toBe("/p.png");
    const b = (await view.findByText("Beta")).closest("[data-slot=aui_thread-list-item]") as HTMLElement;
    expect(b.querySelector("img")).toBeNull();
    expect(b.querySelector("[data-slot=aui_thread-list-item-line-avatar]")?.textContent).toBe("N");
  });
});

describe("ThreadList visibleIds", () => {
  test("lists only the ids the host keeps", async () => {
    function Filtered() {
      const runtime = useRemoteThreadListRuntime({ runtimeHook: useChatRuntime, adapter: adapter() });
      return <AssistantRuntimeProvider runtime={runtime}><ThreadListRoot><ThreadListItems density="compact" visibleIds={new Set(["a", "c"])} /></ThreadListRoot></AssistantRuntimeProvider>;
    }
    const view = render(<Filtered />);
    await view.findByText("Alpha");
    expect([...view.container.querySelectorAll("[data-slot=aui_thread-list-item-title]")].map((n) => n.textContent)).toEqual(["Alpha", "Gamma"]);
  });
});
