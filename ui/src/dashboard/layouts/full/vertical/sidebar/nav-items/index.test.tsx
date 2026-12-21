import { afterEach, describe, expect, test } from "bun:test";
import { cleanup, render } from "@testing-library/react";
import { HomeIcon } from "lucide-react";
import { SidebarProvider } from "../../../../../components/ui/sidebar";
import { TooltipProvider } from "../../../../../components/ui/tooltip";
import NavItem from ".";

afterEach(cleanup);

const item = { name: "Home", url: "/", icon: HomeIcon };

describe("NavItem count", () => {
  test("shows the caller's count with its accessible label", () => {
    const { getByLabelText } = render(
      <TooltipProvider><SidebarProvider><NavItem item={item} hasChildren={false} count="9+" countLabel="9 or more approvals waiting" /></SidebarProvider></TooltipProvider>,
    );
    expect(getByLabelText("9 or more approvals waiting").textContent).toBe("9+");
  });

  test("renders no count when omitted", () => {
    const { queryByLabelText } = render(
      <TooltipProvider><SidebarProvider><NavItem item={item} hasChildren={false} /></SidebarProvider></TooltipProvider>,
    );
    expect(queryByLabelText("Approvals waiting")).toBeNull();
  });
});
