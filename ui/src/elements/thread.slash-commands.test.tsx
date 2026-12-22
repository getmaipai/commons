import { afterEach, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AssistantRuntimeProvider, useAuiState, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { Thread, type ThreadSlashCommand } from "./thread.aui";

afterEach(cleanup);

const sent: string[] = [];
const chat: ChatModelAdapter = {
  async *run({ messages }) {
    sent.push(messages.at(-1)?.content.map((part) => part.type === "text" ? part.text : "").join("") ?? "");
    yield { content: [] };
  },
};

function Text() {
  return <output data-testid="composer-text">{useAuiState((s) => s.composer.text)}</output>;
}

function Harness({ slashCommands }: { slashCommands?: ThreadSlashCommand[] }) {
  const runtime = useLocalRuntime(chat);
  return <AssistantRuntimeProvider runtime={runtime}><Thread autoFocus={false} slashCommands={slashCommands} /><Text /></AssistantRuntimeProvider>;
}

function type(input: HTMLElement, value: string) {
  const field = input as HTMLTextAreaElement;
  fireEvent.change(field, { target: { value, selectionStart: value.length, selectionEnd: value.length } });
  field.setSelectionRange(value.length, value.length);
  fireEvent.select(field);
  fireEvent.keyUp(field);
}

test("Thread slash commands render labels and descriptions, execute by keyboard and click without sending or retaining the trigger text", async () => {
  let executions = 0;
  const execute = () => { executions += 1; };
  const commands = [{ id: "summarize", label: "Summarize", description: "Summarize this thread", execute }, { id: "explain", label: "Explain", description: "Explain the selected code", execute }];
  const view = render(<Harness slashCommands={commands} />);
  const input = view.getByRole("textbox", { name: "Message input" });
  type(input, "/");
  const item = await waitFor(() => view.getByRole("option", { name: /Summarize.*Summarize this thread/ }));
  expect(view.getByText("Explain")).toBeTruthy();
  expect(view.getByText("Explain the selected code")).toBeTruthy();
  fireEvent.keyDown(input, { key: "Enter" });
  await waitFor(() => expect(executions).toBe(1));
  expect(sent).toEqual([]);
  expect(view.getByTestId("composer-text").textContent).toBe("");
  type(input, "/ex");
  const explain = await waitFor(() => view.getByText("Explain the selected code"));
  fireEvent.click(explain);
  await waitFor(() => expect(executions).toBe(2));
  expect(sent).toEqual([]);
  expect(view.getByTestId("composer-text").textContent).toBe("");
  expect(item.getAttribute("role")).toBe("option");
});

test("without commands no popover appears, and an unknown slash word sends as ordinary text", async () => {
  sent.length = 0;
  const view = render(<Harness />);
  const input = view.getByRole("textbox", { name: "Message input" });
  type(input, "/unknown");
  expect(view.container.querySelector("[data-slot='composer-trigger-popover']")).toBeNull();
  fireEvent.click(view.getByRole("button", { name: "Send message" }));
  await waitFor(() => expect(sent).toEqual(["/unknown"]));
});
