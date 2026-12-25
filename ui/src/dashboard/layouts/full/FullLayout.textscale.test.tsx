// A phone at 200% text: the page header may not sit under the floating menu button (3rem wide, so it grows with the text)
// and its title and actions wrap onto more lines instead of running past the screen edge.
import { afterEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { cleanup, render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import FullLayout from "./FullLayout";
import { TooltipProvider } from "../../components/ui/tooltip";
import { useHeaderExtra } from "./vertical/header/HeaderExtraContext";

afterEach(cleanup);

function PageTitle() { return <span>Settings</span>; }
function PageActions() { return <button type="button">Bell</button>; }
function Titled() {
  useHeaderExtra(PageTitle, PageActions);
  return <div>Page</div>;
}

describe("rail page header at large text", () => {
  test("the header wraps and grows past its minimum height instead of holding a fixed one", () => {
    const view = render(<MemoryRouter initialEntries={["/s"]}><TooltipProvider><Routes><Route element={<FullLayout rail />}><Route path="/s" element={<Titled />} /></Route></Routes></TooltipProvider></MemoryRouter>);
    const cls = (view.container.querySelector('[data-slot="rail-page-header"]') as HTMLElement).className;
    expect(cls).toContain("flex-wrap");
    expect(cls).toContain("min-h-[var(--header-h)]");
    expect(cls).not.toMatch(/(^|\s)h-\[var\(--header-h\)\]/);
  });

  test("the space kept for the menu button is in rem, the unit the button is drawn in", () => {
    const css = readFileSync(new URL("../../../tokens.css", import.meta.url), "utf8");
    expect(css).toMatch(/--phone-menu-clear:\s*calc\(4rem \+ 8px\)/);
    expect(css).toMatch(/--phone-menu-band:\s*calc\(3rem \+ 16px\)/);
  });
});
