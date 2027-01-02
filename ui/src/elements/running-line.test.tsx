import { afterEach, describe, expect, test } from "bun:test"
import { cleanup, render } from "@testing-library/react"
import { RunningLine, formatElapsed } from "./running-line"

afterEach(cleanup)

describe("RunningLine", () => {
  test("draws what the run is about when told, and nothing otherwise", () => {
    const plain = render(<RunningLine word="Thinking" />)
    expect(plain.container.querySelector('[data-slot="typing-indicator-icon"]')).toBeNull()
    cleanup()
    const about = render(<RunningLine word="Thinking" icon="weather" />)
    expect(about.container.querySelector('[data-slot="typing-indicator-icon"]')?.getAttribute("data-icon")).toBe("weather")
  })
  test("formats elapsed seconds as mm:ss and hh:mm:ss", () => {
    expect(formatElapsed(0)).toBe("0:00")
    expect(formatElapsed(65)).toBe("1:05")
    expect(formatElapsed(3725)).toBe("1:02:05")
  })
  test("shows glyph, word and a mono timer", () => {
    const { container } = render(<RunningLine word="Thinking" elapsedSeconds={12} />)
    const root = container.querySelector('[data-slot="running-line"]') as HTMLElement
    expect(root.querySelector('[data-slot="activity-glyph"]')).toBeTruthy()
    expect(root.textContent).toContain("Thinking")
    const timer = root.querySelector('[data-slot="running-line-timer"]') as HTMLElement
    expect(timer.textContent).toBe("0:12")
    expect(timer.className).toContain("tabular-nums")
    expect(root.getAttribute("role")).toBe("status")
  })
  test("startedAt drives the timer from a clock", () => {
    const { container } = render(<RunningLine word="Running" startedAt={1000} now={() => 66000} />)
    expect(container.querySelector('[data-slot="running-line-timer"]')!.textContent).toBe("1:05")
  })
})

test("shows the current action, and a waiting line holds a still dot", () => {
  const view = render(<RunningLine word="Waiting for you" action="bun test" waiting elapsedSeconds={5} />);
  expect(view.getByText("bun test")).toBeTruthy();
  expect(view.container.querySelector("[data-slot=running-line-dot]")).toBeTruthy();
});

test("only the quiet line, which holds commands and paths, uses the code font; the chat's accent line reads like the reply", () => {
  const cls = (tone: "quiet" | "accent") => {
    const { container, unmount } = render(<RunningLine word="Thinking" action="Let me see." elapsedSeconds={1} tone={tone} />);
    const out = [...container.querySelectorAll('[data-slot="running-line-action"],[data-slot="running-line-timer"]')].map((el) => el.className.includes("font-mono"));
    unmount();
    return out;
  };
  expect(cls("accent")).toEqual([false, false]);
  expect(cls("quiet")).toEqual([true, true]);
});
