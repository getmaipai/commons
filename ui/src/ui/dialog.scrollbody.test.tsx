import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "./dialog";

afterEach(cleanup);

test("scroll=body caps the dialog at the viewport, pins header and footer and scrolls only the body", () => {
  render(
    <Dialog open>
      <DialogContent scroll="body">
        <DialogHeader><DialogTitle>Title</DialogTitle></DialogHeader>
        <DialogBody>content</DialogBody>
        <DialogFooter>buttons</DialogFooter>
      </DialogContent>
    </Dialog>,
  );
  const c = document.body.querySelector<HTMLElement>("[data-slot='dialog-content']")!;
  expect(c.className).toContain("max-h-[calc(100dvh-2rem)]");
  expect(c.className).toContain("overflow-hidden");
  expect(c.className).toContain("flex-col");
  expect(c.className).toContain("[&>[data-slot=dialog-body]]:overflow-y-auto");
  expect(c.className).toContain("[&>[data-slot=dialog-header]]:shrink-0");
  expect(c.className).toContain("[&>[data-slot=dialog-footer]]:shrink-0");
});

test("default scroll is unchanged", () => {
  render(<Dialog open><DialogContent><DialogTitle>T</DialogTitle></DialogContent></Dialog>);
  const c = document.body.querySelector<HTMLElement>("[data-slot='dialog-content']")!;
  expect(c.className).not.toContain("overflow-hidden");
  expect(c.className).toContain("grid");
});
