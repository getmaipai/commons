import { afterEach, describe, expect, test } from "bun:test";
import { useState } from "react";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { AssistantRuntimeProvider, MessagePrimitive, useAuiState, useLocalRuntime, type ChatModelAdapter } from "@assistant-ui/react";
import { ComposerInputField, TalkPill, Thread, type ThreadViewportOptions } from "./thread.aui";
import { DraftRestore } from "./draft-restore";
import { DraftRestoreComposerShowcase } from "./DraftRestoreComposerShowcase";
import type { CompanionClips } from "./companion-avatar-machine";

afterEach(cleanup);

const speakerMessages = (speakers: Array<{ companion_id: string; name: string; via?: string }>) => speakers.map((speaker) => ({ role: "assistant" as const, content: [{ type: "text" as const, text: "Hello" }], metadata: { custom: { answered_by: speaker } } }));
function SpeakerHarness({ speakers, enabled = true, changesOnly }: { speakers: Array<{ companion_id: string; name: string; via?: string }>; enabled?: boolean; changesOnly?: boolean }) {
  const runtime = useLocalRuntime(adapter, { initialMessages: speakerMessages(speakers) });
  return <AssistantRuntimeProvider runtime={runtime}><Thread components={enabled ? { speakerMarker: { joinedLabel: (name) => `${name} joined for one question`, changesOnly } } : undefined} /></AssistantRuntimeProvider>;
}

describe("Thread speaker marker", () => {
  test("marks the first assistant message", () => {
    render(<SpeakerHarness speakers={[{ companion_id: "a", name: "Ari" }]} />);
    expect(document.querySelectorAll('[data-slot="aui_speaker-marker"]')).toHaveLength(1);
  });
  test("does not mark a repeated speaker", () => {
    render(<SpeakerHarness speakers={[{ companion_id: "a", name: "Ari" }, { companion_id: "a", name: "Ari" }]} />);
    expect(document.querySelectorAll('[data-slot="aui_speaker-marker"]')).toHaveLength(1);
  });
  test("marks a speaker change", () => {
    render(<SpeakerHarness speakers={[{ companion_id: "a", name: "Ari" }, { companion_id: "b", name: "Bo" }]} />);
    expect(document.querySelectorAll('[data-slot="aui_speaker-marker"]')).toHaveLength(2);
  });
  test("shows the joined copy for a mention", () => {
    const { getByText } = render(<SpeakerHarness speakers={[{ companion_id: "a", name: "Ari", via: "mention" }]} />);
    expect(getByText("Ari joined for one question")).toBeTruthy();
  });
  test("does nothing when the prop is absent", () => {
    render(<SpeakerHarness speakers={[{ companion_id: "a", name: "Ari" }]} enabled={false} />);
    expect(document.querySelector('[data-slot="aui_speaker-marker"]')).toBeNull();
  });
});

describe("Thread speaker marker, changes only", () => {
  const marks = () => document.querySelectorAll('[data-slot="aui_speaker-marker"]');
  const show = (speakers: Array<{ companion_id: string; name: string; via?: string }>) => render(<SpeakerHarness speakers={speakers} changesOnly />);
  test("leaves a one-speaker thread unmarked", () => {
    show([{ companion_id: "a", name: "Ari" }, { companion_id: "a", name: "Ari" }]);
    expect(marks()).toHaveLength(0);
  });
  test("marks only the reply where the speaker changes", () => {
    show([{ companion_id: "a", name: "Ari" }, { companion_id: "b", name: "Bo" }, { companion_id: "b", name: "Bo" }]);
    expect(marks()).toHaveLength(1);
  });
  test("still marks a mention", () => {
    show([{ companion_id: "a", name: "Ari", via: "mention" }]);
    expect(marks()).toHaveLength(1);
  });
});

