import { useEffect, useRef, type ReactNode } from "react";
import { useBreakpoint } from "@/kit/hooks/useBreakpoint";
import { Pin, X } from "lucide-react";
import { Button } from "@/kit/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/kit/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/kit/ui/tabs";
import { i18n } from "@/kit/i18n";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/kit/dashboard/components/ui/dropdown-menu";

export interface RightPaneTab { id: string; label: string; content: ReactNode; }

export interface RightPaneProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pinned: boolean;
  onPinnedChange: (pinned: boolean) => void;
  companionTab: RightPaneTab;
  tabs?: RightPaneTab[];
  activeTab: string;
  onActiveTabChange: (id: string) => void;
  title?: ReactNode;
  headerActions?: ReactNode;
  avatar: ReactNode;
  pinLabel: string;
  closeLabel: string;
  label: string;
  /** The desktop pane's width as a CSS length. Default 22rem (352px); the Code pane passes 25rem. Sets `--right-pane-width`. */
  width?: string;
  /** On a phone, take the whole screen: a labeled Close in the top row, safe-area padding at both edges, 44px touch targets. Off by default (the 22rem sheet). */
  phoneFullScreen?: boolean;
  overflowTabs?: string[];
  maxVisibleTabs?: number;
  /** Lets the person drag the pane's left edge (arrow keys too) on a desktop. Called with the new width in pixels, or `null` on a double-click, which asks for `width` back. */
  onWidthChange?: (px: number | null) => void;
  /** Accessible name of the drag edge. */
  resizeLabel?: string;
}

/** The narrowest a dragged pane may be. */
export const RIGHT_PANE_MIN_PX = 320;

