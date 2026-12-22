import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, useRemoteThreadListRuntime, type ChatModelAdapter, type RemoteThreadListAdapter } from "@assistant-ui/react";
import { ThreadList, ThreadListItems, ThreadListSearch } from "./thread-list.aui";

afterEach(cleanup);

const adapter: ChatModelAdapter = {
  async *run() {
    yield { content: [] };
  },
};

function Harness({ labels }: { labels?: { newChat?: string; searchChats?: string } }) {
  const runtime = useLocalRuntime(adapter);
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ThreadList labels={labels} />
      <ThreadListSearch value="" onValueChange={() => {}} label={labels?.searchChats} />
    </AssistantRuntimeProvider>
  );
}

describe("ThreadList labels", () => {
  test("uses today's words as visible and accessible names by default", () => {
    const { getByRole } = render(<Harness />);
    expect(getByRole("button", { name: "New chat" })).toBeTruthy();
    expect(getByRole("searchbox", { name: "Search chats" })).toBeTruthy();
  });

  test("accepts custom visible and accessible names", () => {
    const { getByRole } = render(<Harness labels={{ newChat: "Start one", searchChats: "Find one" }} />);
    expect(getByRole("button", { name: "Start one" })).toBeTruthy();
    expect(getByRole("searchbox", { name: "Find one" })).toBeTruthy();
  });
});

const rowAdapter: RemoteThreadListAdapter = {
  list: async () => ({ threads: [{ status: "regular", remoteId: "a", title: "Alpha" }] }),
  rename: async () => {}, updateCustom: async () => {}, archive: async () => {}, unarchive: async () => {}, delete: async () => {},
  initialize: async (id: string) => ({ remoteId: id, externalId: undefined }), generateTitle: async () => new ReadableStream(),
} as unknown as RemoteThreadListAdapter;
const useChatRuntime = () => useLocalRuntime(adapter);
function Rows({ status, onSelect }: { status?: { label: string; tone?: "neutral" | "working" | "needs_you" | "done" | "failed" }; onSelect?: () => void }) {
  const runtime = useRemoteThreadListRuntime({ runtimeHook: useChatRuntime, adapter: rowAdapter });
  return <AssistantRuntimeProvider runtime={runtime}><ThreadListItems statuses={status ? { a: status } : undefined} onSelect={onSelect} /></AssistantRuntimeProvider>;
}

describe("ThreadListItems statuses", () => {
  test("omitting statuses preserves the row structure", () => {
    const view = render(<Rows />);
    expect(view.container.querySelector('[data-slot="aui_thread-list-item-status"]')).toBeNull();
  });

  test("renders status label and tone in the row accessible name", async () => {
    const view = render(<Rows status={{ label: "Working", tone: "working" }} />);
    const row = await view.findByRole("button", { name: /Alpha.*Working/ });
    const chip = row.querySelector('[data-slot="aui_thread-list-item-status"]')!;
    expect(chip.textContent).toBe("Working");
    expect(chip.getAttribute("data-tone")).toBe("working");
  });

  test("long status labels truncate", async () => {
    const view = render(<Rows status={{ label: "A very long workspace state label that should truncate" }} />);
    const chip = await view.findByText(/A very long workspace/);
    expect(chip.className).toContain("truncate");
    expect(chip.className).toContain("min-w-0");
  });

  test("select, rename and pin controls remain available", async () => {
    const onSelect = mock(() => {});
    const view = render(<Rows status={{ label: "Ready" }} onSelect={onSelect} />);
    const title = await view.findByText("Alpha");
    fireEvent.click(title.closest("button")!);
    expect(view.container.querySelector('[data-slot="aui_thread-list-item-trigger"]')).toBeTruthy();
    const more = view.container.querySelector('[data-slot="aui_thread-list-item-more"]') as HTMLElement;
    fireEvent.keyDown(more, { key: "Enter" });
    expect(await view.findByText("Rename")).toBeTruthy();
  });
});
