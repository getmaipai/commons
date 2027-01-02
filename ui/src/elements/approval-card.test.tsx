import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { ApprovalCard } from "./approval-card";

afterEach(cleanup);

describe("ApprovalCard", () => {
  test("width fill spans the column; the default stays the small card", () => {
    const small = render(<ApprovalCard state="request" title="Run a command" subtitle="x" />);
    expect(small.container.querySelector('[data-slot="approval-card"]')!.className).toContain("max-w-sm");
    cleanup();
    const wide = render(<ApprovalCard state="request" title="Run a command" subtitle="x" width="fill" />);
    const card = wide.container.querySelector('[data-slot="approval-card"]')!;
    expect(card.className).toContain("max-w-none");
    expect(card.className).not.toContain("max-w-sm");
  });
  test("unset optional props keep today's card: terminal glyph, command box, the card's own words", () => {
    const view = render(
      <ApprovalCard
        state="done"
        command="rm -rf build"
        title="Run a command"
        subtitle="In the project folder"
      />,
    );
    expect(view.getByText("rm -rf build")).toBeTruthy();
    expect(view.getByText("Finished with exit 0")).toBeTruthy();
    expect(view.container.querySelector("svg.lucide-terminal")).toBeTruthy();
  });

  test("a request offers Deny, Always allow and Allow once only for the handlers given", () => {
    const calls: string[] = [];
    const view = render(
      <ApprovalCard
        state="request"
        title="Go ahead?"
        subtitle="Nothing happens until you choose."
        onAllowOnce={() => calls.push("once")}
        onDeny={() => calls.push("deny")}
      />,
    );
    expect(view.queryByRole("button", { name: "Always allow" })).toBeNull();
    fireEvent.click(view.getByRole("button", { name: "Allow once" }));
    fireEvent.click(view.getByRole("button", { name: "Deny" }));
    expect(calls).toEqual(["once", "deny"]);
  });

  test("without a command no monospace box is drawn, and a custom icon replaces the terminal glyph", () => {
    const view = render(
      <ApprovalCard
        state="request"
        title="Go ahead?"
        subtitle="Detail"
        icon={<span data-testid="ask-icon" />}
        onAllowOnce={() => {}}
      />,
    );
    expect(view.container.querySelector(".font-mono")).toBeNull();
    expect(view.getByTestId("ask-icon")).toBeTruthy();
    expect(view.container.querySelector("svg.lucide-terminal")).toBeNull();
  });

  test("a request with no handlers draws no empty button row", () => {
    const view = render(
      <ApprovalCard
        state="request"
        title="Go ahead?"
        subtitle="Asked a parent"
      />,
    );
    expect(view.queryAllByRole("button")).toHaveLength(0);
    expect(view.container.querySelector(".justify-end")).toBeNull();
  });

  test("statusLabels word the settled states, and allowHint renders inside Allow once", () => {
    const labels = {
      running: "Approved, working on it",
      done: "Done",
      denied: "You said no",
    };
    for (const [state, text] of [
      ["running", labels.running],
      ["done", labels.done],
      ["denied", labels.denied],
    ] as const) {
      const view = render(
        <ApprovalCard
          state={state}
          title="Go ahead?"
          subtitle="Detail"
          statusLabels={labels}
        />,
      );
      expect(view.getByText(text)).toBeTruthy();
      cleanup();
    }
    const view = render(
      <ApprovalCard
        state="request"
        title="Go ahead?"
        subtitle="Detail"
        allowHint={<kbd>Ctrl Enter</kbd>}
        onAllowOnce={() => {}}
      />,
    );
    expect(
      view.getByRole("button", { name: /Allow once/ }).querySelector("kbd")
        ?.textContent,
    ).toBe("Ctrl Enter");
  });

  test("detail shows the exact path in a wrapped monospace block beside the command", () => {
    const long = "/srv/projects/example.com/build/output/release/2026/assets/manifest.json";
    const view = render(
      <ApprovalCard
        state="request"
        command="cat manifest.json"
        detail={long}
        title="Read a file"
        subtitle="In the project folder"
        onAllowOnce={() => {}}
      />
    );
    const box = view.getByText(long).closest("div");
    expect(box?.className).toContain("font-mono");
    expect(box?.className).toContain("whitespace-pre-wrap");
    expect(box?.className).not.toContain("truncate");
    expect(view.getByText("cat manifest.json")).toBeTruthy();
  });

  test("scopes offer Allow once, Allow for this session and Deny, each reporting its scope", () => {
    const calls: [string, string][] = [];
    const view = render(
      <ApprovalCard
        state="request"
        title="Go ahead?"
        subtitle="Nothing happens until you choose."
        scopes={["once", "session"]}
        onDecide={(decision, scope) => calls.push([decision, scope])}
      />
    );
    expect(view.getByRole("button", { name: "Allow once" })).toBeTruthy();
    expect(view.getByRole("button", { name: "Allow for this session" })).toBeTruthy();
    expect(view.getByRole("button", { name: "Deny" })).toBeTruthy();
    fireEvent.click(view.getByRole("button", { name: "Allow once" }));
    fireEvent.click(view.getByRole("button", { name: "Allow for this session" }));
    fireEvent.click(view.getByRole("button", { name: "Deny" }));
    expect(calls).toEqual([
      ["allow", "once"],
      ["allow", "session"],
      ["deny", "once"],
    ]);
  });

  test("without the session scope there is no session button", () => {
    const view = render(
      <ApprovalCard
        state="request"
        title="Go ahead?"
        subtitle="Detail"
        scopes={["once"]}
        onDecide={() => {}}
      />
    );
    expect(view.queryByRole("button", { name: "Allow for this session" })).toBeNull();
    expect(view.getAllByRole("button")).toHaveLength(2);
  });

  test("numbered picks the buttons with keys 1 to 3, Deny taking the last number", async () => {
    const calls: [string, string][] = [];
    render(
      <ApprovalCard
        state="request"
        title="Go ahead?"
        subtitle="Detail"
        scopes={["once", "session"]}
        numbered
        onDecide={(decision, scope) => calls.push([decision, scope])}
      />
    );
    fireEvent.keyDown(document.body, { key: "1" });
    fireEvent.keyDown(document.body, { key: "2" });
    fireEvent.keyDown(document.body, { key: "3" });
    await waitFor(() =>
      expect(calls).toEqual([
        ["allow", "once"],
        ["allow", "session"],
        ["deny", "once"],
      ]),
    );
    cleanup();

    const narrow: [string, string][] = [];
    render(
      <ApprovalCard
        state="request"
        title="Go ahead?"
        subtitle="Detail"
        scopes={["once"]}
        numbered
        onDecide={(decision, scope) => narrow.push([decision, scope])}
      />
    );
    fireEvent.keyDown(document.body, { key: "2" });
    await waitFor(() => expect(narrow).toEqual([["deny", "once"]]));
  });

  test("a digit key leaves a text field alone", () => {
    const calls: [string, string][] = [];
    const view = render(
      <div>
        <input defaultValue="typing" />
        <ApprovalCard
          state="request"
          title="Go ahead?"
          subtitle="Detail"
          numbered
          onDecide={(decision, scope) => calls.push([decision, scope])}
        />
      </div>
    );
    view.getByRole("textbox").focus();
    fireEvent.keyDown(document.body, { key: "1" });
    expect(calls).toEqual([]);
  });
});

