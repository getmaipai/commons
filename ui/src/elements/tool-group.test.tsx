import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ToolGroup } from "./tool-group";

afterEach(cleanup);

describe("ToolGroup compact summary", () => {
  test("renders plain names on one line, opens a failed tool error, and omits an empty list", () => {
    const view = render(
      <ToolGroup
        variant="summary"
        tools={[
          { id: "a", name: "Search", target: "", state: "done" },
          { id: "b", name: "Fetch", target: "", state: "failed", error: "Timed out" },
        ]}
      />,
    );

    expect(view.container.querySelector('[data-slot="tool-group-summary"]')?.textContent).toContain("Search · Fetch");
    const failed = view.getByRole("button", { name: "Fetch" });
    fireEvent.click(failed);
    expect(view.getByText("Timed out")).toBeTruthy();

    view.rerender(<ToolGroup variant="summary" tools={[]} />);
    expect(view.container.querySelector('[data-slot="tool-group-summary"]')).toBeNull();
  });
});
