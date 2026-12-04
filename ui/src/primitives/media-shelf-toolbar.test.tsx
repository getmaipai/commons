import { afterEach, describe, expect, test, mock } from "bun:test";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { MediaShelf } from "@/kit/primitives/MediaShelf";

afterEach(cleanup);

const rows = Array.from({ length: 8 }, (_, id) => ({ id: String(id), title: `Item ${id}` }));

describe("inline media shelf toolbar", () => {
  test("keeps select, sort and slider in one toolbar in DOM order", () => {
    const { container } = render(<MediaShelf items={rows.slice(0, 2)} getKey={(row) => row.id} getLabel={(row) => row.title} renderItem={() => null} layout="grid" toolbar="inline" selectOnClick={() => {}} sortControl={<button>Sort by</button>} sizeControl={{ size: 220, onChange: () => {} }} />);
    const toolbar = container.querySelector('[data-slot="media-shelf-toolbar"]')!;
    expect(toolbar).not.toBeNull();
    expect(toolbar.textContent).toContain("Select");
    expect(toolbar.textContent).toContain("Sort by");
    const select = [...toolbar.querySelectorAll("button")].find((button) => button.textContent?.includes("Select"))!;
    const sort = [...toolbar.querySelectorAll("button")].find((button) => button.textContent?.includes("Sort by"))!;
    const slider = toolbar.querySelector('[data-slot="card-size-slider"]')!;
    expect(slider).not.toBeNull();
    expect(Boolean(select.compareDocumentPosition(sort) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(sort.compareDocumentPosition(slider) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(container.querySelectorAll('[data-slot="media-shelf-toolbar"]')).toHaveLength(1);
  });

  test("omits the slider when size control is disabled", () => {
    const { container } = render(<MediaShelf items={rows.slice(0, 2)} getKey={(row) => row.id} renderItem={() => null} layout="grid" toolbar="inline" />);
    expect(container.querySelector('[data-slot="media-shelf-toolbar"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="media-shelf-toolbar"] [data-slot="card-size-slider"]')).toBeNull();
  });

  test("grid columns use auto fill", () => {
    const { getByRole } = render(<MediaShelf items={rows.slice(0, 2)} getKey={(row) => row.id} renderItem={() => null} layout="grid" />);
    expect(getByRole("list").className).toContain("auto-fill");
  });

  test("day group headings have no divider rules", () => {
    const { container } = render(<MediaShelf items={rows.slice(0, 2)} getKey={(row) => row.id} renderItem={() => null} layout="grid" groupBy={{ getKey: () => "today", label: () => "Today, 2 pictures" }} />);
    expect(container.querySelector('[data-slot="media-shelf-group-heading"]')).not.toBeNull();
    expect(container.querySelector('[data-slot="day-divider"]')).toBeNull();
    expect(container.querySelector('[data-slot="day-divider-rule"]')).toBeNull();
  });

  test("trailing action fills the short shelf only", () => {
    const onSelect = mock(() => {});
    const props = { getKey: (row: { id: string }) => row.id, renderItem: () => null, layout: "grid" as const, trailingAction: { label: "Make one", icon: "plus", onSelect } };
    const { container, rerender } = render(<MediaShelf {...props} items={rows.slice(0, 2)} />);
    const action = container.querySelector('[data-slot="media-shelf-trailing-action"]')!;
    expect(action).not.toBeNull();
    fireEvent.click(action.querySelector("button")!);
    expect(onSelect).toHaveBeenCalledTimes(1);
    rerender(<MediaShelf {...props} items={rows} />);
    expect(container.querySelector('[data-slot="media-shelf-trailing-action"]')).toBeNull();
  });

  test("selected tiles expose pressed state and selected ring", () => {
    const { getByRole } = render(<MediaShelf items={rows.slice(0, 1)} getKey={(row) => row.id} getLabel={(row) => row.title} renderItem={() => null} layout="grid" isSelected={() => true} onSelect={() => {}} />);
    const tile = getByRole("button", { name: "Item 0" });
    expect(tile.getAttribute("aria-pressed")).toBe("true");
    expect(tile.className).toContain("inset_0_0_0_2px_var(--primary)");
  });
});
