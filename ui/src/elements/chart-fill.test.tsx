import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { Chart } from "./chart";

afterEach(cleanup);

const base = { label: "This week", value: "1.2M", points: [1, 3, 2, 5], visibleCount: 4 };
const root = (view: ReturnType<typeof render>) => view.container.querySelector('[data-slot="chart"]') as HTMLElement;
const label = (view: ReturnType<typeof render>) => view.container.querySelector('[data-slot="chart-label"]') as HTMLElement;

describe("Chart width and label face", () => {
  test("default keeps the max-w-sm card and the mono label", () => {
    const view = render(<Chart {...base} />);
    expect(root(view).className).toContain("max-w-sm");
    expect(root(view).getAttribute("data-width")).toBeNull();
    expect(label(view).className).toContain("font-mono");
  });
  test("width fill takes the whole container", () => {
    const view = render(<Chart {...base} width="fill" />);
    expect(root(view).className).toContain("max-w-none");
    expect(root(view).className).not.toContain("max-w-sm");
    expect(root(view).className).toContain("w-full");
    expect(root(view).getAttribute("data-width")).toBe("fill");
  });
  test("labelFace ui drops the monospace face", () => {
    const view = render(<Chart {...base} labelFace="ui" />);
    expect(label(view).className).not.toContain("font-mono");
    expect(label(view).textContent).toBe("This week");
  });
});