describe("ApprovalCard editable fields", () => {
  test("renders labelled string and number inputs and reports edits", () => {
    const changes: [string, string | number][] = [];
    const view = render(
      <ApprovalCard
        state="request"
        title="Review details"
        subtitle="Adjust before approving"
        fields={[
          { key: "name", label: "Name", type: "string", value: "Mina" },
          { key: "count", label: "Count", type: "number", value: 3 },
        ]}
        onFieldChange={(key, value) => changes.push([key, value])}
      />,
    );
    const name = view.getByRole("textbox", { name: "Name" }) as HTMLInputElement;
    const count = view.getByRole("spinbutton", { name: "Count" }) as HTMLInputElement;
    expect(name.value).toBe("Mina");
    expect(count.value).toBe("3");
    fireEvent.change(name, { target: { value: "Mina R" } });
    fireEvent.change(count, { target: { value: "4" } });
    expect(changes).toEqual([["name", "Mina R"], ["count", 4]]);
  });

  test("disables editable fields once the request is answered", () => {
    const view = render(
      <ApprovalCard
        state="done"
        title="Review details"
        subtitle="Finished"
        fields={[{ key: "name", label: "Name", type: "string", value: "Mina" }]}
        onFieldChange={() => {}}
      />,
    );
    expect(view.getByRole("textbox", { name: "Name" }).hasAttribute("disabled")).toBe(true);
  });
});

