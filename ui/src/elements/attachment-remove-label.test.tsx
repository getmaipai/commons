import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AssistantRuntimeProvider, ComposerPrimitive, SimpleTextAttachmentAdapter, useAui, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { ComposerAttachments } from "./attachment.aui";

afterEach(cleanup);

const idle: ChatModelAdapter = { async *run() { yield { content: [] }; } };

function Harness({ removeLabel }: { removeLabel?: (name: string) => string }) {
  const runtime = useLocalRuntime(idle, { adapters: { attachments: new SimpleTextAttachmentAdapter() } });
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ComposerPrimitive.Root>
        <Add />
        <ComposerAttachments {...(removeLabel ? { removeLabel } : {})} />
      </ComposerPrimitive.Root>
    </AssistantRuntimeProvider>
  );
}
function Add() {
  const aui = useAui();
  return <button type="button" onClick={() => void aui.composer().addAttachment(new File(["hello"], "notes.txt", { type: "text/plain" }))}>add</button>;
}

describe("composer attachment remove label", () => {
  test("names the file by default", async () => {
    const view = render(<Harness />);
    fireEvent.click(view.getByText("add"));
    await waitFor(() => expect(view.container.querySelector(".aui-attachment-tile-remove")).toBeTruthy());
    expect(view.container.querySelector(".aui-attachment-tile-remove")!.getAttribute("aria-label") ?? view.container.querySelector(".aui-attachment-tile-remove")!.textContent).toContain("Remove notes.txt");
  });
  test("removeLabel overrides it", async () => {
    const view = render(<Harness removeLabel={(name) => `Drop ${name}`} />);
    fireEvent.click(view.getByText("add"));
    await waitFor(() => expect(view.container.querySelector(".aui-attachment-tile-remove")).toBeTruthy());
    const el = view.container.querySelector(".aui-attachment-tile-remove")!;
    expect((el.getAttribute("aria-label") ?? "") + el.textContent).toContain("Drop notes.txt");
  });
});
