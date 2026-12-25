// A two-option segmented switch that spans its column must survive large text on a phone:
// the items wrap onto a second line instead of pushing the row sideways, and a label wraps inside its item.
import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { ToggleGroup, ToggleGroupItem } from "@/kit/ui/toggle-group";

afterEach(cleanup);

describe("ToggleGroup fill at large text", () => {
  test("a fill group wraps its items and lets each label wrap inside its item", () => {
    const { container } = render(
      <ToggleGroup type="single" variant="segmented" fill aria-label="Who can use it">
        <ToggleGroupItem value="a">Just me</ToggleGroupItem>
        <ToggleGroupItem value="b">Everyone at home</ToggleGroupItem>
      </ToggleGroup>,
    );
    const group = container.querySelector('[data-slot="toggle-group"]') as HTMLElement;
    expect(group.className).toContain("flex-wrap");
    expect(group.className).toContain("min-w-0");
    for (const item of container.querySelectorAll('[data-slot="toggle-group-item"]')) {
      const cls = item.getAttribute("class") ?? "";
      expect(cls).toContain("whitespace-normal");
      expect(cls).toContain("max-w-full");
      expect(cls).toContain("flex-1");
    }
  });

  test("a plain group keeps its one-line labels and does not wrap", () => {
    const { container } = render(
      <ToggleGroup type="single" aria-label="Plain">
        <ToggleGroupItem value="a">A</ToggleGroupItem>
      </ToggleGroup>,
    );
    expect((container.querySelector('[data-slot="toggle-group"]') as HTMLElement).className).not.toContain("flex-wrap");
    expect((container.querySelector('[data-slot="toggle-group-item"]') as HTMLElement).className).not.toContain("whitespace-normal");
  });
});
