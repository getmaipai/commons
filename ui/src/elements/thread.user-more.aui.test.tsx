import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AssistantRuntimeProvider, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { ActionBarMorePrimitive } from "@assistant-ui/react";
import { Thread } from "./thread.aui";

afterEach(cleanup);

const adapter: ChatModelAdapter = { async *run() { yield { content: [] }; } };
const MESSAGES = [
  { id: "u1", role: "user" as const, content: [{ type: "text" as const, text: "my question" }], createdAt: new Date("2026-10-05T09:00:00Z") },
];

function Harness({ components }: { components?: React.ComponentProps<typeof Thread>["components"] }) {
  const runtime = useLocalRuntime(adapter, { initialMessages: MESSAGES });
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <Thread components={components} />
    </AssistantRuntimeProvider>
  );
}

const userBar = () => document.querySelector(".aui-user-action-bar-root") as HTMLElement;

describe("Thread UserMoreItems", () => {
  test("absent: the user action bar has no More menu", async () => {
    const { findByText } = render(<Harness />);
    await findByText("my question");
    expect(userBar().querySelector("button[aria-haspopup='menu']")).toBeNull();
  });

  test("set: a More menu in the user action bar shows the host's items", async () => {
    function Items() {
      return <ActionBarMorePrimitive.Item data-testid="user-item">Pin this</ActionBarMorePrimitive.Item>;
    }
    const { findByText, findByTestId } = render(<Harness components={{ UserMoreItems: Items }} />);
    await findByText("my question");
    const trigger = userBar().querySelector("button[aria-haspopup='menu']") as HTMLElement;
    expect(trigger).toBeTruthy();
    fireEvent.pointerDown(trigger, { button: 0, ctrlKey: false });
    const item = await findByTestId("user-item");
    expect(item.textContent).toBe("Pin this");
  });
});
