import { afterEach, beforeAll, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { Thread } from "./thread.aui";
import { CodeView } from "./code-view";

afterEach(cleanup);
beforeAll(async () => { await import("@assistant-ui/react-streamdown"); });

describe("file references", () => {
  test("inline code the host can open is a button; other code stays code", async () => {
    const opened: string[] = [];
    const adapter: ChatModelAdapter = { async *run() { yield { content: [{ type: "text", text: "See `src/a.ts:12` and `npm test`." }] }; } };
    const fileRef = (text: string) => (text.startsWith("src/") ? () => { opened.push(text); } : undefined);
    function Harness() {
      const runtime = useLocalRuntime(adapter);
      return <AssistantRuntimeProvider runtime={runtime}><Thread components={{ markdown: { fileRef } }} /></AssistantRuntimeProvider>;
    }
    const { container, getByRole } = render(<Harness />);
    fireEvent.change(getByRole("textbox", { name: "Message input" }), { target: { value: "hi" } });
    fireEvent.click(getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(container.querySelectorAll('[data-slot="markdown-file-ref"]')).toHaveLength(1), { timeout: 4000 });
    fireEvent.click(container.querySelector('[data-slot="markdown-file-ref"]')!);
    expect(opened).toEqual(["src/a.ts:12"]);
    expect(container.textContent).toContain("npm test");
  });

  test("a target line is marked; a line outside the file marks nothing", () => {
    const { container, rerender } = render(<CodeView code={"a\nb\nc"} targetLine={2} />);
    expect(container.querySelector('[data-slot="code-view-target"]')?.textContent).toBe("2");
    rerender(<CodeView code={"a\nb\nc"} targetLine={9} />);
    expect(container.querySelector('[data-slot="code-view-target"]')).toBeNull();
  });
});
