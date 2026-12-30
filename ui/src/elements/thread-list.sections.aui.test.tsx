import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, useRemoteThreadListRuntime, type ChatModelAdapter, type RemoteThreadListAdapter } from "@assistant-ui/react";
import { ThreadListItems, ThreadListRoot, type ThreadListRowInfo } from "./thread-list.aui";

afterEach(cleanup);

const chat: ChatModelAdapter = { async *run() { yield { content: [] }; } };
const useChatRuntime = () => useLocalRuntime(chat);
const now = new Date();
const adapter = (): RemoteThreadListAdapter => ({
  list: async () => ({ threads: ["a", "b", "c"].map((id, i) => ({ status: "regular" as const, remoteId: id, title: ["Alpha", "Beta", "Gamma"][i]!, lastMessageAt: new Date(now.getTime() - i * 1000) })) }),
  rename: async () => {}, updateCustom: async () => {}, archive: async () => {}, unarchive: async () => {}, delete: async () => {},
  initialize: async (threadId: string) => ({ remoteId: threadId, externalId: undefined }), generateTitle: async () => new ReadableStream(),
}) as unknown as RemoteThreadListAdapter;

function Harness({ rows }: { rows: Record<string, ThreadListRowInfo> }) {
  const runtime = useRemoteThreadListRuntime({ runtimeHook: useChatRuntime, adapter: adapter() });
  return <AssistantRuntimeProvider runtime={runtime}><ThreadListRoot><ThreadListItems density="compact" rows={rows} /></ThreadListRoot></AssistantRuntimeProvider>;
}

const chats = { label: "Chats", icon: "message-circle", order: 0 };
const coding = { label: "Coding", icon: "code", order: 1 };

describe("ThreadList sections", () => {
  test("rows with a section group under it, in the host's order, with its icon", async () => {
    const view = render(<Harness rows={{ a: { icon: "code", section: coding }, b: { icon: "message-circle", section: chats }, c: { icon: "code", section: coding } }} />);
    await view.findByText("Alpha");
    const labels = [...view.container.querySelectorAll("[data-slot=aui_thread-list-group-label]")];
    expect(labels.map((n) => n.textContent)).toEqual(["Chats", "Coding"]);
    expect(labels.every((n) => n.querySelector("svg"))).toBe(true);
    const titles = [...view.container.querySelectorAll("[data-slot=aui_thread-list-item-title]")].map((n) => n.textContent);
    expect(titles).toEqual(["Beta", "Alpha", "Gamma"]);
  });

  test("a finished row has its own mark and says so in words", async () => {
    const view = render(<Harness rows={{ a: { icon: "code", badge: "done" } }} />);
    expect(await view.findByText("Done")).toBeTruthy();
    expect(view.container.querySelector('[data-badge="done"]')).not.toBeNull();
  });

  test("a needs-you or failed mark is a shape, not only a color", async () => {
    const view = render(<Harness rows={{ a: { icon: "code", badge: "needs_you" }, b: { icon: "code", badge: "failed" } }} />);
    await view.findByText("Alpha");
    const marks = [...view.container.querySelectorAll("[data-slot=aui_thread-list-item-badge]")];
    expect(marks.map((n) => n.querySelector("svg")?.getAttribute("class")?.match(/lucide-[a-z-]+/)?.[0])).toHaveLength(2);
    expect(marks[0]!.innerHTML).not.toBe(marks[1]!.innerHTML);
  });
});
