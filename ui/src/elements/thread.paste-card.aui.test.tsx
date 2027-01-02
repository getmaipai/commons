import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { Thread } from "./thread.aui";

afterEach(cleanup);
const idle: ChatModelAdapter = { async *run() { yield { content: [] }; } };
const LONG = Array.from({ length: 25 }, (_, i) => `row ${i}`).join("\n");

function Harness({ card }: { card: boolean }) {
  const runtime = useLocalRuntime(idle);
  return <AssistantRuntimeProvider runtime={runtime}><Thread components={card ? { composerPasteCard: true } : {}} /></AssistantRuntimeProvider>;
}
const paste = (box: Element, text: string) => fireEvent.paste(box, { clipboardData: { files: [], getData: () => text } });

describe("long paste", () => {
  test("becomes a card when the host asks for it; short text does not", async () => {
    const view = render(<Harness card />);
    const box = view.container.querySelector("textarea")!;
    paste(box, "short");
    expect(view.container.querySelector('[data-slot="pasted-text-card"]')).toBeNull();
    paste(box, LONG);
    await waitFor(() => expect(view.container.querySelector('[data-slot="pasted-text-card"]')?.textContent).toContain("25 lines"));
  });
  test("stays text without the option", () => {
    const view = render(<Harness card={false} />);
    paste(view.container.querySelector("textarea")!, LONG);
    expect(view.container.querySelector('[data-slot="pasted-text-card"]')).toBeNull();
  });
});
