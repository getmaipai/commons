import { afterEach, describe, expect, test } from "bun:test";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AssistantRuntimeProvider, ComposerPrimitive, useLocalRuntime, unstable_defaultDirectiveFormatter, type ChatModelAdapter } from "@assistant-ui/react";
import { ComposerMentions } from "./composer-mentions.aui";

afterEach(cleanup);

const chat: ChatModelAdapter = { async *run() { yield { content: [] }; } };
const FileGlyph = ({ className }: { className?: string }) => <svg data-testid="file-glyph" className={className} />;

function Harness() {
  const runtime = useLocalRuntime(chat);
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <ComposerPrimitive.Root>
        <ComposerPrimitive.Unstable_TriggerPopoverRoot>
          <ComposerPrimitive.Input aria-label="box" />
          <ComposerMentions items={[{ id: "garden/check.sh", type: "file", label: "check.sh", description: "garden" }]} formatter={unstable_defaultDirectiveFormatter} fallbackIcon={FileGlyph} heading="Files in garden" width="fill" />
        </ComposerPrimitive.Unstable_TriggerPopoverRoot>
      </ComposerPrimitive.Root>
    </AssistantRuntimeProvider>
  );
}

describe("ComposerMentions", () => {
  test("draws no heading while the list is closed", () => {
    const view = render(<Harness />);
    expect(view.container.querySelector("[data-slot='composer-trigger-popover-heading']")).toBeNull();
  });

  test("passes the heading, the width and the item icon through to the list", async () => {
    const view = render(<Harness />);
    const box = view.getByLabelText("box") as HTMLTextAreaElement;
    act(() => { fireEvent.change(box, { target: { value: "@" } }); box.setSelectionRange(1, 1); fireEvent.select(box); });
    const popover = await waitFor(() => {
      const el = view.container.querySelector("[data-slot='composer-trigger-popover']");
      if (!el) throw new Error("not open");
      return el as HTMLElement;
    });
    expect(popover.getAttribute("data-width")).toBe("fill");
    await waitFor(() => expect(popover.querySelector("[data-slot='composer-trigger-popover-heading']")?.textContent).toBe("Files in garden"));
    await waitFor(() => expect(view.getAllByTestId("file-glyph").length).toBeGreaterThan(0));
  });
});