const faceClips: CompanionClips = { idle: { h264: "idle.mp4", av1: "idle.av1.mp4", still: "idle.png", loop: true }, thinking: { h264: "thinking.mp4", av1: "thinking.av1.mp4", still: "thinking.png", loop: true }, speaking: { h264: "speaking.mp4", av1: "speaking.av1.mp4", still: "speaking.png", loop: true } };
const restoreAvatarEnvironment = () => {
  const oldMatch = window.matchMedia;
  const oldPlay = HTMLMediaElement.prototype.play;
  const oldCanPlay = HTMLMediaElement.prototype.canPlayType;
  const oldContext = HTMLCanvasElement.prototype.getContext;
  const oldObserver = globalThis.IntersectionObserver;
  window.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  HTMLMediaElement.prototype.play = (() => Promise.resolve()) as typeof HTMLMediaElement.prototype.play;
  Object.defineProperty(HTMLMediaElement.prototype, "canPlayType", { configurable: true, value: () => "probably" });
  HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: (_target, key) => key === "getShaderParameter" || key === "getProgramParameter" ? () => true : () => ({}) })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  globalThis.IntersectionObserver = class { constructor(private callback: IntersectionObserverCallback) {} observe(target: Element) { this.callback([{ isIntersecting: true, target } as IntersectionObserverEntry], this as unknown as IntersectionObserver); } disconnect() {} } as unknown as typeof IntersectionObserver;
  return () => { window.matchMedia = oldMatch; HTMLMediaElement.prototype.play = oldPlay; Object.defineProperty(HTMLMediaElement.prototype, "canPlayType", { configurable: true, value: oldCanPlay }); HTMLCanvasElement.prototype.getContext = oldContext; globalThis.IntersectionObserver = oldObserver; };
};
// A data URI never needs the network, so the image does not raise an error event in the test DOM.
const PORTRAIT_URL = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
function ReplyFaceHarness({ speakers, speakingMessageId, reduceMotion = false, withClips = true, portrait = PORTRAIT_URL, running = false }: { speakers: Array<{ companion_id: string; name: string; via?: string }>; speakingMessageId?: string; reduceMotion?: boolean; withClips?: boolean; portrait?: string | null; running?: boolean }) {
  const messages = speakerMessages(speakers).map((message, index) => ({ ...message, id: `reply-${index}`, ...(running && index === speakers.length - 1 ? { status: { type: "running" as const } } : {}) }));
  const runtime = useLocalRuntime(adapter, { initialMessages: messages });
  window.matchMedia = (() => ({ matches: reduceMotion, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
  return <AssistantRuntimeProvider runtime={runtime}><Thread components={{ replyFace: { portrait: () => portrait ?? undefined, clips: () => withClips ? faceClips : undefined, speakingMessageId, joinedLabel: (name) => `${name} joined for one question` } }} autoFocus={false} /></AssistantRuntimeProvider>;
}

describe("Thread replyFace", () => {
  test("history replies show portrait and name without a video", () => {
    render(<ReplyFaceHarness speakers={[{ companion_id: "a", name: "Ari" }]} />);
    expect(document.querySelector('[data-slot="aui_reply-face-row"] img')?.getAttribute("src")).toBe(PORTRAIT_URL);
    expect(document.body.textContent).toContain("Ari");
    expect(document.querySelector('[data-slot="aui_reply-face-row"] video')).toBeNull();
  });
  test("divides only on speaker changes and adds joined copy for mentions", () => {
    const { getByText } = render(<ReplyFaceHarness speakers={[{ companion_id: "a", name: "Ari" }, { companion_id: "a", name: "Ari" }, { companion_id: "b", name: "Bo" }, { companion_id: "b", name: "Bo", via: "mention" }]} />);
    expect(document.querySelectorAll('[data-slot="aui_reply-face-divider"]')).toHaveLength(3);
    expect(getByText("Bo joined for one question")).toBeTruthy();
  });
  test("falls back to the seeded face when no portrait is supplied", () => {
    render(<ReplyFaceHarness speakers={[{ companion_id: "a", name: "Ari" }]} portrait={null} />);
    // The seeded illustrated face is the kit Avatar primitive; its own image may be swapped for its letter by an earlier test's image stub, so assert the slot, not the picture.
    const row = document.querySelector('[data-slot="aui_reply-face-row"]')!;
    expect(row.querySelector('[data-slot="avatar"]')).toBeTruthy();
    expect(row.querySelector(`img[src="${PORTRAIT_URL}"]`)).toBeNull();
  });
  test("falls back to the seeded face when the portrait errors", () => {
    render(<ReplyFaceHarness speakers={[{ companion_id: "a", name: "Ari" }]} portrait={PORTRAIT_URL} />);
    const row = document.querySelector('[data-slot="aui_reply-face-row"]')!;
    fireEvent.error(row.querySelector(`img[src="${PORTRAIT_URL}"]`)!);
    expect(row.querySelector(`img[src="${PORTRAIT_URL}"]`)).toBeNull();
    expect(row.querySelector('[data-slot="avatar"]')).toBeTruthy();
  });
  test("running reply animates as thinking and speaking only for the selected message", async () => {
    const restore = restoreAvatarEnvironment();
    const view = render(<ReplyFaceHarness speakers={[{ companion_id: "a", name: "Ari" }]} running />);
    await waitFor(() => expect(document.querySelector('[data-slot="aui_reply-face-row"] video')?.getAttribute("src")).toBeTruthy());
    fireEvent.ended(document.querySelector('[data-slot="aui_reply-face-row"] video')!);
    await waitFor(() => expect(document.querySelector('[data-slot="aui_reply-face-row"] video')?.getAttribute("src")).toBe("thinking.av1.mp4"));
    expect(document.querySelector('[data-slot="aui_reply-face-row"] img')).toBeNull();
    view.unmount();
    const speaking = render(<ReplyFaceHarness speakers={[{ companion_id: "a", name: "Ari" }]} running speakingMessageId="reply-0" />);
    await waitFor(() => expect(speaking.container.querySelector('[data-slot="aui_reply-face-row"] video')?.getAttribute("src")).toBeTruthy());
    fireEvent.ended(speaking.container.querySelector('[data-slot="aui_reply-face-row"] video')!);
    await waitFor(() => expect(speaking.container.querySelector('[data-slot="aui_reply-face-row"] video')?.getAttribute("src")).toBe("speaking.av1.mp4"));
    restore();
  });
  test("reduced motion and missing clips render the still portrait", () => {
    const reduced = render(<ReplyFaceHarness speakers={[{ companion_id: "a", name: "Ari" }]} running reduceMotion />);
    expect(document.querySelector('[data-slot="aui_reply-face-row"] img')?.getAttribute("src")).toBe(PORTRAIT_URL);
    expect(document.querySelector('[data-slot="aui_reply-face-row"] video')).toBeNull();
    reduced.unmount();
    render(<ReplyFaceHarness speakers={[{ companion_id: "a", name: "Ari" }]} running withClips={false} />);
    expect(document.querySelector('[data-slot="aui_reply-face-row"] img')?.getAttribute("src")).toBe(PORTRAIT_URL);
  });
});

class FakeResizeObserver {
  static instances: FakeResizeObserver[] = [];
  targets: Element[] = [];
  constructor(readonly callback: ResizeObserverCallback) {
    FakeResizeObserver.instances.push(this);
  }
  observe(target: Element) { this.targets.push(target); }
  unobserve() {}
  disconnect() {}
}

// A no-op adapter - these tests exercise the composer's own slot wiring,
// never a real turn.
const adapter: ChatModelAdapter = {
  async *run() {
    yield { content: [] };
  },
};

function Harness({ composerDensity, composerVariant, composerNoticeLayout, composerNoticeReserve, ComposerQueue, ComposerInputOverride, ComposerNotice, MessageError, sendHeld, temporary, viewport, error = false, scrollToBottomOffset, runAdapter, tourId, composerTourId, sendButtonTourId }: { composerDensity?: "compact"; composerVariant?: "pill"; composerNoticeLayout?: "wrap"; composerNoticeReserve?: boolean; ComposerQueue?: React.ComponentType; ComposerInputOverride?: React.ComponentType; ComposerNotice?: React.ComponentType; MessageError?: React.ComponentType; sendHeld?: boolean; temporary?: boolean; viewport?: ThreadViewportOptions; error?: boolean; scrollToBottomOffset?: number; runAdapter?: ChatModelAdapter; tourId?: string; composerTourId?: string; sendButtonTourId?: string }) {
  const runtime = useLocalRuntime(runAdapter ?? (error ? failingAdapter : adapter));
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <Thread components={composerDensity || composerVariant || composerNoticeLayout || composerNoticeReserve || ComposerQueue || ComposerInputOverride || ComposerNotice || MessageError || viewport || sendHeld !== undefined ? { composerDensity, composerVariant, composerNoticeLayout, composerNoticeReserve, ComposerQueue, ComposerInputOverride, ComposerNotice, MessageError, viewport, sendHeld } : undefined} temporary={temporary} scrollToBottomOffset={scrollToBottomOffset} tourId={tourId} composerTourId={composerTourId} sendButtonTourId={sendButtonTourId} />
    </AssistantRuntimeProvider>
  );
}

const failingAdapter: ChatModelAdapter = {
  async *run() {
    throw new Error("test failure");
  },
};

async function sendFailingTurn(getByRole: (role: string, opts: { name: string }) => HTMLElement) {
  fireEvent.change(getByRole("textbox", { name: "Message input" }), { target: { value: "hi" } });
  fireEvent.click(getByRole("button", { name: "Send message" }));
  await waitFor(() => expect(document.querySelector(".aui-message-error-root") || document.querySelector("[data-testid='message-error-slot']")).toBeTruthy());
}

describe("Thread's MessageError slot", () => {
  test("thread, composer and send button render data-tour when tourId is set; render no data-tour attribute otherwise", () => {
    const view = render(<Harness tourId="chat.thread" composerTourId="chat.composer" sendButtonTourId="chat.send" />);
    expect(document.querySelector(".aui-thread-root")?.getAttribute("data-tour")).toBe("chat.thread");
    expect(document.querySelector(".aui-composer-root")?.getAttribute("data-tour")).toBe("chat.composer");
    expect(view.getByRole("button", { name: "Send message" }).getAttribute("data-tour")).toBe("chat.send");
    cleanup();
    const plain = render(<Harness />);
    expect(document.querySelector(".aui-thread-root")?.hasAttribute("data-tour")).toBe(false);
    expect(document.querySelector(".aui-composer-root")?.hasAttribute("data-tour")).toBe(false);
    expect(plain.getByRole("button", { name: "Send message" }).hasAttribute("data-tour")).toBe(false);
  });

  test("a MessageError slot replaces the default error block", async () => {
    function CustomMessageError() {
      return <MessagePrimitive.Error><div data-testid="message-error-slot">Custom failure</div></MessagePrimitive.Error>;
    }
    const { getByRole, getByTestId, queryByText } = render(<Harness MessageError={CustomMessageError} error />);
    await sendFailingTurn(getByRole);
    expect(getByTestId("message-error-slot").textContent).toBe("Custom failure");
    expect(queryByText("test failure")).toBeNull();
    expect(document.querySelector(".aui-message-error-root")).toBeNull();
  });

  test("the default error block still renders with no slot set", async () => {
    const { getByRole, findByText } = render(<Harness error />);
    await sendFailingTurn(getByRole);
    expect(await findByText("test failure")).toBeTruthy();
    expect(document.querySelector(".aui-message-error-root")).toBeTruthy();
  });
});

describe("Thread's ComposerInputOverride slot", () => {
  test("with no override, the built-in composer input renders", () => {
    const { getByRole } = render(<Harness />);
    expect(getByRole("textbox", { name: "Message input" })).toBeTruthy();
  });

  test("with an override, it fully replaces the built-in input - never rendered alongside it", () => {
    function Waveform() {
      return <div data-testid="fake-waveform">bars</div>;
    }
    const { getByTestId, queryByRole } = render(<Harness ComposerInputOverride={Waveform} />);
    expect(getByTestId("fake-waveform")).toBeTruthy();
    expect(queryByRole("textbox", { name: "Message input" })).toBeNull();
  });

  test("lifts DraftRestore above the input row, keeps controls before input, and preserves typing and send", async () => {
    const restored: string[] = [];
    const sent: string[] = [];
    const capturingAdapter: ChatModelAdapter = {
      async *run(input) {
        sent.push(JSON.stringify(input));
        yield { content: [] };
      },
    };
    function Override() {
      return (
        <>
          <DraftRestore
            draft="A very long draft that should stay on one truncated line at phone width"
            savedAt="2 min ago"
            onRestore={() => restored.push("restore")}
            onDiscard={() => restored.push("discard")}
          />
          <ComposerInputField />
        </>
      );
    }
    const { getByRole } = render(<Harness composerDensity="compact" ComposerInputOverride={Override} runAdapter={capturingAdapter} />);
    await waitFor(() => expect(document.querySelector('[data-slot="draft-restore"]')).toBeTruthy());
    const card = document.querySelector('[data-slot="draft-restore"]') as HTMLElement;
    const region = document.querySelector('[data-slot="composer-above-input"]') as HTMLElement;
    const shell = document.querySelector('[data-slot="aui_composer-shell"]') as HTMLElement;
    const input = getByRole("textbox", { name: "Message input" });
    expect(card.parentElement).toBe(region);
    expect(region.parentElement).toBe(shell);
    expect(region.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(card.className).toContain("w-full");
    expect(card.className).toContain("max-w-none");
    expect(card.querySelector("span")?.className).toContain("truncate");
    expect(card.querySelector("span")?.className).toContain("whitespace-nowrap");
    const restore = getByRole("button", { name: "Restore" });
    const dismiss = getByRole("button", { name: "Discard the draft" });
    expect(restore.className).toContain("min-h-12");
    expect(dismiss.className).toContain("size-12");
    expect(restore.compareDocumentPosition(dismiss) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(dismiss.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(restore);
    fireEvent.click(dismiss);
    expect(restored).toEqual(["restore", "discard"]);
    fireEvent.change(input, { target: { value: "typed as before" } });
    expect((input as HTMLTextAreaElement).value).toBe("typed as before");
    fireEvent.click(getByRole("button", { name: "Send message" }));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toContain("typed as before");
  });

  test("the composer showcase uses the phone width", async () => {
    render(<DraftRestoreComposerShowcase />);
    await waitFor(() => expect(document.querySelector('[data-slot="draft-restore"]')).toBeTruthy());
    expect(document.querySelector('[data-slot="draft-restore"]')?.parentElement?.getAttribute("data-slot")).toBe("composer-above-input");
    expect(document.querySelector('[data-density="compact"]')).toBeTruthy();
    expect(Array.from(document.querySelectorAll("div")).some((element) => element.className.includes("w-[360px]"))).toBe(true);
  });
});

describe("Thread's ComposerNotice slot", () => {
  test("renders a one-line muted notice directly beneath the composer shell", () => {
    function Notice() {
      return <span>Lookup unavailable; you can still send your message.</span>;
    }
    const { getByText } = render(<Harness ComposerNotice={Notice} />);
    const slot = getByText("Lookup unavailable; you can still send your message.");
    const wrapper = slot.closest("[data-slot='aui_composer-notice']");
    const shell = document.querySelector("[data-slot='aui_composer-shell']");
    expect(wrapper).toBeTruthy();
    expect(wrapper?.className).toContain("text-muted-foreground");
    expect(wrapper?.className).toContain("truncate");
    expect(shell?.nextElementSibling).toBe(wrapper);
  });

  test("wrap layout opts out of the default truncation while keeping the muted 12px slot", () => {
    function Notice() {
      return <span>Chat is paused. Your message stays here; press Send once it is back. <a href="/repairs">Open Repairs</a></span>;
    }
    render(<Harness ComposerNotice={Notice} composerNoticeLayout="wrap" />);
    const wrapper = document.querySelector("[data-slot='aui_composer-notice']");
    expect(wrapper?.textContent).toContain("Open Repairs");
    expect(wrapper).toBeTruthy();
    expect(wrapper?.className).toContain("text-muted-foreground");
    expect(wrapper?.className).toContain("text-xs");
    expect(wrapper?.className).toContain("whitespace-normal");
    expect(wrapper?.className).not.toContain("truncate");
  });

  test("renders nothing when unset", () => {
    render(<Harness />);
    expect(document.querySelector("[data-slot='aui_composer-notice']")).toBeNull();
  });

  test("composerNoticeReserve keeps a fixed one-line slot, empty or filled, truncating", () => {
    function Empty() {
      return null;
    }
    const { unmount } = render(<Harness ComposerNotice={Empty} composerNoticeReserve />);
    const empty = document.querySelector("[data-slot='aui_composer-notice']");
    expect(empty?.className).toContain("h-6");
    expect(empty?.className).toContain("truncate");
    unmount();
    function Filled() {
      return <span>Chat is paused.</span>;
    }
    render(<Harness ComposerNotice={Filled} composerNoticeReserve />);
    const filled = document.querySelector("[data-slot='aui_composer-notice']");
    expect(filled?.className).toContain("h-6");
    expect(filled?.className).toContain("truncate");
    expect(filled?.className).not.toContain("whitespace-normal");
  });

  test("composerNoticeReserve with wrap layout keeps a 24px minimum but shows the whole notice", () => {
    function Filled() {
      return <span>Chat is simpler while a big job runs. Answers are shorter and some extras may be paused.</span>;
    }
    render(<Harness ComposerNotice={Filled} composerNoticeReserve composerNoticeLayout="wrap" />);
    const wrapper = document.querySelector("[data-slot='aui_composer-notice']");
    expect(wrapper?.className).toContain("min-h-6");
    expect(wrapper?.className).toContain("whitespace-normal");
    expect(wrapper?.className).not.toContain("truncate");
    expect(wrapper?.className?.split(" ")).not.toContain("h-6");
  });

  test("composerNoticeReserve draws the empty slot even with no ComposerNotice component", () => {
    render(<Harness composerNoticeReserve />);
    const slot = document.querySelector("[data-slot='aui_composer-notice']");
    expect(slot).toBeTruthy();
    expect(slot?.className).toContain("h-6");
  });

  test("without composerNoticeReserve the slot has no fixed height", () => {
    function Filled() {
      return <span>Chat is paused.</span>;
    }
    render(<Harness ComposerNotice={Filled} />);
    expect(document.querySelector("[data-slot='aui_composer-notice']")?.className).not.toContain("h-6");
  });
});

describe("Thread's sendHeld option", () => {
  function countingAdapter() {
    const calls: number[] = [];
    const runAdapter: ChatModelAdapter = {
      async *run() {
        calls.push(1);
        yield { content: [] };
      },
    };
    return { calls, runAdapter };
  }

  test("while held, a person can still type but Send is disabled and Enter sends nothing", async () => {
    const { calls, runAdapter } = countingAdapter();
    const { getByRole } = render(<Harness sendHeld runAdapter={runAdapter} />);
    const input = getByRole("textbox", { name: "Message input" }) as HTMLTextAreaElement;
    expect(input.disabled).toBe(false);
    fireEvent.change(input, { target: { value: "hello" } });
    expect(input.value).toBe("hello");
    const send = getByRole("button", { name: "Send message" }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    fireEvent.click(send);
    fireEvent.keyDown(input, { key: "Enter" });
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(calls.length).toBe(0);
    expect(input.value).toBe("hello");
  });

  test("not held, the same text sends", async () => {
    const { calls, runAdapter } = countingAdapter();
    const { getByRole } = render(<Harness sendHeld={false} runAdapter={runAdapter} />);
    fireEvent.change(getByRole("textbox", { name: "Message input" }), { target: { value: "hello" } });
    const send = getByRole("button", { name: "Send message" }) as HTMLButtonElement;
    expect(send.disabled).toBe(false);
    fireEvent.click(send);
    await waitFor(() => expect(calls.length).toBe(1));
  });
});

// Screen finding: typing the first character into a new chat shifted
// the whole welcome block (heading and composer both) down by 8px.
// Root cause: the suggestions row used to unmount the instant the
// composer stopped being empty, removing its own `gap-4` unit from the
// vertically-centered welcome block, so the whole block re-centered
// and dropped. happy-dom computes no real layout (this file's own
// established reason a pixel claim always lives in a real headless
// Playwright capture instead), so this proves only the DOM-structure
// half of the fix - the row staying mounted, only its visibility
// toggling - which is what the real headless pixel check depends on.
describe("Thread's new-chat suggestions row", () => {
  test("stays mounted once the composer has text - visibility toggles, not presence", () => {
    const { getByRole, container } = render(<Harness />);
    const row = () => container.querySelector(".aui-thread-welcome-suggestions");

    expect(row()).toBeTruthy();
    expect(row()?.className).not.toContain("invisible");

    fireEvent.change(getByRole("textbox", { name: "Message input" }), { target: { value: "h" } });

    expect(row()).toBeTruthy();
    expect(row()?.className).toContain("invisible");
  });

  test("becomes visible again once the composer is cleared back to empty", () => {
    const { getByRole, container } = render(<Harness />);
    const textbox = getByRole("textbox", { name: "Message input" });
    const row = () => container.querySelector(".aui-thread-welcome-suggestions");

    fireEvent.change(textbox, { target: { value: "h" } });
    expect(row()?.className).toContain("invisible");

    fireEvent.change(textbox, { target: { value: "" } });
    expect(row()?.className).not.toContain("invisible");
  });
});

// CHAT-WELCOME-01: the caller's own temporary/incognito mode tints the
// composer so the one place someone types is visibly different from an
// ordinary, saved conversation - `--composer-bg` is the one lever
// `Composer`'s own shell already reads, so this proves the root sets a
// genuinely different value, not that any real color renders (happy-dom
// computes no real layout or paint).
describe("Thread's temporary prop", () => {
  test("tints --composer-bg when armed, distinct from the ordinary value", () => {
    const { container: ordinary } = render(<Harness />);
    const { container: armed } = render(<Harness temporary />);
    const ordinaryBg = ordinary.querySelector(".aui-thread-root")?.getAttribute("style");
    const armedBg = armed.querySelector(".aui-thread-root")?.getAttribute("style");
    expect(armedBg).toContain("--color-primary");
    expect(armedBg).not.toBe(ordinaryBg);
  });
});

describe("Thread's viewport options", () => {
  test("accepts assistant-ui bottom-follow settings through the components field", () => {
    const { container } = render(<Harness viewport={{
      turnAnchor: "bottom",
      autoScroll: true,
      scrollToBottomOnRunStart: true,
      scrollToBottomOnInitialize: true,
      scrollToBottomOnThreadSwitch: true,
    }} />);
    expect(container.querySelector('[data-slot="aui_thread-viewport"]')).toBeTruthy();
  });
});

describe("Thread scroll geometry", () => {
  test("accepts an offset for the scroll-to-bottom button while extras are open", () => {
    const { container } = render(<Harness scrollToBottomOffset={56} />);
    expect(container.querySelector(".aui-thread-root")?.getAttribute("style"))
      .toContain("--thread-scroll-to-bottom-offset: 56px");
  });

  test("reserves measured footer height plus the reading gap below messages", () => {
    const savedResizeObserver = globalThis.ResizeObserver;
    FakeResizeObserver.instances = [];
    globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
    const savedRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function () {
      return this.classList.contains("aui-thread-viewport-footer")
        ? ({ height: 112 } as DOMRect)
        : savedRect.call(this);
    };
    try {
      const { container } = render(<Harness />);
      const viewport = container.querySelector<HTMLElement>('[data-slot="aui_thread-viewport"]')!;
      const footer = container.querySelector('.aui-thread-viewport-footer')!;
      expect(viewport.style.getPropertyValue("--thread-footer-scroll-space")).toBe("128px");
      expect(container.querySelector('[data-slot="aui_message-group"]')?.getAttribute("style"))
        .toContain("--thread-footer-scroll-space");
      expect(FakeResizeObserver.instances.some((observer) => observer.targets.includes(footer))).toBe(true);
    } finally {
      HTMLElement.prototype.getBoundingClientRect = savedRect;
      globalThis.ResizeObserver = savedResizeObserver;
    }
  });
});

describe("Thread's ComposerQueue slot", () => {
  test("renders inside the viewport footer, directly above the composer shell", () => {
    function Queue() {
      return <div data-testid="queue-slot">queued</div>;
    }
    const { getByTestId } = render(<Harness ComposerQueue={Queue} />);
    const slot = getByTestId("queue-slot");
    const footer = slot.closest(".aui-thread-viewport-footer");
    const root = document.querySelector(".aui-composer-root");
    expect(footer).toBeTruthy();
    expect(footer!.contains(root)).toBe(true);
    // Outside the composer's own rounded container, and immediately before it.
    expect(root!.contains(slot)).toBe(false);
    expect(slot.closest("[data-slot='aui_composer-queue']")!.nextElementSibling).toBe(root);
  });

  test("with no slot, nothing is rendered and the footer layout is unchanged", () => {
    render(<Harness />);
    expect(document.querySelector("[data-slot='aui_composer-queue']")).toBeNull();
    const root = document.querySelector(".aui-composer-root")!;
    expect(root.previousElementSibling?.getAttribute("data-slot")).not.toBe("aui_composer-queue");
  });
});

// Two finished exchanges, so there is an assistant reply that is not the last.
const TWO_EXCHANGES = [
  { id: "u1", role: "user" as const, content: [{ type: "text" as const, text: "first question" }], createdAt: new Date("2026-10-05T09:00:00Z") },
  { id: "a1", role: "assistant" as const, content: [{ type: "text" as const, text: "first answer" }], createdAt: new Date("2026-10-05T09:00:05Z") },
  { id: "u2", role: "user" as const, content: [{ type: "text" as const, text: "second question" }], createdAt: new Date("2026-10-06T10:00:00Z") },
  { id: "a2", role: "assistant" as const, content: [{ type: "text" as const, text: "second answer" }], createdAt: new Date("2026-10-06T10:00:05Z") },
];

function SeededHarness({ components }: { components?: React.ComponentProps<typeof Thread>["components"] }) {
  const runtime = useLocalRuntime(adapter, { initialMessages: TWO_EXCHANGES });
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <Thread components={components} />
    </AssistantRuntimeProvider>
  );
}

const assistantRowsWithCopy = () =>
  [...document.querySelectorAll('[data-slot="aui_assistant-message-root"]')].map((root) =>
    [...root.querySelectorAll("button")].some((button) => button.textContent?.includes("Copy")));

describe("Thread's MessageBefore slot", () => {
  test("renders once before every message, inside that message's context", async () => {
    function Before() {
      const id = useAuiState((s) => s.message.id);
      return <div data-testid="before">{id}</div>;
    }
    const { findAllByTestId } = render(<SeededHarness components={{ MessageBefore: Before }} />);
    const markers = await findAllByTestId("before");
    expect(markers.map((marker) => marker.textContent)).toEqual(["u1", "a1", "u2", "a2"]);
  });

  test("unset, nothing extra renders", async () => {
    const { findByText } = render(<SeededHarness />);
    await findByText("second answer");
    expect(document.querySelector('[data-testid="before"]')).toBeNull();
  });
});

describe("Thread's assistantActionBarAutohide option", () => {
  test("the default shows the action row on the last reply only", async () => {
    const { findByText } = render(<SeededHarness />);
    await findByText("second answer");
    expect(assistantRowsWithCopy()).toEqual([false, true]);
  });

  test('"never" shows the action row under every reply, whichever is last', async () => {
    const { findByText } = render(<SeededHarness components={{ assistantActionBarAutohide: "never" }} />);
    await findByText("second answer");
    expect(assistantRowsWithCopy()).toEqual([true, true]);
  });
});

describe("Thread's composerDensity option (ELT-COMPOSER-KIT-01)", () => {
  const shell = () => document.querySelector('[data-slot="aui_composer-shell"]') as HTMLElement;

  test("unset, the composer carries no density and the stylesheet never applies", () => {
    render(<Harness />);
    expect(shell().hasAttribute("data-density")).toBe(false);
    expect(document.querySelector(".aui-thread-root")?.hasAttribute("data-density")).toBe(false);
  });

  test('"compact" marks the thread root and the composer shell', () => {
    render(<Harness composerDensity="compact" />);
    expect(shell().getAttribute("data-density")).toBe("compact");
    expect(document.querySelector(".aui-thread-root")?.getAttribute("data-density")).toBe("compact");
  });

  test("compact sets data-multiline once the text has a line break and clears it when emptied", async () => {
    const { getByRole } = render(<Harness composerDensity="compact" />);
    const input = getByRole("textbox", { name: "Message input" });
    expect(shell().hasAttribute("data-multiline")).toBe(false);
    fireEvent.change(input, { target: { value: "one line" } });
    expect(shell().hasAttribute("data-multiline")).toBe(false);
    fireEvent.change(input, { target: { value: "one\ntwo" } });
    await waitFor(() => expect(shell().hasAttribute("data-multiline")).toBe(true));
    fireEvent.change(input, { target: { value: "one" } });
    expect(shell().hasAttribute("data-multiline")).toBe(true);
    fireEvent.change(input, { target: { value: "" } });
    await waitFor(() => expect(shell().hasAttribute("data-multiline")).toBe(false));
  });

  test("the default density never sets data-multiline", async () => {
    const { getByRole } = render(<Harness />);
    fireEvent.change(getByRole("textbox", { name: "Message input" }), { target: { value: "one\ntwo" } });
    expect(shell().hasAttribute("data-multiline")).toBe(false);
  });

  test("the stylesheet is scoped to the compact density and exposes its tokens", async () => {
    const css = await Bun.file(new URL("./thread-composer.css", import.meta.url)).text();
    expect(css).toContain('[data-slot="composer-above-input"] {\n  grid-area: above;');
    expect(css).toContain('"above above above"');
    const selectors = css.replace(/\/\*[\s\S]*?\*\//g, "").split("{").map((chunk) => chunk.split("}").pop()!.trim()).filter((s) => s && !s.startsWith("@media"));
    for (const selector of selectors) {
      for (const part of selector.split(/,(?![^(]*\))/)) expect(part).toContain('[data-density="compact"]');
    }
    for (const token of ["row-height", "control-size", "send-size", "inset-start", "inset-end", "inset-y", "radius", "max-height"]) {
      expect(css).toContain(`--composer-compact-${token}`);
    }
  });
});

describe("Thread's compact talk pill", () => {
  test("uses the shared composer input and send primitive without attachment or model controls", () => {
    const { getByRole, container } = render(<Harness composerVariant="pill" />);
    const shell = container.querySelector('[data-slot="aui_composer-shell"]');
    expect(shell?.getAttribute("data-composer-variant")).toBe("pill");
    expect(getByRole("textbox", { name: "Message input" })).toBeTruthy();
    expect(getByRole("button", { name: "Send message" })).toBeTruthy();
    expect(container.querySelector('[data-slot="composer-add-attachment"]')).toBeNull();
    expect(container.querySelector('[data-slot="composer-model-trigger"]')).toBeNull();
  });

  test("keeps the send button disabled when sends are held", () => {
    const { getByRole } = render(<Harness composerVariant="pill" sendHeld />);
    expect((getByRole("button", { name: "Send message" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("compact composer label-only model state (ELT-COMPOSER-KIT-01)", () => {
  test("the phone row rule and a truncating label rule cover the label-only value", async () => {
    const css = await Bun.file(new URL("./thread-composer.css", import.meta.url)).text();
    expect(css).toContain(':has([data-slot="model-selector-trigger"], [data-slot="model-selector-value"])');
    expect(css).toMatch(/\[data-slot="model-selector-value"\]:not\(button \*\) \{[^}]*max-width: 10rem;[^}]*text-overflow: ellipsis/);
  });
});

// "backup" four times across two messages: two occurrences in each, so a
// count of messages and a count of hits cannot be confused.
const FIND_MESSAGES = [
  { id: "f1", role: "user" as const, content: [{ type: "text" as const, text: "Please backup the garden photos and backup the soil notes." }], createdAt: new Date("2026-10-05T09:00:00Z") },
  { id: "f2", role: "assistant" as const, content: [{ type: "text" as const, text: "I will backup that list. Backup is done." }], createdAt: new Date("2026-10-05T09:00:05Z") },
];

function FindHarness({ initialQuery = "backup" }: { initialQuery?: string }) {
  const runtime = useLocalRuntime(adapter, { initialMessages: FIND_MESSAGES });
  function Box() {
    const [query, setQuery] = useState(initialQuery);
    return <Thread components={{ find: { query, onQueryChange: setQuery } }} />;
  }
  return <AssistantRuntimeProvider runtime={runtime}><Box /></AssistantRuntimeProvider>;
}

describe("Thread's find slot", () => {
  test("counts every occurrence, not every message", async () => {
    const { findByText } = render(<FindHarness />);
    expect(await findByText("1 of 4")).toBeTruthy();
  });

  test("reports no matches for a word that is not there", async () => {
    const { findByText } = render(<FindHarness initialQuery="nova" />);
    expect(await findByText("0 matches")).toBeTruthy();
  });

  test("steps to the next match and back with previous", async () => {
    const { findByText, getByRole } = render(<FindHarness />);
    await findByText("1 of 4");
    expect(document.querySelector('[data-slot="aui_thread-find-status"]')?.textContent).toBe("Match 1 of 4");
    fireEvent.click(getByRole("button", { name: "Next match" }));
    expect(document.querySelector('[data-slot="aui_thread-find-status"]')?.textContent).toBe("Match 2 of 4");
    fireEvent.click(getByRole("button", { name: "Previous match" }));
    expect(document.querySelector('[data-slot="aui_thread-find-status"]')?.textContent).toBe("Match 1 of 4");
  });

  test("wraps from the last match back to the first", async () => {
    const { findByText, getByRole } = render(<FindHarness />);
    await findByText("1 of 4");
    for (let step = 0; step < 4; step += 1) fireEvent.click(getByRole("button", { name: "Next match" }));
    expect(document.querySelector('[data-slot="aui_thread-find-status"]')?.textContent).toBe("Match 1 of 4");
  });

  test("hands the typed text back to the caller", async () => {
    const seen: string[] = [];
    function Box() {
      const runtime = useLocalRuntime(adapter, { initialMessages: FIND_MESSAGES });
      const [query, setQuery] = useState("");
      const onChange = (next: string) => {
        seen.push(next);
        setQuery(next);
      };
      return (
        <AssistantRuntimeProvider runtime={runtime}>
          <Thread components={{ find: { query, onQueryChange: onChange } }} />
        </AssistantRuntimeProvider>
      );
    }
    render(<Box />);
    const input = await waitFor(() => document.querySelector('[data-slot="aui_thread-find"] input') as HTMLInputElement);
    fireEvent.change(input, { target: { value: "soil" } });
    expect(seen).toEqual(["soil"]);
  });

  test("stays pinned, steps with Enter, and Done and Escape call onClose", async () => {
    let closed = 0;
    function Box() {
      const rt = useLocalRuntime(adapter, { initialMessages: FIND_MESSAGES });
      const [query, setQuery] = useState("backup");
      return <AssistantRuntimeProvider runtime={rt}><Thread components={{ find: { query, onQueryChange: setQuery, onClose: () => { closed += 1; } } }} /></AssistantRuntimeProvider>;
    }
    const { getByRole } = render(<Box />);
    const box = await waitFor(() => document.querySelector('[data-slot="aui_thread-find"]') as HTMLElement);
    expect(box.className).toContain("sticky");
    const input = box.querySelector("input") as HTMLInputElement;
    await waitFor(() => expect(document.querySelector('[data-slot="aui_thread-find-status"]')?.textContent).toMatch(/^Match 1 of/));
    fireEvent.keyDown(input, { key: "Enter" });
    expect(document.querySelector('[data-slot="aui_thread-find-status"]')?.textContent).toMatch(/^Match 2 of/);
    fireEvent.click(getByRole("button", { name: "Done" }));
    fireEvent.keyDown(input, { key: "Escape" });
    expect(closed).toBe(2);
  });

  test("renders nothing when the slot is unset", async () => {
    const { findByText } = render(<SeededHarness />);
    await findByText("second answer");
    expect(document.querySelector('[data-slot="aui_thread-find"]')).toBeNull();
  });
});

describe("Thread's earlier control", () => {
  test("fires onLoad from the control above the first message", async () => {
    let loads = 0;
    const earlier = { hasEarlier: true, loading: false, onLoad: () => {
      loads += 1;
    } };
    const { findByRole } = render(<SeededHarness components={{ earlier }} />);
    const control = await findByRole("button", { name: "Show earlier messages" });
    const first = document.querySelector("[data-message-id]")!;
    expect(control.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(control);
    expect(loads).toBe(1);
  });

  test("stays put above the first message while older messages load", async () => {
    const loading = { hasEarlier: true, loading: true, onLoad: () => {} };
    const { findByRole } = render(<SeededHarness components={{ earlier: loading }} />);
    const control = await findByRole("button", { name: "Show earlier messages" });
    expect((control as HTMLButtonElement).disabled).toBe(true);
    const first = document.querySelector("[data-message-id]")!;
    expect(control.parentElement!.contains(first)).toBe(false);
    expect(control.compareDocumentPosition(first) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test("offers nothing when there are no earlier messages", async () => {
    const closed = { hasEarlier: false, loading: false, onLoad: () => {} };
    const { findByText } = render(<SeededHarness components={{ earlier: closed }} />);
    await findByText("second answer");
    expect(document.querySelector('[data-slot="aui_thread-earlier"]')).toBeNull();
  });

  test("renders nothing when the option is unset", async () => {
    const { findByText } = render(<SeededHarness />);
    await findByText("second answer");
    expect(document.querySelector('[data-slot="aui_thread-earlier"]')).toBeNull();
  });
});

describe("TalkPill", () => {
  function PillHarness() {
    const runtime = useLocalRuntime({ run: async function* () {} } as ChatModelAdapter, { initialMessages: [] });
    return <AssistantRuntimeProvider runtime={runtime}><TalkPill placeholder="Talk to Tessa..." /></AssistantRuntimeProvider>;
  }
  test("draws the composer pill with its own placeholder and no thread", () => {
    const view = render(<PillHarness />);
    expect(view.getByPlaceholderText("Talk to Tessa...")).toBeTruthy();
    expect(view.container.querySelector('[data-composer-variant="pill"]')).toBeTruthy();
    expect(view.container.querySelector(".aui-thread-root")).toBeNull();
    expect(view.container.querySelector('[data-slot="composer-attachments"], [aria-label="Add attachment"]')).toBeNull();
  });
});

// PHONE-VARIANTS-01: three opt-in looks for the phone thread. Each is off by default.
const speechAdapter = { speak: () => ({ status: { type: "running" as const }, cancel() {}, subscribe: () => () => {} }) };
function SpeechHarness({ components }: { components?: React.ComponentProps<typeof Thread>["components"] }) {
  const runtime = useLocalRuntime(adapter, { initialMessages: TWO_EXCHANGES, adapters: { speech: speechAdapter } });
  return (
    <AssistantRuntimeProvider runtime={runtime}>
      <Thread components={components} />
    </AssistantRuntimeProvider>
  );
}
const userBubbles = () => [...document.querySelectorAll(".aui-user-message-content")] as HTMLElement[];
const listenButtons = () => [...document.querySelectorAll('[data-slot="aui_assistant-listen"]')] as HTMLElement[];

describe("Thread's userBubble option", () => {
  test("default keeps the muted bubble", async () => {
    const { findByText } = render(<SeededHarness />);
    await findByText("second answer");
    expect(userBubbles()[0]!.className).toContain("bg-muted");
    expect(userBubbles()[0]!.className).not.toContain("bg-primary");
  });
  test('"accent" paints the person\'s bubble in the accent token with its readable foreground, right-aligned', async () => {
    const { findByText } = render(<SeededHarness components={{ userBubble: "accent" }} />);
    await findByText("second answer");
    const bubble = userBubbles()[0]!;
    expect(bubble.className).toContain("bg-(--user-bubble-bg,var(--primary))");
    expect(bubble.className).toContain("text-(--user-bubble-fg,var(--primary-foreground))");
    expect(bubble.className).not.toContain("bg-muted");
    expect(bubble.getAttribute("data-variant")).toBe("accent");
    expect(bubble.className).toContain("ms-auto");
  });
});

describe("Thread's assistantListen option", () => {
  test("default shows no Listen action", async () => {
    const { findByText } = render(<SpeechHarness />);
    await findByText("second answer");
    expect(listenButtons()).toHaveLength(0);
  });
  test('"always" puts a quiet Listen action under every answer, not only the last', async () => {
    const { findByText } = render(<SpeechHarness components={{ assistantListen: "always" }} />);
    await findByText("second answer");
    const buttons = listenButtons();
    expect(buttons).toHaveLength(2);
    expect(buttons[0]!.textContent).toBe("Listen");
    expect(buttons[0]!.className).toContain("text-muted-foreground");
    expect(buttons[0]!.className).toContain("text-xs");
    expect(buttons[0]!.tagName).toBe("BUTTON");
  });
  test("without speech support in the thread nothing is drawn", async () => {
    const { findByText } = render(<SeededHarness components={{ assistantListen: "always" }} />);
    await findByText("second answer");
    expect(listenButtons()).toHaveLength(0);
  });
});

describe("Thread's assistantListen \"inline\" option", () => {
  const bar = (n: number) => document.querySelectorAll(".aui-assistant-action-bar-root")[n] as HTMLElement;
  const inlineListen = (root: HTMLElement | undefined) => root?.querySelector('[data-slot="aui_assistant-listen-inline"]') as HTMLElement | null | undefined;
  test("an icon-and-label Listen sits inside the action bar with copy and the others", async () => {
    const { findByText } = render(<SpeechHarness components={{ assistantListen: "inline", assistantActionBarAutohide: "never" }} />);
    await findByText("second answer");
    const btn = inlineListen(bar(1))!;
    expect(btn).toBeTruthy();
    expect(btn.textContent).toContain("Listen");
    expect(btn.querySelector("svg")).toBeTruthy();
    expect(btn.className).toContain("text-muted-foreground");
    expect(bar(1).textContent).toContain("Copy");
    // Not the footer button, and the plain hover icon is replaced, not doubled.
    expect(document.querySelectorAll('[data-slot="aui_assistant-listen"]')).toHaveLength(0);
    expect(bar(1).querySelectorAll("button svg.lucide-volume-2").length).toBe(1);
  });
  test("a reply with no text gets no Listen", async () => {
    const empty = [
      { id: "u1", role: "user" as const, content: [{ type: "text" as const, text: "q" }], createdAt: new Date("2026-10-05T09:00:00Z") },
      { id: "a1", role: "assistant" as const, content: [{ type: "text" as const, text: "   " }], createdAt: new Date("2026-10-05T09:00:05Z") },
    ];
    function Empty() {
      const runtime = useLocalRuntime(adapter, { initialMessages: empty, adapters: { speech: speechAdapter } });
      return <AssistantRuntimeProvider runtime={runtime}><Thread components={{ assistantListen: "inline", assistantActionBarAutohide: "never" }} /></AssistantRuntimeProvider>;
    }
    const { findByText } = render(<Empty />);
    await findByText("q");
    expect(document.querySelectorAll('[data-slot="aui_assistant-listen-inline"]')).toHaveLength(0);
  });
  test('"always" and the default are unchanged', async () => {
    const a = render(<SpeechHarness components={{ assistantListen: "always" }} />);
    await a.findByText("second answer");
    expect(document.querySelectorAll('[data-slot="aui_assistant-listen"]')).toHaveLength(2);
    expect(document.querySelectorAll('[data-slot="aui_assistant-listen-inline"]')).toHaveLength(0);
  });
});

describe("Thread's sticky footer (G3, G4)", () => {
  const footer = () => document.querySelector(".aui-thread-viewport-footer") as HTMLElement;
  test("the queue slot is capped at about 40dvh and scrolls inside itself, so a tall stack never fills a phone", async () => {
    function Queue() { return <div data-testid="queue-slot">queued</div>; }
    const { findByText } = render(<SeededHarness components={{ ComposerQueue: Queue }} />);
    await findByText("second answer");
    const slot = document.querySelector("[data-slot='aui_composer-queue']") as HTMLElement;
    expect(slot.className).toContain("max-h-[40dvh]");
    expect(slot.className).toContain("overflow-y-auto");
    expect(slot.className).toContain("min-h-0");
    expect(slot.className).toContain("empty:hidden");
  });
  test("a sticky footer has a hairline top edge in the border token", async () => {
    const { findByText } = render(<SeededHarness />);
    await findByText("second answer");
    expect(footer().className).toContain("sticky");
    expect(footer().className).toContain("border-t");
    expect(footer().className).toContain("border-border");
  });
  test("a new chat's footer is not sticky and has no edge", () => {
    render(<Harness />);
    expect(footer().className).not.toContain("sticky");
    expect(footer().className).not.toContain("border-t");
  });
});
