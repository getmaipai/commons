import { Fragment, useId, type MouseEvent, type PointerEventHandler, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { SettingsHeadingLevelContext } from "./headingLevel";
import type { SettingsKey } from "@maipai/spec/gen/ts/settings-key.js";
import { getIcon } from "@/kit/icons";
import { SidebarMenuButton, SidebarProvider } from "../dashboard/components/ui/sidebar";
import { SectionSidebar } from "../primitives/SectionSidebar";
import { cn } from "../dashboard/lib/utils";
import { Button } from "../ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { ToggleGroup, ToggleGroupItem } from "../ui/toggle-group";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbSeparator } from "../ui/breadcrumb";
import { resolveHref, childPages, pageChain, visibleGroups, type Section, type SettingsAreaDef, type SettingsViewer, type SettingsTab } from "./settingsAudience";
import { Item, ItemContent, ItemDescription, ItemTitle } from "../dashboard/components/ui/item";
import { i18n } from "@/kit/i18n";

const ArrowUpRight = getIcon("arrow-up-right");
const ChevronLeft = getIcon("chevron-left");
const ChevronRight = getIcon("chevron-right");
const PanelLeftOpen = getIcon("panel-left-open");
const PanelLeftClose = getIcon("panel-left-close");

export interface SettingsShellCollapsible {
  collapsed: boolean;
  peek?: boolean;
  onToggle: () => void;
  columnToggleRef?: RefObject<HTMLButtonElement | null>;
  headerToggleRef?: RefObject<HTMLButtonElement | null>;
  onPeekEnter?: PointerEventHandler<HTMLDivElement>;
  onPeekLeave?: PointerEventHandler<HTMLDivElement>;
  onPeekColumnEnter?: PointerEventHandler<HTMLDivElement>;
  onPeekColumnLeave?: PointerEventHandler<HTMLDivElement>;
}

/** What a click on the column asks the host to do. `section` opens one of
 * this area's own sections (a keys or view section); `link` leaves for
 * another page (an arrow row), with its href already resolved. */
export type SettingsNavigation =
  | { kind: "section"; sectionId: string; href: string }
  | { kind: "link"; sectionId: string; href: string };

export interface SettingsShellLabels {
  /** The persistent title at the top of the column, including during search. */
  columnTitle?: string;
  /** The search field's accessible name and placeholder. */
  search?: string;
  /** The page title while a search query is showing. */
  results?: string;
  /** The accessible description every arrow row carries. */
  opensAnotherPage?: string;
}

export interface SettingsShellProps {
  area: SettingsAreaDef;
  viewer: SettingsViewer;
  /** The registry, when the host has it: lets the shell hide a keys section
   * whose cards have no key to draw. Optional; audience rules apply either way. */
  registry?: readonly SettingsKey[];
  /** Optional current values for child page rows, keyed by page id. */
  pageValues?: Record<string, string>;
  honouredBy?: string;
  /** The open section's id. Absent: on a phone the column is shown on its own. */
  activeSection?: string;
  activePage?: string;
  onOpenPage?: (id: string) => void;
  onNavigate: (to: SettingsNavigation) => void;
  /** The real href for a section row, so a click is a link a person can
   * open in a new tab. Defaults to "#". */
  sectionHref?: (sectionId: string) => string;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  /** The phone back row ("<area title>") at the top of an open section. */
  onBack?: () => void;
  /** A host-provided destination row at the top of the column. */
  backLink?: ReactNode;
  /** Host content at the top of the column, above the menu rows, shown only
   * below `lg` (where the content pane is hidden until a section is open).
   * It scrolls with the menu and hides while searching. */
  phoneLead?: ReactNode;
  /** Place this shell flush beside a permanent 56 px app rail. */
  layout?: "default" | "docked";
  /** Controlled desktop column visibility; phone drill-in ignores it. */
  collapsible?: SettingsShellCollapsible;
  labels?: SettingsShellLabels;
  tabs?: SettingsTab[];
  tab?: string;
  onTabChange?: (id: string) => void;
  sides?: { value: string; options: { id: string; label: string }[]; label: string; onChange: (id: string) => void };
  trail?: { label: string; href?: string }[];
  /** The element the content pane renders as. "main" (default) is the
   * page's main landmark; a host that already has one (Home's rail
   * workspace) passes "section", which is a named region instead. */
  contentAs?: "main" | "section";
  /** The open section's content, or the search results. */
  children?: ReactNode;
}

function plainClick(e: MouseEvent): boolean {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

/** The one settings shell (RULES S4): a 288 px column (title, pill search,
 * grouped section rows, arrow rows that leave) beside a centred 728 px
 * content pane with its page title. Built from the dashboard Sidebar and
 * Item parts and the `--settings-*` tokens; the host passes the area (data),
 * the viewer, the open section and the content, and writes no layout.
 *
 * Below the kit's `lg` breakpoint it drills in, as a phone app does: with
 * no open section (and no search) the column fills the screen; an open
 * section shows its content alone under a back row. From `lg` up both sit
 * side by side. The column's own SidebarProvider takes no Cmd+B, so the app
 * rail's shortcut stays the rail's. */
export function SettingsShell({
  area,
  viewer,
  registry,
  pageValues,
  honouredBy,
  activeSection,
  activePage,
  onOpenPage,
  onNavigate,
  sectionHref,
  searchQuery,
  onSearchChange,
  onBack,
  backLink,
  phoneLead,
  layout = "default",
  collapsible,
  labels,
  tabs,
  tab,
  onTabChange,
  sides,
  trail,
  contentAs = "main",
  children,
}: SettingsShellProps) {
  const Content = contentAs;
  const describedId = useId();
  const searching = searchQuery.trim().length > 0;
  const groups = visibleGroups(area, viewer, registry, honouredBy);
  const active = groups.flatMap((g) => g.sections).find((s) => s.id === activeSection);
  const openPage = active?.pages?.find((p) => p.id === activePage);
  // The phone back row names where it goes: the step above on a detail page, else the area.
  const above = openPage && active ? (pageChain(active, openPage.id).at(-2)?.label ?? active.label) : undefined;
  const backLabel = trail && trail.length > 1 ? trail[trail.length - 2]!.label : (above ?? area.title);
  const searchLabel = labels?.search ?? i18n._({ id: "ui.Search", message: "Search" });
  const title = searching ? (labels?.results ?? i18n._({ id: "ui.Results", message: "Results" })) : (openPage?.label ?? active?.label ?? area.title);
  const showColumn = !active || searching;
  const showContent = Boolean(active) || searching;
  const collapsed = Boolean(collapsible?.collapsed);
  const peeking = collapsed && Boolean(collapsible?.peek);
  const mobileColumnClass = showColumn ? "flex" : "hidden";
  const desktopColumnClass = !collapsed || peeking ? "lg:flex" : "lg:hidden";
  const columnClass = cn(mobileColumnClass, desktopColumnClass);
  const hasColumn = showColumn || (!collapsed || peeking);

  function rowHref(section: Section): string {
    return section.kind === "link" ? resolveHref(section.href ?? "#", viewer) : (sectionHref?.(section.id) ?? "#");
  }

  function go(section: Section, e: MouseEvent) {
    if (!plainClick(e)) return;
    e.preventDefault();
    onNavigate({ kind: section.kind === "link" ? "link" : "section", sectionId: section.id, href: rowHref(section) });
  }

  const shell = (
    <SidebarProvider
      keyboardShortcut={false}
      data-slot="settings-shell"
      data-layout={layout}
      role={layout === "docked" ? "region" : undefined}
      aria-label={layout === "docked" ? area.title : undefined}
      className={cn(
        "h-full min-h-[var(--settings-shell-min-height)] min-w-0 flex-col bg-settings-page lg:flex-row",
        layout === "docked" && "fixed inset-y-0 left-[52px] right-0 z-10 h-svh w-auto",
      )}
    >
      <span id={describedId} className="sr-only">
        {labels?.opensAnotherPage ?? i18n._({ id: "ui.Opens another page", message: "Opens another page" })}
      </span>
      {collapsed && !peeking ? (
        <div
          aria-hidden
          data-slot="settings-sidebar-hover-zone"
          className={cn("absolute inset-y-0 start-0 z-20 hidden w-1.5 lg:block", layout !== "docked" && "relative")}
          onPointerEnter={collapsible?.onPeekEnter}
          onPointerLeave={collapsible?.onPeekLeave}
        />
      ) : null}
      <SectionSidebar
        sidebarProps={{
          id: "settings-column",
          "data-slot": "settings-column",
          "data-state": collapsed ? (peeking ? "peek" : "closed") : "open",
          inert: collapsed && !peeking,
          onPointerEnter: peeking ? collapsible?.onPeekColumnEnter : undefined,
          onPointerLeave: peeking ? collapsible?.onPeekColumnLeave : undefined,
          className: cn(
            "h-auto min-w-0 w-full self-stretch border-settings-column-divider bg-settings-column lg:h-full lg:w-(--settings-column-width) lg:border-r",
            columnClass,
            peeking && "lg:absolute lg:inset-y-0 lg:start-0 lg:z-30 lg:rounded-none lg:shadow-lg",
          ),
        }}
        headerTop={
          <>
            {collapsible && hasColumn ? <SettingsColumnToggle buttonRef={collapsible.columnToggleRef} collapsed={collapsed} peek={peeking} onToggle={collapsible.onToggle} /> : null}
            {backLink ? <div data-slot="settings-back-link">{backLink}</div> : null}
          </>
        }
        title={!(layout === "docked" && backLink) ? (labels?.columnTitle ?? area.title) : undefined}
        afterTitle={sides && sides.options.length >= 2 ? (
          <ToggleGroup type="single" variant="outline" value={sides.value} aria-label={sides.label} onValueChange={(id) => { if (id) sides.onChange(id); }} className="w-full px-2">
            {sides.options.map((option) => <ToggleGroupItem key={option.id} value={option.id} className="min-w-0 flex-1 data-[state=on]:bg-settings-selected data-[state=on]:font-semibold">{option.label}</ToggleGroupItem>)}
          </ToggleGroup>
        ) : undefined}
        search={{ value: searchQuery, onChange: onSearchChange, label: searchLabel }}
        contentClassName={cn(searching && "hidden lg:flex")}
        body={phoneLead ? <div data-slot="settings-phone-lead" className="px-2 pt-2 lg:hidden">{phoneLead}</div> : undefined}
        groups={groups.map((group) => ({
          id: group.label,
          label: group.label,
          items: group.sections.map((section) => ({
            id: section.id,
            label: section.label,
            icon: section.icon,
            href: rowHref(section),
            active: section.id === active?.id,
            kind: section.kind,
            describedBy: section.kind === "link" ? describedId : undefined,
            trailing: section.kind === "link" ? <ArrowUpRight aria-hidden className="size-3.5 text-settings-arrow" /> : undefined,
            onClick: (e: MouseEvent) => go(section, e),
          })),
        }))}
      />

      <Content
        data-slot="settings-content"
        // A11Y-DEBT-01: the docked shell is already a region named for the area; a second region with the same name fails landmark-unique.
        aria-label={layout === "docked" && title === area.title ? undefined : title}
        // The gutter is always kept: a page that grows past the window (a list that loads, a card that opens) must not move sideways when the scrollbar appears.
        className={cn("relative min-w-0 flex-1 self-stretch overflow-y-auto bg-settings-page [scrollbar-gutter:stable]", showContent ? "block" : "hidden lg:block")}
      >
        <div className="mx-auto flex w-full max-w-(--settings-content-max) flex-col px-6 pb-16 pt-4 lg:pt-(--settings-content-top)">
          {onBack ? (
            <SidebarMenuButton
              size="settings"
              onClick={onBack}
              className="mb-4 w-fit lg:hidden"
              data-slot="settings-back"
            >
              <ChevronLeft aria-hidden className="size-4" />
              <span>{backLabel}</span>
            </SidebarMenuButton>
          ) : null}
          <div data-slot="settings-content-header" className="sticky top-0 z-10 -mx-6 mb-10 bg-settings-page px-6">
          {trail?.length ? <Breadcrumb className="mb-2 hidden lg:block"><BreadcrumbList>{trail.map((item, index) => <Fragment key={`${item.label}-${index}`}>
            <BreadcrumbItem>{index === trail.length - 1 || !item.href ? <span aria-current={index === trail.length - 1 ? "page" : undefined} className="font-normal text-foreground">{item.label}</span> : <BreadcrumbLink href={item.href} className="relative before:absolute before:inset-x-0 before:inset-[min(0px,calc((100%-49px)/2))] before:content-['']">{item.label}</BreadcrumbLink>}</BreadcrumbItem>
            {index < trail.length - 1 ? <BreadcrumbSeparator /> : null}
          </Fragment>)}</BreadcrumbList></Breadcrumb> : null}
          <div className="relative flex items-start gap-2">
            {collapsible?.collapsed && !peeking ? <SettingsColumnToggle buttonRef={collapsible.headerToggleRef} collapsed onToggle={collapsible.onToggle} /> : null}
            <h1 className="text-section font-semibold">{title}</h1>
          </div>
          {tabs && tabs.length >= 2 ? (
            <div data-slot="settings-tabs-scroll" className="-mx-6 mt-2 overflow-x-auto overflow-y-hidden px-6 lg:overflow-visible lg:overflow-y-visible">
              <Tabs defaultValue={tabs[0]!.id} value={tab} onValueChange={(id) => { if (id) onTabChange?.(id); }}>
                <TabsList variant="pill" aria-label={i18n._({ id: "ui.{title} sections", message: "{title} sections", values: { title } })} className="min-w-max">
                  {tabs.map((item) => <TabsTrigger key={item.id} value={item.id} aria-controls={undefined} className="min-h-9">{item.label}</TabsTrigger>)}
                </TabsList>
              </Tabs>
            </div>
          ) : null}
          </div>
          <SettingsHeadingLevelContext.Provider value={2}>{children}</SettingsHeadingLevelContext.Provider>
          {!searching && active ? childPages(active, viewer, openPage?.id, registry, honouredBy).map((page) => (
            <Item key={page.id} size="setting" render={<button type="button" onClick={() => onOpenPage?.(page.id)} aria-label={[page.label, page.summary, pageValues?.[page.id]].filter(Boolean).join(": ")} />} className="w-full text-left"><ItemContent><ItemTitle>{page.label}</ItemTitle>{page.summary ? <ItemDescription>{page.summary}</ItemDescription> : null}</ItemContent>{pageValues?.[page.id] ? <span className="max-w-40 truncate text-sm text-settings-helper">{pageValues[page.id]}</span> : null}<ChevronRight aria-hidden className="size-4 shrink-0 text-settings-arrow" /></Item>
          )) : null}
        </div>
      </Content>
    </SidebarProvider>
  );
  return layout === "docked" && typeof document !== "undefined" ? createPortal(shell, document.body) : shell;
}

function SettingsColumnToggle({ collapsed, peek = false, onToggle, buttonRef }: { collapsed: boolean; peek?: boolean; onToggle: () => void; buttonRef?: RefObject<HTMLButtonElement | null> }) {
  const label = peek ? i18n._({ id: "ui.Keep settings sidebar open", message: "Keep settings sidebar open" }) : collapsed ? i18n._({ id: "ui.Show settings sidebar", message: "Show settings sidebar" }) : i18n._({ id: "ui.Hide settings sidebar", message: "Hide settings sidebar" });
  const Icon = collapsed && !peek ? PanelLeftOpen : PanelLeftClose;
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            ref={buttonRef}
            variant="ghost"
            size="icon-sm"
            data-slot="settings-sidebar-toggle"
            aria-label={label}
            aria-expanded={peek ? undefined : !collapsed}
            aria-controls="settings-column"
            aria-keyshortcuts="Meta+B Control+B"
            onClick={onToggle}
          >
            <Icon aria-hidden className="size-4.5" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">{label} <span className="ms-1 opacity-60">⌘/Ctrl+B</span></TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
