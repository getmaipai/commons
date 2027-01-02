import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, mock, test } from "bun:test";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { SettingsShell, type SettingsShellProps } from "./SettingsShell";
import { SidebarProvider, useSidebar } from "../dashboard/components/ui/sidebar";
import { ADMIN, ADULT, CHILD, REGISTRY, area } from "./settingsFixtures";

afterEach(cleanup);

function shell(over: Partial<SettingsShellProps> = {}) {
  const onNavigate = mock(() => {});
  const onSearchChange = mock((_q: string) => {});
  const view = render(
    <SettingsShell
      area={area("chat")}
      viewer={ADULT}
      registry={REGISTRY}
      honouredBy="home"
      activeSection="general"
      onNavigate={onNavigate}
      sectionHref={(id) => `/settings/chat/${id}`}
      searchQuery=""
      onSearchChange={onSearchChange}
      {...over}
    >
      <div>content</div>
    </SettingsShell>,
  );
  Object.assign(view, within(document.body));
  return { view, onNavigate, onSearchChange };
}

const column = (c: HTMLElement) => c.ownerDocument.body.querySelector("[data-slot=settings-column]") as HTMLElement;
const content = (c: HTMLElement) => c.ownerDocument.body.querySelector("[data-slot=settings-content]") as HTMLElement;