test("tone=attention marks the card with a dot and an accent Allow button", () => {
  const view = render(<ApprovalCard state="request" tone="attention" title="The agent wants to run a command" subtitle="In its workspace" onDecide={() => {}} />);
  expect(view.container.querySelector('[data-slot="approval-dot"]')).toBeTruthy();
  expect(view.getByText("Allow once").closest("button")!.className).toContain("bg-primary");
});

describe("ApprovalCard, what it asks and what else to say", () => {
  const long = "one\ntwo\nthree\nfour";
  test("says why, cuts a long command to three lines and opens it with More", () => {
    const view = render(<ApprovalCard state="request" title="Run" subtitle="x" reason="It writes outside the project." detail={long} />);
    expect(view.getByText("It writes outside the project.")).toBeTruthy();
    expect(view.container.querySelector(".line-clamp-3")).toBeTruthy();
    fireEvent.click(view.getByRole("button", { name: "More" }));
    expect(view.container.querySelector(".line-clamp-3")).toBeNull();
    expect(view.getByRole("button", { name: "Less" })).toBeTruthy();
  });
  test("detailOpen shows the whole of a long text from the start, scrolling, with Less to fold it", () => {
    const view = render(<ApprovalCard state="request" title="Run" subtitle="x" detail={long} detailOpen />);
    expect(view.container.querySelector(".line-clamp-3")).toBeNull();
    expect(view.container.querySelector(".overflow-y-auto")?.textContent).toBe(long);
    fireEvent.click(view.getByRole("button", { name: "Less" }));
    expect(view.container.querySelector(".line-clamp-3")).toBeTruthy();
  });
  test("say what to do instead sends the words; show the screen calls out", () => {
    const sent: string[] = [];
    let shown = 0;
    const view = render(<ApprovalCard state="request" title="Run" subtitle="x" onInstead={(t) => sent.push(t)} onShowScreen={() => { shown += 1; }} />);
    fireEvent.click(view.getByRole("button", { name: "Show the agent's screen" }));
    fireEvent.click(view.getByRole("button", { name: "No, do this instead" }));
    fireEvent.change(view.getByRole("textbox"), { target: { value: " use the test folder " } });
    fireEvent.click(view.getByRole("button", { name: "Send" }));
    expect(sent).toEqual(["use the test folder"]);
    expect(shown).toBe(1);
  });
  test("sending holds the buttons", () => {
    const view = render(<ApprovalCard state="request" title="Run" subtitle="x" sending onAllowOnce={() => {}} onDeny={() => {}} />);
    expect(view.getByText("Sending")).toBeTruthy();
    expect(view.queryByRole("button")).toBeNull();
  });
});

test("an answer that returns a promise holds the buttons until it settles", async () => {
  let done = () => {};
  const view = render(<ApprovalCard state="request" title="Run" subtitle="x" onDecide={() => new Promise<void>((resolve) => { done = resolve; })} />);
  fireEvent.click(view.getByRole("button", { name: "Allow once" }));
  const allow = view.getByRole("button", { name: "Allow once" }) as HTMLButtonElement;
  expect(allow.disabled).toBe(true);
  done();
  await waitFor(() => expect(allow.disabled).toBe(false));
});
