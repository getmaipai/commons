import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import {
  AssistantRuntimeProvider,
  useLocalRuntime,
  useRemoteThreadListRuntime,
  type ChatModelAdapter,
  type RemoteThreadListAdapter,
} from "@assistant-ui/react";
import { ThreadListItems } from "./thread-list.aui";
import { ThreadListSidebar } from "./thread-list-sidebar.aui";

afterEach(cleanup);

const chat: ChatModelAdapter = { async *run() { yield { content: [] }; } };
const seeds = Array.from({ length: 8 }, (_, index) => ({ remoteId: `chat-${index}`, title: `Chat ${index + 1}`, lastMessageAt: new Date() }));
const adapter = {
  list: async () => ({ threads: seeds.map((seed) => ({ ...seed, status: "regular" as const })) }),
  rename: async () => {}, updateCustom: async () => {}, archive: async () => {}, unarchive: async () => {},
  delete: async () => {}, initialize: async (threadId: string) => ({ remoteId: threadId, externalId: undefined }),
  generateTitle: async () => new ReadableStream(),
} as unknown as RemoteThreadListAdapter;
const useChatRuntime = () => useLocalRuntime(chat);

function Harness({ groupLimit }: { groupLimit?: number }) {
  const runtime = useRemoteThreadListRuntime({ runtimeHook: useChatRuntime, adapter });
  return <AssistantRuntimeProvider runtime={runtime}><ThreadListItems groupLimit={groupLimit} /></AssistantRuntimeProvider>;
}

describe("ThreadList groupLimit", () => {
  test("shows the date group limit and expands and folds it", async () => {
    const view = render(<Harness groupLimit={5} />);
    await view.findByText("Chat 1");
    expect(view.container.querySelectorAll('[data-slot="aui_thread-list-item"]')).toHaveLength(5);
    fireEvent.click(view.getByRole("button", { name: "Show more" }));
    expect(view.container.querySelectorAll('[data-slot="aui_thread-list-item"]')).toHaveLength(8);
    fireEvent.click(view.getByRole("button", { name: "Show less" }));
    expect(view.container.querySelectorAll('[data-slot="aui_thread-list-item"]')).toHaveLength(5);
  });

  test("without groupLimit all chats show, and sidebar forwards the option", async () => {
    const all = render(<Harness />);
    await all.findByText("Chat 1");
    expect(all.container.querySelectorAll('[data-slot="aui_thread-list-item"]')).toHaveLength(8);
    cleanup();
    function SidebarHarness() {
      const runtime = useRemoteThreadListRuntime({ runtimeHook: useChatRuntime, adapter });
      return <AssistantRuntimeProvider runtime={runtime}><ThreadListSidebar groupLimit={5} searchable={false} /></AssistantRuntimeProvider>;
    }
    const sidebar = render(<SidebarHarness />);
    await sidebar.findByText("Chat 1");
    expect(sidebar.container.querySelectorAll('[data-slot="aui_thread-list-item"]')).toHaveLength(5);
  });
});
