import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ChangedFiles } from "./changed-files";

afterEach(cleanup);
const file = (n: number) => ({ path: `src/f${n}.ts`, additions: n, deletions: n - 1 });

describe("ChangedFiles", () => {
  test("up to three files with counts, no 'All' button", () => {
    const { container, queryByText } = render(<ChangedFiles files={[file(1), file(2), file(3)]} />);
    const root = container.querySelector("[data-slot='changed-files']")!;
    expect(root.querySelectorAll("[data-slot='changed-file']").length).toBe(3);
    expect(root.textContent).toContain("src/f2.ts");
    expect(root.textContent).toContain("+2");
    expect(root.textContent).toContain("-1");
    expect(queryByText(/^All \d+ files$/)).toBeNull();
  });
  test("more than three shows three rows then 'All N files'", () => {
    const onOpen = mock((_p: string | null) => {});
    const { container, getByText } = render(<ChangedFiles files={[1, 2, 3, 4, 5].map(file)} onOpen={onOpen} />);
    expect(container.querySelectorAll("[data-slot='changed-file']").length).toBe(3);
    fireEvent.click(getByText("All 5 files"));
    expect(onOpen).toHaveBeenCalledWith(null);
  });
  test("clicking a row opens that path", () => {
    const onOpen = mock((_p: string | null) => {});
    const { container } = render(<ChangedFiles files={[file(1), file(2)]} onOpen={onOpen} />);
    fireEvent.click(container.querySelectorAll("[data-slot='changed-file']")[1]!);
    expect(onOpen).toHaveBeenCalledWith("src/f2.ts");
  });
  test("no files draws nothing", () => {
    const { container } = render(<ChangedFiles files={[]} />);
    expect(container.querySelector("[data-slot='changed-files']")).toBeNull();
  });
});
