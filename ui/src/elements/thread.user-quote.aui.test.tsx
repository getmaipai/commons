import { afterEach, expect, test } from "bun:test";
import { cleanup, render, waitFor } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { Thread } from "./thread.aui";

afterEach(cleanup);
const idle: ChatModelAdapter = { async *run() { yield { content: [] }; } };

function Harness() {
  const runtime = useLocalRuntime(idle, { initialMessages: [{ role: "user", content: [{ type: "text", text: "why?" }], metadata: { custom: { quote: { text: "the quoted words", messageId: "a1" } } } }] });
  return <AssistantRuntimeProvider runtime={runtime}><Thread /></AssistantRuntimeProvider>;
}

test("a sent message that quoted something shows the quote above its words", async () => {
  const view = render(<Harness />);
  await waitFor(() => expect(view.container.querySelector('[data-slot="aui_user-message-quote"]')?.textContent).toContain("the quoted words"));
});
