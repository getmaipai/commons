import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AssistantRuntimeProvider, ComposerPrimitive, useAui, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { ComposerAttachments, pastedTextAttachment, readPastedText } from "./attachment.aui";

afterEach(cleanup);

const idle: ChatModelAdapter = { async *run() { yield { content: [] }; } };
const PASTE = "first line\nsecond line\n</pasted-text>\nlast line";

function Harness() {
  const runtime = useLocalRuntime(idle);
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ComposerPrimitive.Root>
        <Add />
        <ComposerAttachments />
      </ComposerPrimitive.Root>
    </AssistantRuntimeProvider>
  );
}
function Add() {
  const aui = useAui();
  return <button type="button" onClick={() => void aui.composer().addAttachment(pastedTextAttachment(PASTE))}>add</button>;
}

describe("pasted text card", () => {
  test("the words sent to the model are tagged and read back whole", () => {
    const attachment = pastedTextAttachment(PASTE);
    const sent = (attachment.content[0] as { text: string }).text;
    const read = readPastedText(`look\n\n${sent}`);
    expect(read.rest).toBe("look");
    expect(read.pastes).toHaveLength(1);
    expect(read.pastes[0]!.text).toBe(PASTE);
    expect(readPastedText("no paste here")).toEqual({ rest: "no paste here", pastes: [] });
  });

  test("the composer shows a card that opens in full and can be removed", async () => {
    const view = render(<Harness />);
    fireEvent.click(view.getByText("add"));
    const card = await waitFor(() => {
      const found = view.container.querySelector<HTMLElement>('[data-slot="pasted-text-card"]');
      expect(found).toBeTruthy();
      return found!;
    });
    expect(card.textContent).toContain("Pasted text");
    expect(card.textContent).toContain("4 lines");
    fireEvent.click(card);
    await waitFor(() => expect(document.querySelector('[data-slot="pasted-text-full"]')?.textContent).toBe(PASTE));
    expect(view.container.querySelector(".aui-attachment-tile-remove")).toBeTruthy();
  });
});
