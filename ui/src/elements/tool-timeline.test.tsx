import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { SearchIcon } from "lucide-react";
import { ToolTimeline } from "./tool-timeline";

afterEach(cleanup);

const baseProps = {
  steps: [{ verb: "Searching", chip: "web", icon: SearchIcon }],
  visibleSteps: 1,
  streaming: false,
  open: true,
  onOpenChange: () => {},
  restingLabel: "1 tool call",
  activeLabel: "Working",
  stats: [],
};

describe("ToolTimeline plan", () => {
  test("renders the plan above the existing timeline", () => {
    const view = render(
      <ToolTimeline
        {...baseProps}
        plan={{
          steps: [
            { id: "done", label: "Gather sources", state: "done" },
            { id: "running", label: "Write summary", state: "active" },
            { id: "failed", label: "Publish", state: "failed" },
          ],
          progress: "2 of 3 steps",
        }}
      />,
    );

    const plan = view.container.querySelector('[data-slot="step-list"]')!;
    const timeline = view.container.querySelector('[data-slot="tool-timeline"]')!;
    expect(plan).not.toBeNull();
    expect(plan.textContent).toContain("Gather sources");
    expect(plan.textContent).toContain("Write summary");
    expect(plan.textContent).toContain("Publish");
    expect(view.container.querySelector('[data-slot="tool-timeline-plan"]')?.textContent).toContain("2 of 3 steps");
    expect(plan.compareDocumentPosition(timeline) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(view.getByText("Searching")).toBeTruthy();
  });

  test("omits the plan when it is absent", () => {
    const view = render(<ToolTimeline {...baseProps} />);
    expect(view.container.querySelector('[data-slot="step-list"]')).toBeNull();
  });
});
