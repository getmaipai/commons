import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { SidebarProvider } from "../src/ui/sidebar";
import { SidebarProvider as DashboardProvider } from "../src/dashboard/components/ui/sidebar";

afterEach(cleanup);
const wrapper = (root: HTMLElement) => root.querySelector('[data-slot="sidebar-wrapper"]')!.className.split(" ");

describe("SidebarProvider inside a sheet", () => {
  test("by default it is the fixed full-viewport shell", () => {
    const { container } = render(<SidebarProvider><p>rail</p></SidebarProvider>);
    expect(wrapper(container)).toContain("fixed");
    expect(wrapper(container)).toContain("h-svh");
  });
  test("contained: it takes its parent's height, so a footer stays inside a sheet", () => {
    const { container } = render(<SidebarProvider contained><p>rail</p></SidebarProvider>);
    expect(wrapper(container)).toContain("h-full");
    expect(wrapper(container)).not.toContain("fixed");
    expect(wrapper(container)).not.toContain("h-svh");
  });
});

describe("the dashboard SidebarProvider inside a sheet", () => {
  test("by default it is at least the viewport high", () => {
    const { container } = render(<DashboardProvider><p>rail</p></DashboardProvider>);
    expect(wrapper(container)).toContain("min-h-svh");
  });
  test("contained: it takes its parent's height", () => {
    const { container } = render(<DashboardProvider contained><p>rail</p></DashboardProvider>);
    expect(wrapper(container)).toContain("h-full");
    expect(wrapper(container)).toContain("min-h-0");
    expect(wrapper(container)).not.toContain("min-h-svh");
  });
});
