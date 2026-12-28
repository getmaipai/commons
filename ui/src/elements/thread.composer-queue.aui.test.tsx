import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { Thread } from "./thread.aui";

afterEach(cleanup);
const adapter: ChatModelAdapter = { async *run() { yield { content: [] }; } };

function Harness() {
  const runtime = useLocalRuntime(adapter);
  return <AssistantRuntimeProvider runtime={runtime}><Thread components={{ ComposerQueue: () => <button type="button">Send now</button> }} /></AssistantRuntimeProvider>;
}

test("the composer queue keeps room for its buttons' 48px hit areas, so they make no scrollbar over the buttons", () => {
  const view = render(<Harness />);
  const queue = view.container.querySelector('[data-slot="aui_composer-queue"]')!;
  // A 24px button's hit area hangs about 8px past its row; without this room the wrapper scrolls, and an always-visible scrollbar covers Send now and X.
  expect(queue.className).toContain("-my-3");
  expect(queue.className).toContain("py-3");
  expect(queue.className).toContain("overflow-y-auto");
});
