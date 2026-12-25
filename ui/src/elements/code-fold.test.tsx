// CHAT-14: long fenced code blocks fold to their first 12 lines.
import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { SyntaxHighlighter } from "./shiki-highlighter";

afterEach(cleanup);

const lines = (n: number) => Array.from({ length: n }, (_, i) => `line ${i + 1}`).join("\n");

describe("code block fold (CHAT-14)", () => {
  test("a block of 20 lines or fewer is unchanged", () => {
    const { container, queryByRole } = render(<SyntaxHighlighter code={lines(20)} language="text" fold />);
    expect(queryByRole("button")).toBeNull();
    expect(container.querySelector("[data-folded]")).toBeNull();
  });

  test("a block of 21 lines folds with a Show all control", () => {
    const { container, getByRole } = render(<SyntaxHighlighter code={lines(21)} language="text" fold />);
    const button = getByRole("button", { name: "Show all 21 lines" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelector("[data-folded]")).toBeTruthy();
  });

  test("more than 1200 characters in 14 lines also folds", () => {
    const code = Array.from({ length: 14 }, () => "x".repeat(100)).join("\n");
    const { getByRole } = render(<SyntaxHighlighter code={code} language="text" fold />);
    expect(getByRole("button", { name: "Show all 14 lines" })).toBeTruthy();
  });

  test("a long single line is not folded (nothing to hide)", () => {
    const { queryByRole } = render(<SyntaxHighlighter code={"x".repeat(2000)} language="text" fold />);
    expect(queryByRole("button")).toBeNull();
  });

  test("expand and collapse toggle aria-expanded and the label", () => {
    const { container, getByRole } = render(<SyntaxHighlighter code={lines(30)} language="text" fold />);
    fireEvent.click(getByRole("button", { name: "Show all 30 lines" }));
    const less = getByRole("button", { name: "Show less" });
    expect(less.getAttribute("aria-expanded")).toBe("true");
    expect(container.querySelector("[data-folded]")).toBeNull();
    fireEvent.click(less);
    expect(getByRole("button", { name: "Show all 30 lines" }).getAttribute("aria-expanded")).toBe("false");
  });

  test("the full code stays in the DOM while folded", () => {
    const { container } = render(<SyntaxHighlighter code={lines(30)} language="text" fold />);
    expect(container.textContent).toContain("line 30");
  });

  test("while streaming nothing folds, and it folds when streaming ends", () => {
    const { queryByRole, rerender, getByRole } = render(<SyntaxHighlighter code={lines(30)} language="text" fold streaming />);
    expect(queryByRole("button")).toBeNull();
    rerender(<SyntaxHighlighter code={lines(30)} language="text" fold />);
    expect(getByRole("button", { name: "Show all 30 lines" })).toBeTruthy();
  });

  test("without the fold prop a long block is never folded", () => {
    const { queryByRole } = render(<SyntaxHighlighter code={lines(30)} language="text" />);
    expect(queryByRole("button")).toBeNull();
  });

  test("folded state is per block", () => {
    const { getAllByRole } = render(<><SyntaxHighlighter code={lines(30)} language="text" fold /><SyntaxHighlighter code={lines(40)} language="text" fold /></>);
    fireEvent.click(getAllByRole("button")[0]!);
    expect(getAllByRole("button")[0]!.getAttribute("aria-expanded")).toBe("true");
    expect(getAllByRole("button")[1]!.getAttribute("aria-expanded")).toBe("false");
  });

  test("the folded height ends at line 12 and never reveals a slice of line 13", () => {
    const { container } = render(<SyntaxHighlighter code={lines(30)} language="text" fold />);
    const body = container.querySelector("[data-folded]") as HTMLElement;
    // 12 lines at 13px / 1.625 leading plus only the block's 0.875rem top padding: the 0.875rem bottom padding would show the top of line 13.
    expect(body.style.maxHeight).toBe("calc(12 * 1.625 * 13px + 0.875rem)");
  });
});