describe("SettingsShell column", () => {
  test("the scrolling content column keeps its scrollbar gutter, so a page that grows does not move sideways", () => {
    const { view } = shell();
    expect(content(view.container).className).toContain("[scrollbar-gutter:stable]");
  });

  test("child page values appear before the chevron and join the accessible name", () => {
    const custom = { ...area("chat"), sections: area("chat").sections.map((s) => s.id === "general" ? { ...s, pages: [{ id: "page-test", label: "Details", cards: [{ label: "Details", group: "household.notice", scope: "household" as const }] }] } : s) };
    const { view } = shell({ area: custom, activeSection: "general", pageValues: { "page-test": "Enabled" } });
    const row = view.getByRole("button", { name: "Details: Enabled" });
    expect(row.textContent).toContain("Enabled");
    expect(row.querySelector("svg.text-settings-arrow")).not.toBeNull();
  });

  test("a titled 288 px column: the area title, a pill search, the groups in order", () => {
    const { view } = shell();
    const col = column(view.container);
    expect(col.className).toContain("lg:w-(--settings-column-width)");
    expect(view.getByRole("heading", { level: 2 }).textContent).toBe("Chat settings");
    const search = view.getByRole("searchbox", { name: "Search" });
    expect(search.getAttribute("data-variant")).toBe("pill");
    const labels = [...col.querySelectorAll("[data-slot=sidebar-group-label]")].map((e) => e.textContent);
    expect(labels).toEqual(["Chat", "Related"]);
    const generalLabel = col.querySelector('[data-slot="sidebar-menu-button"] span.flex-1')!;
    // Area names are short, so a column row is one line (the default truncate stays as a last resort); wrapLabels is an opt-in of SectionSidebar.
    expect(generalLabel.className).toContain("truncate");
  });

  test("phoneLead sits in the column above the menu, and only below lg", () => {
    const { view } = shell({ activeSection: undefined, phoneLead: <div data-testid="lead">Warnings</div> });
    const lead = view.getByTestId("lead");
    const col = column(view.container);
    expect(col.contains(lead)).toBe(true);
    expect(lead.parentElement!.className).toContain("lg:hidden");
    const firstRow = col.querySelector("[data-slot=sidebar-menu-button]")!;
    expect(lead.compareDocumentPosition(firstRow) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test("hides a one-row group heading and keeps a two-row heading", () => {
    const custom = { ...area("chat"), groups: [{ label: "One", sections: ["general"] }, { label: "Two", sections: ["personalization", "voice"] }] };
    const { view } = shell({ area: custom });
    expect([...column(view.container).querySelectorAll("[data-slot=sidebar-group-label]")].map((x) => x.textContent)).toEqual(["Two"]);
  });

  test("the open row is the one marked data-active and aria-current", () => {
    const { view } = shell({ activeSection: "personalization" });
    const rows = [...column(view.container).querySelectorAll("[data-slot=sidebar-menu-button]")];
    const active = rows.filter((r) => r.hasAttribute("data-active"));
    expect(active).toHaveLength(1);
    expect(active[0]!.textContent).toBe("Personalization");
    expect(active[0]!.getAttribute("aria-current")).toBe("page");
    expect(active[0]!.getAttribute("data-size")).toBe("settings");
  });

  test("sides and trail are optional and render when provided", () => {
    const absent = shell().view;
    expect(absent.container.querySelector('[data-slot="toggle-group"]')).toBeNull();
    expect(absent.container.querySelector('[data-slot="breadcrumb"]')).toBeNull();
    cleanup();
    const onChange = mock((_id: string) => {});
    const { view } = shell({ sides: { value: "mine", options: [{ id: "mine", label: "Mine" }, { id: "household", label: "Household" }], label: "Settings scope", onChange }, trail: [{ label: "Settings", href: "/settings" }, { label: "General" }] });
    const sideItems = view.getByRole("radiogroup", { name: "Settings scope" }).querySelectorAll("[data-slot=toggle-group-item]");
    expect(sideItems).toHaveLength(2);
    expect(sideItems[0]?.getAttribute("data-state")).toBe("on");
    expect(sideItems[0]?.className).toContain("data-[state=on]:bg-settings-selected");
    fireEvent.click(view.getByRole("radio", { name: "Household" }));
    expect(onChange).toHaveBeenCalledWith("household");
    const nav = view.container.querySelector('[data-slot="breadcrumb"]')!;
    expect(nav.textContent).toContain("Settings");
    expect(nav.textContent).toContain("General");
    expect([...nav.querySelectorAll("a")].map((a) => a.textContent)).toEqual(["Settings"]);
  });

  test("only the sections the viewer may see are drawn", () => {
    const names = (v: ReturnType<typeof shell>["view"]) =>
      [...column(v.container).querySelectorAll("[data-slot=sidebar-menu-button]")].map((r) => r.textContent);
    const adult = shell().view;
    expect(names(adult)).toContain("Skills");
    expect(names(adult)).not.toContain("Household chat");
    cleanup();
    const child = shell({ viewer: CHILD }).view;
    expect(names(child)).not.toContain("Skills");
    cleanup();
    const admin = shell({ viewer: ADMIN }).view;
    expect(names(admin)).toContain("Household chat");
  });

  test("an arrow row carries the arrow and describes itself as opening another page", () => {
    const { view } = shell();
    const voice = view.getByText("Voice").closest("a")!;
    expect(voice.getAttribute("data-kind")).toBe("link");
    expect(voice.querySelector("svg.text-settings-arrow")).not.toBeNull();
    const desc = voice.getAttribute("aria-describedby")!;
    expect(view.container.querySelector(`#${CSS.escape(desc)}`)!.textContent).toBe("Opens another page");
    const general = within(column(view.container)).getByText("General").closest("a")!;
    expect(general.getAttribute("aria-describedby")).toBeNull();
    expect(general.querySelector("svg.text-settings-arrow")).toBeNull();
  });

  test("the accessible description is host copy when given", () => {
    const { view } = shell({ labels: { opensAnotherPage: "Opens a different page" } });
    const voice = view.getByText("Voice").closest("a")!;
    const desc = voice.getAttribute("aria-describedby")!;
    expect(view.container.querySelector(`#${CSS.escape(desc)}`)!.textContent).toBe("Opens a different page");
  });

  test("an additive backLink slot is rendered at the top of the docked column", () => {
    const { view } = shell({ layout: "docked", backLink: <a href="/chat">← Back to app</a> });
    const col = column(view.container);
    const back = col.querySelector('[data-slot="settings-back-link"]')!;
    expect(back.textContent).toBe("← Back to app");
    expect(back.compareDocumentPosition(view.getByRole("searchbox")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(view.getByRole("link", { name: "← Back to app" }).getAttribute("href")).toBe("/chat");
  });

  test("the docked settings column accepts a host title", () => {
    const { view } = shell({ layout: "docked", labels: { columnTitle: "Settings" } });
    expect(view.getByRole("heading", { level: 2 }).textContent).toBe("Settings");
  });
});

describe("SettingsShell navigation", () => {
  test("shows visible section pages and asks the host to open the selected page", () => {
    const custom = { ...area("chat"), sections: area("chat").sections.map((s) => s.id === "general" ? { ...s, pages: [{ id: "privacy", label: "Privacy", summary: "What Home may notice", cards: [{ label: "Privacy", group: "household.notice", scope: "household" as const }], min_role: "adult" as const }] } : s) };
    const onOpenPage = mock((_id: string) => {});
    const { view } = shell({ area: custom, activePage: undefined, onOpenPage });
    expect(view.getByText("What Home may notice")).toBeTruthy();
    fireEvent.click(view.getByText("Privacy").closest("button")!);
    expect(onOpenPage).toHaveBeenCalledWith("privacy");
  });

  const nested = () => {
    const base = area("chat");
    return { ...base, sections: base.sections.map((s) => s.id !== "general" ? s : { ...s, pages: [
      { id: "search", label: "Search" },
      { id: "advanced", label: "Advanced", parent: "search" },
      { id: "locked", label: "Locked", parent: "search", min_role: "admin" as const },
      { id: "empty", label: "Empty", parent: "search", cards: [{ label: "Nothing", group: "household.none", scope: "household" as const }] },
    ] }) };
  };

  test("a sub-page is listed on its parent page only, behind its gate, and never when it would be empty", () => {
    const top = shell({ area: nested() }).view;
    expect(within(content(top.container)).queryByRole("button", { name: "Advanced" })).toBeNull();
    cleanup();
    const onOpenPage = mock((_id: string) => {});
    const { view } = shell({ area: nested(), activePage: "search", onOpenPage });
    const pane = within(content(view.container));
    expect(pane.queryByRole("button", { name: "Locked" })).toBeNull();
    expect(pane.queryByRole("button", { name: "Empty" })).toBeNull();
    fireEvent.click(pane.getByRole("button", { name: "Advanced" }));
    expect(onOpenPage).toHaveBeenCalledWith("advanced");
  });

  test("the phone back row on a detail page names the step above it", () => {
    const back = (over: Partial<SettingsShellProps>) => {
      cleanup();
      const { view } = shell({ area: nested(), onBack: () => {}, ...over });
      return view.container.ownerDocument.body.querySelector("[data-slot=settings-back]")!.textContent;
    };
    const section = nested().sections.find((s) => s.id === "general")!.label;
    expect(back({})).toBe("Chat settings");
    expect(back({ activePage: "search" })).toBe(section);
    expect(back({ activePage: "advanced" })).toBe("Search");
    expect(back({ trail: [{ label: "Devices" }, { label: "Kitchen robot" }] })).toBe("Devices");
  });

  test("a click on a section asks the host to open it, with the real href", () => {
    const { view, onNavigate } = shell();
    const link = view.getByText("Personalization").closest("a")!;
    expect(link.getAttribute("href")).toBe("/settings/chat/personalization");
    fireEvent.click(link);
    expect(onNavigate).toHaveBeenCalledWith({ kind: "section", sectionId: "personalization", href: "/settings/chat/personalization" });
  });

  test("an arrow row navigates with its href, {self} resolved to the viewer", () => {
    const { view, onNavigate } = shell();
    fireEvent.click(view.getByText("Memories").closest("a")!);
    const call = (onNavigate.mock.calls[0] as unknown[])[0] as { kind: string; href: string };
    expect(call.kind).toBe("link");
    expect(call.href).toBe("/people/p1?tab=memories");
  });

  test("a modified click is left to the browser (new tab)", () => {
    const { view, onNavigate } = shell();
    fireEvent.click(view.getByText("Personalization").closest("a")!, { metaKey: true });
    expect(onNavigate).not.toHaveBeenCalled();
  });
});

describe("SettingsShell search and title", () => {
  test("draws accessible pill tabs and reports selected tab changes", () => {
    const onTabChange = mock((_id: string) => {});
    const tabs = [{ id: "overview", label: "Overview" }, { id: "models", label: "Models" }];
    const { view } = shell({ tabs, tab: "overview", onTabChange });
    const list = view.getByRole("tablist", { name: "General sections" });
    expect(list.getAttribute("data-variant")).toBe("pill");
    expect(view.getByRole("tab", { name: "Overview" }).getAttribute("aria-selected")).toBe("true");
    fireEvent.mouseDown(view.getByRole("tab", { name: "Models" }), { button: 0, ctrlKey: false });
    expect(onTabChange).toHaveBeenCalledWith("models");
    expect(view.container.querySelector('[data-slot="settings-tabs-scroll"]')?.className).toContain("overflow-x-auto");
    for (const trigger of Array.from(view.container.querySelectorAll('[role="tab"]'))) expect(trigger.hasAttribute("aria-controls")).toBe(false);
    expect(view.getByRole("tab", { name: "Overview" }).className).toContain("min-h-12");
  });

  test("does not draw tabs for absent or single tab props", () => {
    const absent = shell().view;
    expect(absent.container.querySelector('[data-slot="settings-tabs-scroll"]')).toBeNull();
    cleanup();
    const single = shell({ tabs: [{ id: "only", label: "Only" }] }).view;
    expect(single.container.querySelector('[data-slot="settings-tabs-scroll"]')).toBeNull();
  });

  test("props absent preserve the existing content header without a tabs wrapper", () => {
    const { view } = shell();
    expect(view.container.querySelector('[data-slot="settings-tabs-scroll"]')).toBeNull();
    expect(view.getByRole("heading", { level: 1 }).textContent).toBe("General");
  });

  test("typing reports the query; Escape clears it", () => {
    const { view, onSearchChange } = shell({ searchQuery: "photo" });
    const box = view.getByRole("searchbox", { name: "Search" });
    fireEvent.change(box, { target: { value: "photos" } });
    expect(onSearchChange).toHaveBeenCalledWith("photos");
    fireEvent.keyDown(box, { key: "Escape" });
    expect(onSearchChange).toHaveBeenLastCalledWith("");
  });

  test("the page title is the open section; a query makes it Results (host copy allowed)", () => {
    const open = shell({ activeSection: "personalization" }).view;
    expect(open.getByRole("heading", { level: 1 }).textContent).toBe("Personalization");
    cleanup();
    const results = shell({ searchQuery: "x" }).view;
    expect(results.getByRole("heading", { level: 1 }).textContent).toBe("Results");
    cleanup();
    const custom = shell({ searchQuery: "x", labels: { results: "Search results" } }).view;
    expect(custom.getByRole("heading", { level: 1 }).textContent).toBe("Search results");
  });

  test("the content slot shows the children", () => {
    const { view } = shell();
    expect(content(view.container).textContent).toContain("content");
  });
});

describe("SettingsShell layout: two panes from lg, a drill-in below", () => {
  test("with a section open: both panes from lg; on a phone only the content, with a back row", () => {
    const onBack = mock(() => {});
    const { view } = shell({ onBack });
    expect(column(view.container).className).toContain("hidden lg:flex");
    expect(content(view.container).className).toContain("block");
    expect(content(view.container).className).not.toContain("hidden");
    const back = view.container.querySelector("[data-slot=settings-back]") as HTMLElement;
    expect(back.className).toContain("lg:hidden");
    expect(back.textContent).toBe("Chat settings");
    fireEvent.click(back);
    expect(onBack).toHaveBeenCalled();
  });

  test("with no section open: on a phone only the column; from lg both", () => {
    const { view } = shell({ activeSection: undefined });
    expect(column(view.container).className).toContain("flex");
    expect(column(view.container).className).not.toContain("hidden");
    expect(content(view.container).className).toContain("hidden lg:block");
    expect(view.getByRole("heading", { level: 1 }).textContent).toBe("Chat settings");
  });

  test("while searching on a phone: the search field stays, the section list gives way to the results", () => {
    const { view } = shell({ searchQuery: "photo" });
    expect(column(view.container).className).not.toContain("hidden lg:flex");
    expect(content(view.container).className).not.toContain("hidden");
    const list = column(view.container).querySelector("[data-slot=sidebar-content]") as HTMLElement;
    expect(list.className).toContain("hidden lg:flex");
  });

  test("the content pane is a 728 px centred column with the page-title top room", () => {
    const { view } = shell();
    const inner = content(view.container).firstElementChild as HTMLElement;
    expect(inner.className).toContain("max-w-(--settings-content-max)");
    expect(inner.className).toContain("mx-auto");
    expect(inner.className).toContain("lg:pt-(--settings-content-top)");
  });

  test("docked layout escapes the workspace gutter and stays aligned after the 56 px app rail", () => {
    const { view } = shell({ layout: "docked" });
    const root = document.body.querySelector('[data-slot="settings-shell"]') as HTMLElement;
    expect(root.getAttribute("data-layout")).toBe("docked");
    expect(root.getAttribute("role")).toBe("region");
    expect(root.getAttribute("aria-label")).toBe("Chat settings");
    expect(root.className).toContain("fixed");
    expect(root.className).toContain("left-[52px]");
    expect(root.className).toContain("w-auto");
    expect(root.parentElement).toBe(document.body);
    expect(content(view.container).firstElementChild?.className).toContain("max-w-(--settings-content-max)");
  });

  test("a collapsible dock toggles from the column and content header and supports peek", () => {
    const onToggle = mock(() => {});
    const onPointerEnter = mock(() => {});
    const { view, rerender } = (() => {
      const base = shell({
        layout: "docked",
        collapsible: { collapsed: false, onToggle, onPeekEnter: onPointerEnter },
      });
      return { ...base, rerender: (props: Partial<SettingsShellProps>) => base.view.rerender(
        <SettingsShell area={area("chat")} viewer={ADULT} registry={REGISTRY} activeSection="general" onNavigate={() => {}} searchQuery="" onSearchChange={() => {}} {...props}><div>content</div></SettingsShell>,
      ) };
    })();
    const openControl = view.getByRole("button", { name: "Hide settings sidebar" });
    fireEvent.click(openControl);
    expect(onToggle).toHaveBeenCalledTimes(1);

    rerender({ layout: "docked", collapsible: { collapsed: true, onToggle, onPeekEnter: onPointerEnter } });
    expect(view.getByRole("button", { name: "Show settings sidebar" })).toBeTruthy();
    const zone = document.body.querySelector('[data-slot="settings-sidebar-hover-zone"]')!;
    fireEvent.pointerEnter(zone, { pointerType: "mouse" });
    expect(onPointerEnter).toHaveBeenCalledTimes(1);

    rerender({ layout: "docked", collapsible: { collapsed: true, peek: true, onToggle, onPeekEnter: onPointerEnter } });
    expect(column(document.body).getAttribute("data-state")).toBe("peek");
  });
});

describe("SettingsShell keyboard", () => {
  function Probe({ id }: { id: string }) {
    const { open } = useSidebar();
    return <span data-testid={id}>{open ? "open" : "closed"}</span>;
  }

  test("the shell's own SidebarProvider does not take the app rail's Cmd+B", () => {
    const view = render(
      <SidebarProvider>
        <Probe id="rail" />
        <SettingsShell
          area={area("chat")}
          viewer={ADULT}
          activeSection="general"
          onNavigate={() => {}}
          searchQuery=""
          onSearchChange={() => {}}
        >
          <Probe id="settings" />
        </SettingsShell>
      </SidebarProvider>,
    );
    expect(view.getByTestId("rail").textContent).toBe("open");
    expect(view.getByTestId("settings").textContent).toBe("open");
    fireEvent.keyDown(window, { key: "b", metaKey: true });
    expect(view.getByTestId("rail").textContent).toBe("closed");
    expect(view.getByTestId("settings").textContent).toBe("open");
  });
});

describe("SettingsShell phone full bleed (KIT-QA-01)", () => {
  test("tokens.css drops the rail body's padding around the default shell below lg, and defines the header height", () => {
    const css = readFileSync(resolve(import.meta.dir, "../tokens.css"), "utf8");
    const at = css.indexOf('[data-slot="rail-body"]:has([data-slot="settings-shell"][data-layout="default"])');
    expect(at).toBeGreaterThan(0);
    expect(css.slice(css.lastIndexOf("@media", at), at)).toContain("max-width: 1023.98px");
    expect(css.slice(at, at + 200)).toContain("padding-inline: 0");
    expect(css).toContain("--phone-header-height: 3.5rem");
  });
});