export function RightPane({ open, onOpenChange, pinned, onPinnedChange, companionTab, tabs = [], activeTab, onActiveTabChange, title, headerActions, avatar, pinLabel, closeLabel, label, overflowTabs, maxVisibleTabs, width, phoneFullScreen = false, onWidthChange, resizeLabel }: RightPaneProps) {
  const phone = useBreakpoint().tier === "phone";
  const full = phone && phoneFullScreen;
  const allTabs = [companionTab, ...tabs];
  const selected = allTabs.some((tab) => tab.id === activeTab) ? activeTab : companionTab.id;
  const hidden = allTabs.filter((tab, index) => (overflowTabs?.includes(tab.id) ?? (maxVisibleTabs !== undefined && index >= maxVisibleTabs)) && tab.id !== selected);
  const visible = allTabs.filter((tab) => !hidden.includes(tab));
  useEffect(() => {
    if (selected !== activeTab) onActiveTabChange(companionTab.id);
  }, [activeTab, companionTab.id, onActiveTabChange, selected]);
  // At large text sizes the tab row overflows and the active tab can sit past
  // the edge. Keep it in view on first render and whenever the selection moves.
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const trigger = listRef.current?.querySelector<HTMLElement>(`[role="tab"][data-state="active"]`) ?? listRef.current?.querySelector<HTMLElement>(`[aria-selected="true"]`);
    if (trigger && typeof trigger.scrollIntoView === "function") trigger.scrollIntoView({ inline: "nearest", block: "nearest" });
  }, [selected]);
  const panel = <>
    <header className={full ? "flex min-h-14 shrink-0 items-center gap-2 border-b border-sidebar-border ps-4 pe-3 pt-[env(safe-area-inset-top)]" : "flex h-14 shrink-0 items-center gap-2 border-b border-sidebar-border ps-4 pe-3"}>
      <div className="min-w-0 flex-1 truncate font-medium">{title ?? allTabs.find((tab) => tab.id === selected)?.label}</div>
      {headerActions ? <div className="flex shrink-0 items-center gap-1">{headerActions}</div> : null}
      {full ? <Button type="button" variant="ghost" className="min-h-11 px-4" aria-label={closeLabel} onClick={() => onOpenChange(false)}>{i18n._({ id: "ui.Close", message: "Close" })}</Button> : <>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={pinLabel} aria-pressed={pinned} onClick={() => onPinnedChange(!pinned)}><Pin aria-hidden="true" /></Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label={closeLabel} onClick={() => onOpenChange(false)}><X aria-hidden="true" /></Button>
        <div className="shrink-0">{avatar}</div>
      </>}
    </header>
    <Tabs value={selected} onValueChange={onActiveTabChange} className="min-h-0 flex-1 gap-0">
      <TabsList ref={listRef} aria-label={i18n._({ id: "ui.{label} tabs", message: "{label} tabs", values: { label } })} variant="line" className="w-full justify-start overflow-x-auto overflow-y-hidden rounded-none border-b border-sidebar-border px-2">
        {visible.map((tab) => <TabsTrigger key={tab.id} value={tab.id} className={full ? "min-h-11 px-4" : undefined}>{tab.label}</TabsTrigger>)}
        {hidden.length ? <DropdownMenu><DropdownMenuTrigger render={<Button type="button" variant="ghost" size="sm" />}>{i18n._({ id: "ui.More", message: "More" })}</DropdownMenuTrigger><DropdownMenuContent align="end">{hidden.map((tab) => <DropdownMenuItem key={tab.id} onClick={() => onActiveTabChange(tab.id)}>{tab.label}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu> : null}
      </TabsList>
      {allTabs.map((tab) => <TabsContent key={tab.id} value={tab.id} className={full ? "min-h-0 flex-1 overflow-y-auto p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]" : "min-h-0 flex-1 overflow-y-auto p-3"}>{tab.content}</TabsContent>)}
    </Tabs>
  </>;

  useEffect(() => {
    if (!open || pinned || phone) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") onOpenChange(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, pinned, phone, onOpenChange]);
  const asideRef = useRef<HTMLElement>(null);
  const measured = () => asideRef.current?.getBoundingClientRect().width ?? 0;
  const resizeTo = (px: number) => onWidthChange?.(Math.round(Math.min(Math.max(px, RIGHT_PANE_MIN_PX), Math.max(RIGHT_PANE_MIN_PX, window.innerWidth * 0.7))));
  const grip = onWidthChange && !phone ? <div
    // A focusable separator is the ARIA window splitter, so its tab stop is intended.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    role="separator" aria-orientation="vertical" aria-label={resizeLabel ?? label} tabIndex={0} data-slot="right-pane-resize"
    className="focus-visible:bg-ring/50 hover:bg-ring/30 absolute inset-y-0 left-0 z-10 w-1.5 cursor-col-resize touch-none outline-none"
    onPointerDown={(event) => {
      event.preventDefault();
      const from = event.clientX, start = measured();
      const move = (next: PointerEvent) => resizeTo(start + from - next.clientX);
      const done = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", done); window.removeEventListener("pointercancel", done); };
      window.addEventListener("pointermove", move); window.addEventListener("pointerup", done); window.addEventListener("pointercancel", done);
    }}
    onDoubleClick={() => onWidthChange(null)}
    onKeyDown={(event) => { if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return; event.preventDefault(); resizeTo(measured() + (event.key === "ArrowLeft" ? 32 : -32)); }}
  /> : null;
  const body = <aside ref={asideRef} aria-label={label} style={width ? ({ "--right-pane-width": width } as React.CSSProperties) : undefined} className={full ? "flex h-full w-full flex-col overflow-hidden bg-sidebar text-sidebar-foreground" : "relative flex h-full w-[var(--right-pane-width,22rem)] max-w-[100vw] flex-col overflow-hidden border-l border-sidebar-border bg-sidebar text-sidebar-foreground"}>{grip}{panel}</aside>;
  // A pinned pane takes its own width beside the page; an unpinned one floats over it and closes on outside click or Escape. On a phone it is the kit sheet.
  if (phone) return <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent side="right" showCloseButton={false} className={full ? "h-dvh w-screen max-w-none gap-0 p-0 sm:max-w-none" : "w-[22rem] max-w-[100vw] gap-0 p-0"}>
      <SheetTitle className="sr-only">{label}</SheetTitle>
      <SheetDescription className="sr-only">{label}</SheetDescription>
      {body}
    </SheetContent>
  </Sheet>;
  if (!open) return null;
  if (pinned) return <div data-slot="right-pane" data-pinned="" className="h-full">{body}</div>;
  return <>
    <div aria-hidden="true" data-slot="right-pane-backdrop" className="fixed inset-0 z-30" onClick={() => onOpenChange(false)} />
    <div data-slot="right-pane" className="fixed inset-y-0 right-0 z-40 rounded-none shadow-xl">{body}</div>
  </>;
}
