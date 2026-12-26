import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/kit/ui/drawer";

afterEach(cleanup);

describe("DrawerContent safe area", () => {
  test("a bottom drawer keeps the home-indicator inset clear; other directions do not", () => {
    render(
      <Drawer open direction="bottom">
        <DrawerContent>
          <DrawerTitle>Details</DrawerTitle>
          <DrawerDescription>More</DrawerDescription>
        </DrawerContent>
      </Drawer>,
    );
    const cls = (document.body.querySelector("[data-slot=drawer-content]") as HTMLElement).className;
    expect(cls).toContain("data-[vaul-drawer-direction=bottom]:pb-[env(safe-area-inset-bottom)]");
    expect(cls).not.toContain("data-[vaul-drawer-direction=right]:pb-[env(safe-area-inset-bottom)]");
  });
});
