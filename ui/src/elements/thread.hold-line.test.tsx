import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render, waitFor } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { Thread } from "./thread.aui";

afterEach(cleanup);
const adapter: ChatModelAdapter = { async *run() { yield { content: [{ type: "text", text: "hi" }] }; } };
const Line = () => <span>Codex is out of usage</span>;

function Harness({ hold }: { hold: boolean }) {
  const runtime = useLocalRuntime(adapter);
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <Thread components={{ sendHeld: hold, ...(hold ? { ComposerHoldLine: Line } : {}) }} />
    </AssistantRuntimeProvider>
  );
}

describe("ComposerHoldLine (PREP-49)", () => {
  test("says one line under the composer box while Send is held", async () => {
    const view = render(<Harness hold />);
    await waitFor(() => expect(view.getByText("Codex is out of usage")).toBeTruthy());
    const line = view.container.querySelector('[data-slot="aui_composer-hold"]')!;
    const box = view.container.querySelector(".aui-composer-root")!;
    expect(box.lastElementChild).toBe(line);
    expect((view.container.querySelector('[aria-label="Send message"]') as HTMLButtonElement).disabled).toBe(true);
  });
  test("draws nothing without one", async () => {
    const view = render(<Harness hold={false} />);
    await waitFor(() => expect(view.container.querySelector(".aui-composer-root")).toBeTruthy());
    expect(view.container.querySelector('[data-slot="aui_composer-hold"]')).toBeNull();
  });
});
