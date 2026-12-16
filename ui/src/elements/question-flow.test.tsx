import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { QuestionFlow } from "./question-flow";

afterEach(cleanup);

const steps = [
  { id: "size", question: "How big?", options: [{ id: "s", label: "Small" }, { id: "l", label: "Large" }] },
  { id: "color", question: "Which color?", options: [{ id: "r", label: "Red" }, { id: "g", label: "Green" }] },
];

describe("QuestionFlow", () => {
  test("width fill spans the column; the default stays the small card", () => {
    const small = render(<QuestionFlow steps={steps} />);
    expect((small.container.firstElementChild as HTMLElement).className).toContain("max-w-sm");
    cleanup();
    const wide = render(<QuestionFlow steps={steps} width="fill" />);
    expect((wide.container.firstElementChild as HTMLElement).className).toContain("max-w-none");
  });
  test("without onComplete every question is shown at once, read only", () => {
    const view = render(<QuestionFlow steps={steps} />);
    expect(view.getByText("How big?")).toBeTruthy();
    expect(view.getByText("Which color?")).toBeTruthy();
    expect(view.queryByRole("button")).toBeNull();
  });

  test("steps advance, Back returns with the answer kept, and the last step completes into a receipt", async () => {
    const done: Record<string, string[]>[] = [];
    const view = render(
      <QuestionFlow
        steps={steps}
        onComplete={(answers) => void done.push(answers)}
        progressLabel={(n, total) => `Step ${n} of ${total}`}
        backLabel="Previous"
        completeLabel="Send"
      />,
    );
    expect(view.getByText("Step 1 of 2")).toBeTruthy();
    fireEvent.click(view.getByRole("button", { name: /Large/ }));
    await waitFor(() => expect(view.getByText("Which color?")).toBeTruthy());
    expect(view.getByText("Step 2 of 2")).toBeTruthy();
    fireEvent.click(view.getByRole("button", { name: "Previous" }));
    await waitFor(() => expect(view.getByText("How big?")).toBeTruthy());
    fireEvent.click(view.getByRole("button", { name: /Large/ }));
    await waitFor(() => expect(view.getByText("Which color?")).toBeTruthy());
    fireEvent.click(view.getByRole("button", { name: /Green/ }));
    await waitFor(() => expect(view.container.querySelector("[data-state='receipt']")).toBeTruthy());
    expect(done).toEqual([{ size: ["l"], color: ["g"] }]);
    expect(view.getByText("Large")).toBeTruthy();
    expect(view.getByText("Green")).toBeTruthy();
  });

  test("a given choice renders only the receipt", () => {
    const view = render(<QuestionFlow steps={steps} choice={{ size: ["s"] }} />);
    expect(view.getByText("Small")).toBeTruthy();
    expect(view.queryByText("Which color?")).toBeNull();
  });

  test("numbered numbers the options and a digit key answers the step", async () => {
    const done: Record<string, string[]>[] = [];
    const view = render(
      <QuestionFlow steps={steps} numbered onComplete={(answers) => void done.push(answers)} />
    );
    expect(view.getAllByText(/^\d$/).map((node) => node.textContent)).toEqual(["1", "2"]);
    fireEvent.keyDown(document.body, { key: "2" });
    await waitFor(() => expect(view.getByText("Which color?")).toBeTruthy());
    fireEvent.keyDown(document.body, { key: "1" });
    await waitFor(() => expect(done).toEqual([{ size: ["l"], color: ["r"] }]));
  });

  test("collapsed draws one line with the question and an Answer button that calls onExpand", () => {
    const expanded: number[] = [];
    const view = render(
      <QuestionFlow
        steps={steps}
        collapsed
        askedBy="sage"
        onExpand={() => expanded.push(1)}
        onComplete={() => {}}
      />
    );
    expect(view.getByText("How big?")).toBeTruthy();
    expect(view.getByRole("button", { name: "Answer" })).toBeTruthy();
    expect(view.getByText("sage asks")).toBeTruthy();
    expect(view.queryByText("Which color?")).toBeNull();
    fireEvent.click(view.getByRole("button", { name: "Answer" }));
    expect(expanded).toEqual([1]);
  });

  test("askedBy names the frame, and without it no asker line is drawn", () => {
    const named = render(<QuestionFlow steps={steps} askedBy="nova" onComplete={() => {}} />);
    expect(named.getByText("nova asks")).toBeTruthy();
    cleanup();
    const plain = render(<QuestionFlow steps={steps} onComplete={() => {}} />);
    expect(plain.queryByText(/asks/)).toBeNull();
  });
});

describe("QuestionFlow, one question", () => {
  const one = [{ id: "when", question: "When should the check run?", description: "Pick one.", options: [{ id: "0", label: "Every night" }, { id: "1", label: "Once a week" }, { id: "2", label: "Only when I ask" }] }];
  test("a single question shows no progress count and no bar", () => {
    const view = render(<QuestionFlow steps={one} onComplete={() => undefined} />);
    expect(view.container.querySelector('[role="progressbar"]')).toBeNull();
    expect(view.queryByText("1 of 1")).toBeNull();
  });
  test("layout inline: the asker with a dot, the title, and the options side by side as numbered tiles that answer", async () => {
    const answers: Record<string, string[]>[] = [];
    const view = render(<QuestionFlow steps={one} numbered askedBy="Tessa" layout="inline" onComplete={(a) => { answers.push(a); }} />);
    expect(view.container.querySelector('[data-slot="question-flow-asker"]')?.textContent).toBe("Tessa asks");
    expect(view.queryByText("Pick one.")).toBeNull();
    const tiles = view.container.querySelectorAll('[data-layout="row"]');
    expect(tiles.length).toBe(3);
    fireEvent.click(view.getByText("Once a week"));
    await waitFor(() => expect(answers).toEqual([{ when: ["1"] }]));
  });
});
