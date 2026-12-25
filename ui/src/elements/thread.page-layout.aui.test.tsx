import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { Thread, type ThreadComponents } from "./thread.aui";
import { Textarea } from "../ui/textarea";

afterEach(cleanup);

const adapter: ChatModelAdapter = {
  async *run() {
    yield { content: [] };
  },
};

function Harness({ components }: { components?: ThreadComponents }) {
  const runtime = useLocalRuntime(adapter);
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <Thread components={components} />
    </AssistantRuntimeProvider>
  );
}

// PROJECTS-KIT-01: the page layout a project page uses.
describe("Thread page layout", () => {
  test("defaults are unchanged: centred, 'Send a message...', suggestions slot not replaced", () => {
    const view = render(<Harness />);
    expect(view.getByRole("textbox", { name: "Message input" }).getAttribute("placeholder")).toBe("Send a message...");
    expect(view.container.querySelector("[data-testid=below]")).toBeNull();
    expect(view.container.querySelector(".justify-center")).not.toBeNull();
  });

  test("composerPlaceholder, BelowComposer and emptyLayout top", () => {
    const view = render(
      <Harness components={{ composerPlaceholder: "New chat in Garden", BelowComposer: () => <div data-testid="below">tabs</div>, emptyLayout: "top", Welcome: () => <h2>Garden</h2> }} />,
    );
    expect(view.getByRole("textbox", { name: "Message input" }).getAttribute("placeholder")).toBe("New chat in Garden");
    expect(view.getByTestId("below").textContent).toBe("tabs");
    expect(view.getByText("Garden")).not.toBeNull();
    expect(view.container.querySelector("[data-slot=aui_thread-viewport] > div.justify-center")).toBeNull();
  });
});

describe("Textarea showCount", () => {
  test("off by default: no counter", () => {
    const view = render(<Textarea value="abc" maxLength={10} onChange={() => {}} />);
    expect(view.container.querySelector("[data-slot=textarea-count]")).toBeNull();
  });
  test("on: shows length over maxLength", () => {
    const view = render(<Textarea showCount value="abc" maxLength={1500} onChange={() => {}} />);
    expect(view.container.querySelector("[data-slot=textarea-count]")?.textContent).toBe("3/1500");
  });
});

describe("Thread column gutter with the conversation map", () => {
  const column = (view: ReturnType<typeof render>) =>
    view.container.querySelector<HTMLElement>("[data-slot=aui_thread-viewport] > div")!;

  test("without ThreadViewportExtra the column keeps px-4", () => {
    const view = render(<Harness />);
    expect(column(view).className).toContain("px-4");
    expect(column(view).className).not.toContain("px-11");
    expect(column(view).className).not.toContain("md:px-11");
  });

  test("with ThreadViewportExtra the column is px-4 on small widths and md:px-11 from md so the tick rail clears Send", () => {
    const view = render(<Harness components={{ ThreadViewportExtra: () => <div data-testid="rail" /> }} />);
    const classes = column(view).className.split(/\s+/);
    expect(classes).toContain("px-4");
    expect(classes).toContain("md:px-11");
    expect(classes).not.toContain("px-11");
  });
});
