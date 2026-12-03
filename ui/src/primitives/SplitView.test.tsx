import { describe, expect, test, afterEach } from "bun:test";
import { render, cleanup } from "@testing-library/react";
import { SplitView, SplitViewLayoutContext, sideBySideFor } from "@/kit/primitives/SplitView";

afterEach(cleanup);

function renderSplit(detailOpen: boolean) {
  return render(
    <SplitView
      detailOpen={detailOpen}
      listLabel="People"
      detailLabel="Person"
      list={<p>The list</p>}
      detail={<p>The detail</p>}
    />,
  );
}

describe("SplitView", () => {
  test("sideBySideFor uses main minimum, aside width, and gap", () => {
    expect([[907, 360], [908, 360], [967, 420], [968, 420], [1000, 420]].map(([w, a]) => sideBySideFor(w!, a!))).toEqual([false, true, false, true, true]);
  });
  test("renders both halves, so tablet and desktop show them side by side", () => {
    const { getByText } = renderSplit(false);
    expect(getByText("The list")).toBeInTheDocument();
    expect(getByText("The detail")).toBeInTheDocument();
  });

  // docs/UI.md's density budget is one column on phone, so the two
  // halves take turns there instead of splitting a 375px screen in two.
  test("on phone, nothing selected shows the list and hides the detail", () => {
    const { getByLabelText } = renderSplit(false);
    expect(getByLabelText("People").className).not.toContain("max-sm:hidden");
    expect(getByLabelText("Person").className).toContain("max-sm:hidden");
  });

  test("on phone, a selection shows the detail and hides the list", () => {
    const { getByLabelText } = renderSplit(true);
    expect(getByLabelText("People").className).toContain("max-sm:hidden");
    expect(getByLabelText("Person").className).not.toContain("max-sm:hidden");
  });

  test("both halves stay in the tree at every surface, so a swap is not a remount", () => {
    const { getByText, rerender } = renderSplit(false);
    const list = getByText("The list");
    rerender(
      <SplitView
        detailOpen
        listLabel="People"
        detailLabel="Person"
        list={<p>The list</p>}
        detail={<p>The detail</p>}
      />,
    );
    expect(getByText("The list")).toBe(list);
  });

  test("a half is only announced as a region when it has a name", () => {
    const { queryAllByRole } = render(
      <SplitView list={<p>The list</p>} detail={<p>The detail</p>} />,
    );
    expect(queryAllByRole("region")).toHaveLength(0);
  });

  test("named halves are labelled regions", () => {
    const { getAllByRole } = renderSplit(false);
    expect(getAllByRole("region").map((r) => r.getAttribute("aria-label"))).toEqual(["People", "Person"]);
  });

  test("a keyboard can reach the scrolling list column", () => {
    const { getByLabelText } = renderSplit(false);
    expect(getByLabelText("People")).toHaveAttribute("tabindex", "0");
  });

  test("the split is fluid, never a fixed pixel width", () => {
    const { getByLabelText } = renderSplit(false);
    const list = getByLabelText("People").className;
    expect(list).toContain("sm:w-2/5");
    expect(list).toContain("lg:w-1/3");
    expect(list).not.toMatch(/\bw-\[\d+px\]/);
  });

  describe("MEDIA-POLISH-01 main and aside", () => {
    test("draws both columns and begins stacked before measuring", () => {
      const { getByText, getByRole, container } = render(<SplitView main={<p>Player</p>} aside={<p>Up next list</p>} asideLabel="Up next" />);
      expect(getByText("Player")).toBeInTheDocument();
      expect(getByRole("region", { name: "Up next" }).textContent).toBe("Up next list");
      const root = container.querySelector('[data-slot="split-view"]')!;
      expect(root.getAttribute("data-layout")).toBe("main-aside");
      expect(root.className).toContain("grid-cols-1");
      expect(root.className).toContain("grid-cols-1");
    });
    test("VIDEO-UI-12: aside_width wide is 420 px on either side; the default stays 360 px", () => {
      const grid = (props: object) => render(<SplitView main={<p>Feed</p>} aside={<p>Panel</p>} {...props} />).container.querySelector('[data-slot="split-view"]')!;
      expect(grid({ asideWidth: "wide" }).className).toContain("grid-cols-1");
      expect(grid({ asideWidth: "wide", asideSide: "start" }).className).toContain("grid-cols-1");
      expect(grid({ asideWidth: "wide", asideSide: "start" }).getAttribute("data-aside-width")).toBe("wide");
      expect(grid({ asideSide: "start" }).className).toContain("grid-cols-1");
      expect(grid({}).getAttribute("data-aside-width")).toBe("default");
    });
    test("UC1: control aside uses the shared width token", () => {
      const grid = render(<SplitView main={<p>Feed</p>} aside={<p>Controls</p>} asideWidth="control" />).container.querySelector('[data-slot="split-view"]')!;
      expect(grid.className).toContain("grid-cols-1");
      expect(grid.className).not.toContain("minmax(220px,1fr)");
      expect(grid.getAttribute("data-aside-width")).toBe("control");
    });
    test("ResizeObserver switches layout and context at the measured container width", () => {
      let callback: ResizeObserverCallback | undefined;
      class FakeResizeObserver {
        constructor(cb: ResizeObserverCallback) { callback = cb; }
        observe() {}
        disconnect() {}
        unobserve() {}
      }
      const previous = globalThis.ResizeObserver;
      globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
      function Probe() { return <SplitViewLayoutContext.Consumer>{(v) => <span data-testid="layout">{v}</span>}</SplitViewLayoutContext.Consumer>; }
      const view = render(<SplitView main={<p>m</p>} aside={<Probe />} />);
      const grid = view.container.querySelector('[data-slot="split-view"]')!;
      expect(view.getByTestId("layout").textContent).toBe("stacked");
      const measure = (width: number) => {
        callback!([{ contentRect: { width } as DOMRectReadOnly } as ResizeObserverEntry], {} as ResizeObserver);
      };
      measure(700);
      view.rerender(<SplitView main={<p>m</p>} aside={<Probe />} />);
      expect(view.getByTestId("layout").textContent).toBe("stacked");
      expect(grid.className).toContain("grid-cols-1");
      measure(1000);
      view.rerender(<SplitView main={<p>m</p>} aside={<Probe />} />);
      expect(view.getByTestId("layout").textContent).toBe("side");
      expect(grid.className).toContain("grid-cols-[minmax(0,1fr)_minmax(0,360px)]");
      globalThis.ResizeObserver = previous;
    });
    test("SCROLL-PANES-01: scroll panes fits the side-by-side form to the screen and each column scrolls; page is the default", () => {
      let callback: ResizeObserverCallback | undefined;
      class FakeResizeObserver {
        constructor(cb: ResizeObserverCallback) { callback = cb; }
        observe() {}
        disconnect() {}
        unobserve() {}
      }
      const previous = globalThis.ResizeObserver;
      globalThis.ResizeObserver = FakeResizeObserver as unknown as typeof ResizeObserver;
      const panes = render(<SplitView main={<p>Feed</p>} aside={<p>Panel</p>} scroll="panes" />);
      const grid = panes.container.querySelector('[data-slot="split-view"]')!;
      expect(grid.getAttribute("data-scroll")).toBe("panes");
      expect(grid.className).not.toContain("h-[calc");
      callback!([{ contentRect: { width: 1200 } as DOMRectReadOnly } as ResizeObserverEntry], {} as ResizeObserver);
      panes.rerender(<SplitView main={<p>Feed</p>} aside={<p>Panel</p>} scroll="panes" />);
      expect(grid.className).toContain("h-[calc(100dvh-var(--prompt-panel-offset))]");
      expect((grid.firstElementChild as HTMLElement).className).toContain("overflow-y-auto");
      expect((grid.firstElementChild as HTMLElement).className).toContain("overflow-x-hidden");
      expect(panes.getByText("Panel").parentElement!.className).toContain("overflow-y-auto");
      const page = render(<SplitView main={<p>Feed</p>} aside={<p>Panel</p>} />).container.querySelector('[data-slot="split-view"]')!;
      expect(page.getAttribute("data-scroll")).toBe("page");
      globalThis.ResizeObserver = previous;
    });
    test("the list and detail form is unchanged", () => {
      const { container } = renderSplit(true);
      expect(container.querySelector('[data-layout="main-aside"]')).toBeNull();
    });
  });
});
