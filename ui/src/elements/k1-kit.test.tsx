// K1: a tool group's own label, tools that never fold into a group, and a mode's one line of help.
import { afterEach, describe, expect, test } from "bun:test";
import { useState } from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ToolGroupRoot, ToolGroupTrigger } from "./tool-group.aui";
import { groupByFor } from "./thread.aui";
import { PromptBar, type PromptBarMode } from "./prompt-bar";

afterEach(cleanup);

describe("tool group label", () => {
  test("the trigger shows a given label, else 'N tool calls'", () => {
    const a = render(<ToolGroupRoot><ToolGroupTrigger count={3} label="Read 6 files, ran 2 commands" /></ToolGroupRoot>);
    expect(a.container.textContent).toContain("Read 6 files, ran 2 commands");
    expect(a.container.textContent).not.toContain("3 tool calls");
    cleanup();
    const b = render(<ToolGroupRoot><ToolGroupTrigger count={3} /></ToolGroupRoot>);
    expect(b.container.textContent).toContain("3 tool calls");
  });
});

describe("groupByFor", () => {
  const call = (toolName: string) => ({ type: "tool-call", toolName }) as never;
  test("named tools stay outside every group, others fold", () => {
    const by = groupByFor(["approval", "question"]);
    expect(by(call("approval"))).toEqual([]);
    expect(by(call("question"))).toEqual([]);
    expect(by(call("command"))).toContain("group-tool");
  });
  test("with no names it groups like today", () => {
    expect(groupByFor()(call("approval"))).toContain("group-tool");
  });
});

describe("mode description", () => {
  test("the mode menu shows each mode's one line of help", () => {
    const list: PromptBarMode[] = [
      { id: "ask", label: "Ask first", icon: "image", primaryLabel: "Send", placeholder: "Message", description: "Asks before it changes anything." },
      { id: "auto", label: "Edit", icon: "music", primaryLabel: "Send", placeholder: "Message", description: "Edits files by itself." },
    ];
    function H() { const [m, setM] = useState("ask"); const [t, setT] = useState(""); return <PromptBar label="Message" value={t} onValueChange={setT} onSubmit={() => {}} modes={list} mode={m} onModeChange={setM} />; }
    const { container, getByText } = render(<H />);
    fireEvent.click(container.querySelector("[data-slot='composer-mode-pill'] button")!);
    expect(getByText("Asks before it changes anything.")).not.toBeNull();
    expect(getByText("Edits files by itself.")).not.toBeNull();
  });
});
