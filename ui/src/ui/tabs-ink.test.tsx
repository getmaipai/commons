import { afterEach, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { Tabs, TabsList, TabsTrigger } from "./tabs";

afterEach(cleanup);

// A switch is one pill inside its track: no underline, and the trigger paints no second pill or ring outside it.
test("an ink switch draws one pill: no underline, and a trigger the height of the track", () => {
  const view = render(
    <Tabs value="a"><TabsList variant="ink" aria-label="Mode"><TabsTrigger value="a">Browse</TabsTrigger><TabsTrigger value="b">Create</TabsTrigger></TabsList></Tabs>,
  );
  expect(view.container.querySelector('[data-slot="tabs-ink"]')?.children.length).toBe(0);
  const active = view.getByRole("tab", { name: "Browse" });
  expect(active.className).toContain("group-data-[variant=ink]/tabs-list:h-full");
  expect(active.className).not.toContain("group-data-[variant=ink]/tabs-list:data-[state=active]:bg-[var(--chip-press)]");
});
