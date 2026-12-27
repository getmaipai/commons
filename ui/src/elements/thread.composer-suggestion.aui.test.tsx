import { afterEach, describe, expect, setDefaultTimeout, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AssistantRuntimeProvider, useExternalStoreRuntime, type DictationAdapter, type ThreadMessageLike } from "@assistant-ui/react";
import { Thread } from "./thread.aui";
import { StatusFooter } from "./status-footer";
import { spokenWordAt } from "./read-aloud";

afterEach(cleanup);

const SUGGESTION = "What about the weekend?";
const messages: ThreadMessageLike[] = [{ role: "user", content: "hi" }, { role: "assistant", content: "hello" }];

function Harness({ sent, on = true, dictation }: { sent: string[]; on?: boolean | "only"; dictation?: DictationAdapter }) {
  const runtime = useExternalStoreRuntime<ThreadMessageLike>({
    messages, convertMessage: (m) => m, suggestions: [{ prompt: SUGGESTION }],
    onNew: async (m) => { sent.push(m.content[0]?.type === "text" ? m.content[0].text : ""); },
    ...(dictation ? { adapters: { dictation } } : {}),
  });
  return <AssistantRuntimeProvider runtime={runtime}><Thread components={{ composerSuggestion: on, dictationNote: "Turned into text at home." }} /></AssistantRuntimeProvider>;
}
const field = (view: ReturnType<typeof render>) => view.getByRole("textbox", { name: "Message input" }) as HTMLTextAreaElement;

function fakeDictation(): DictationAdapter {
  return { listen: () => {
    const speech: ((r: { transcript: string; isFinal?: boolean }) => void)[] = [];
    return {
      status: { type: "running" },
      stop: async () => { speech.forEach((cb) => cb({ transcript: "spoken words", isFinal: true })); },
      cancel: () => {}, onSpeechStart: () => () => {}, onSpeechEnd: () => () => {},
      onSpeech: (cb) => { speech.push(cb); return () => {}; },
    };
  } };
}

describe("composer suggestion", () => {
  test("shows greyed, Right Arrow accepts it, typing dismisses it", async () => {
    const view = render(<Harness sent={[]} />);
    await waitFor(() => expect(field(view).placeholder).toBe(SUGGESTION));
    fireEvent.keyDown(field(view), { key: "ArrowRight" });
    await waitFor(() => expect(field(view).value).toBe(SUGGESTION));
    fireEvent.change(field(view), { target: { value: "" } });
    await waitFor(() => expect(field(view).placeholder).not.toBe(SUGGESTION));
  });
  test("\"only\" draws no follow-up chips", async () => {
    const view = render(<Harness sent={[]} on="only" />);
    await waitFor(() => expect(field(view).placeholder).toBe(SUGGESTION));
    expect(view.queryByRole("button", { name: SUGGESTION })).toBeNull();
  });
  test("off by default", () => {
    const view = render(<Harness sent={[]} on={false} />);
    expect(field(view).placeholder).not.toBe(SUGGESTION);
  });
});

describe("dictation cancel and send", () => {
  setDefaultTimeout(30000);
  test("cancel puts the earlier words back", async () => {
    const view = render(<Harness sent={[]} dictation={fakeDictation()} />);
    fireEvent.change(field(view), { target: { value: "kept" } });
    fireEvent.click(view.getByRole("button", { name: "Start voice input" }));
    await waitFor(() => expect(view.getByText("Turned into text at home.")).toBeDefined());
    fireEvent.click(view.getByRole("button", { name: "Cancel dictation" }));
    await waitFor(() => expect(view.queryByRole("button", { name: "Cancel dictation" })).toBeNull());
    
    await waitFor(() => expect(field(view).value).toBe("kept"), { timeout: 500 });
  });
  test("send stops first, then sends the words", async () => {
    const sent: string[] = [];
    const view = render(<Harness sent={sent} dictation={fakeDictation()} />);
    fireEvent.click(view.getByRole("button", { name: "Start voice input" }));
    fireEvent.click(await view.findByRole("button", { name: "Send dictation" }));
    await waitFor(() => expect(sent).toEqual(["spoken words"]));
  });
});

test("status footer draws a leading control first", () => {
  const view = render(<StatusFooter leading={<button type="button">Picker</button>} repo="bramble" />);
  expect(view.container.querySelector("[data-slot=status-footer]")!.firstElementChild!.textContent).toBe("Picker");
});

test("the spoken word follows the share of letters played", () => {
  expect(spokenWordAt(["aa", "bbbbbb", "cc"], 0)).toBe(0);
  expect(spokenWordAt(["aa", "bbbbbb", "cc"], 0.5)).toBe(1);
  expect(spokenWordAt(["aa", "bbbbbb", "cc"], 1)).toBe(2);
});
