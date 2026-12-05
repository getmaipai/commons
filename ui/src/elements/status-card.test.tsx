import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { StatusCard } from "./status-card";

afterEach(cleanup);

const MB = 1024 ** 2;
const GB = 1024 ** 3;

describe("StatusCard byte line", () => {
  test("neutral done uses the base surface while problem keeps its tint", () => {
    const v = render(<><StatusCard tone="neutral" kind="done" title="Ready" /><StatusCard tone="neutral" kind="problem" title="Issue" /></>);
    const [done, problem] = [...v.container.querySelectorAll("section")] as [HTMLElement, HTMLElement];
    expect(done.getAttribute("style")).toBe("background: var(--surface-2);");
    expect(problem.getAttribute("style")).toBe("background: var(--tint-problem);");
  });
  test("bytes line renders and updates", () => {
    const v = render(<StatusCard kind="progress" title="Downloading" bytes={{ done: 120 * MB, total: 1.2 * GB }} />);
    const line = v.container.querySelector("[data-slot=status-card-bytes]") as HTMLElement;
    expect(line.textContent).toBe("120 MB of 1.2 GB");
    expect(line.className).toContain("tabular-nums");
    v.rerender(<StatusCard kind="progress" title="Downloading" bytes={{ done: 600 * MB, total: 1.2 * GB }} />);
    expect(v.container.querySelector("[data-slot=status-card-bytes]")!.textContent).toBe("600 MB of 1.2 GB");
  });

  test("decimal bytes count in 1000s, so the line matches a title that quotes the store size", () => {
    const v = render(<StatusCard kind="progress" title="Downloading" bytes={{ done: 972_700_000, total: 19_443_246_692, decimal: true }} />);
    expect(v.container.querySelector("[data-slot=status-card-bytes]")!.textContent).toBe("972.7 MB of 19.4 GB");
  });

  test("bytes line without a total shows only what is done", () => {
    const v = render(<StatusCard kind="progress" title="Downloading" bytes={{ done: 120 * MB }} />);
    expect(v.container.querySelector("[data-slot=status-card-bytes]")!.textContent).toBe("120 MB");
  });

  test("no bytes prop draws no byte line", () => {
    const v = render(<StatusCard kind="progress" title="Downloading" />);
    expect(v.container.querySelector("[data-slot=status-card-bytes]")).toBeNull();
  });
});
