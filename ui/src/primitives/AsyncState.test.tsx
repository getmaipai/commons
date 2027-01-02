import { describe, expect, test, mock, afterEach } from "bun:test";
import { render, cleanup, fireEvent } from "@testing-library/react";
import { AsyncState } from "@/kit/primitives/AsyncState";

afterEach(cleanup);

describe("AsyncState", () => {
  test("shows a loading skeleton while data is undefined", () => {
    const { getByRole } = render(
      <AsyncState data={undefined} onRetry={() => {}}>
        {() => <p>never rendered</p>}
      </AsyncState>,
    );
    expect(getByRole("status")).toBeTruthy();
  });

  test("loadingShape page draws the hero and tile boxes instead of three bars", () => {
    const view = render(<AsyncState data={undefined} error={false} isFetching onRetry={() => {}} loadingShape="page">{() => null}</AsyncState>);
    expect(view.container.querySelector('[data-slot="page-skeleton"]')).not.toBeNull();
    cleanup();
    const bars = render(<AsyncState data={undefined} error={false} isFetching onRetry={() => {}}>{() => null}</AsyncState>);
    expect(bars.container.querySelector('[data-slot="page-skeleton"]')).toBeNull();
  });
  test("loadingShape rows draws one placeholder per row about to appear, at a settings row's height", () => {
    const view = render(<AsyncState data={undefined} error={false} isFetching onRetry={() => {}} loadingShape="rows" loadingRows={2}>{() => null}</AsyncState>);
    const rows = view.container.querySelectorAll('[data-slot="rows-skeleton-row"]');
    expect(rows.length).toBe(2);
    expect(rows[0]!.className).toContain("min-h-[60px]");
    expect(view.getByRole("status")).toBeTruthy();
    cleanup();
    const one = render(<AsyncState data={undefined} error={false} isFetching onRetry={() => {}} loadingShape="rows" loadingRows={1}>{() => null}</AsyncState>);
    expect(one.container.querySelectorAll('[data-slot="rows-skeleton-row"]').length).toBe(1);
  });
  test("shows the catalogue message and a retry button on error", () => {
    const onRetry = mock(() => {});
    const { getByText, getByRole } = render(
      <AsyncState data={undefined} error errorMessage="Couldn't connect. Check your internet connection." onRetry={onRetry}>
        {() => <p>never rendered</p>}
      </AsyncState>,
    );
    expect(getByText("Couldn't connect. Check your internet connection.")).toBeTruthy();
    fireEvent.click(getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  test("a row error is one compact line with no reserved height", () => {
    const { container, getByRole } = render(
      <AsyncState data={undefined} error errorLayout="row" errorMessage="Could not load this shelf." onRetry={() => {}}>
        {() => <p>never rendered</p>}
      </AsyncState>,
    );
    const wrap = container.querySelector('[data-slot="async-error"]')!;
    expect(wrap.getAttribute("data-layout")).toBe("row");
    expect(wrap.className).not.toContain("flex-1");
    expect(wrap.className).not.toContain("p-8");
    expect(container.querySelector('[data-slot="error-state"]')!.className).toContain("flex-wrap");
    expect(getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  test("a page error still centres in the free space by default", () => {
    const { container } = render(<AsyncState data={undefined} error onRetry={() => {}}>{() => <p>x</p>}</AsyncState>);
    expect(container.querySelector('[data-slot="async-error"]')!.className).toContain("flex-1");
  });

  test("shows the empty state when data is null", () => {
    const { getByText } = render(
      <AsyncState data={null} onRetry={() => {}} emptyText="Nothing remembered yet.">
        {() => <p>never rendered</p>}
      </AsyncState>,
    );
    expect(getByText("Nothing remembered yet.")).toBeTruthy();
  });

  test("shows the empty state when the loaded data is itself empty", () => {
    const { getByText } = render(
      <AsyncState data={[]} onRetry={() => {}} isEmpty={(rows: unknown[]) => rows.length === 0} emptyText="Nothing here.">
        {() => <p>never rendered</p>}
      </AsyncState>,
    );
    expect(getByText("Nothing here.")).toBeTruthy();
  });

  test("renders the real content once data has loaded", () => {
    const { getByText, queryByRole } = render(
      <AsyncState data={["Nova"]} onRetry={() => {}}>
        {(rows) => <p>{rows.join(", ")}</p>}
      </AsyncState>,
    );
    expect(getByText("Nova")).toBeTruthy();
    expect(queryByRole("status")).toBeNull();
  });

  // A code review (2026-09-05) caught a query's `isError` staying true
  // until a retry actually settles (TanStack Query's own behavior -
  // `refetch()` doesn't clear it early), which left a retry in flight
  // looking identical to not having retried at all: the same stale error
  // screen, no visual change, for however long the retry took.
  test("shows the loading skeleton, not the stale error, while a retry is in flight", () => {
    const { getByRole, queryByText } = render(
      <AsyncState data={undefined} error isFetching errorMessage="Couldn't connect." onRetry={() => {}}>
        {() => <p>never rendered</p>}
      </AsyncState>,
    );
    expect(getByRole("status")).toBeTruthy();
    expect(queryByText("Couldn't connect.")).toBeNull();
  });

  test("still shows the error once a failed query has settled and stopped fetching", () => {
    const { getByText } = render(
      <AsyncState data={undefined} error isFetching={false} errorMessage="Couldn't connect." onRetry={() => {}}>
        {() => <p>never rendered</p>}
      </AsyncState>,
    );
    expect(getByText("Couldn't connect.")).toBeTruthy();
  });
});
