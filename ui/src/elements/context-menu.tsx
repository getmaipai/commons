import * as React from "react";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuPortal, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "@/kit/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/kit/elements/ui/tooltip";
import { formatShortcut } from "./shortcut-keys";

export type ContextMenuItem = {
  id: string;
  label: string;
  icon?: React.ReactNode | LucideIcon;
  shortcut?: string | string[];
  meta?: string;
  disabledReason?: string;
  danger?: boolean;
  checked?: boolean;
  children?: ContextMenuItem[];
  onSelect?: () => void;
} | { separator: true };

type ContextMenuProps = { items: ContextMenuItem[]; children: React.ReactNode; onOpenChange?: (open: boolean) => void };

function iconNode(icon: ContextMenuItem extends never ? never : React.ReactNode | LucideIcon) {
  if (!icon) return null;
  if (typeof icon === "function") {
    const Icon = icon as LucideIcon;
    return <Icon aria-hidden="true" size={16} strokeWidth={1.6} />;
  }
  return icon;
}

export function ContextMenu({ items, children, onOpenChange }: ContextMenuProps) {
  const [open, setOpen] = React.useState(false);
  const [point, setPoint] = React.useState({ x: 0, y: 0 });
  const [typeAhead, setTypeAhead] = React.useState("");
  const target = React.useRef<HTMLElement | null>(null);
  const touchStart = React.useRef<{ x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  const hasMeta = items.some((item) => !('separator' in item) && Boolean(item.meta));
  const setOpenState = React.useCallback((next: boolean) => { setOpen(next); onOpenChange?.(next); }, [onOpenChange]);

  if (process.env.NODE_ENV !== "production") {
    for (const item of items) if (!("separator" in item) && item.children && item.onSelect) throw new Error(`Context menu item "${item.label}" has children and onSelect. Remove onSelect or move the action to a submenu item.`);
  }

  const openAt = React.useCallback((x: number, y: number, element: HTMLElement | null) => {
    target.current = element;
    setPoint({ x, y });
    setOpenState(true);
  }, [setOpenState]);

  const keyHandler = (event: React.KeyboardEvent<HTMLElement>) => {
    if ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu") {
      event.preventDefault();
      const rect = event.currentTarget.getBoundingClientRect();
      openAt(rect.left, rect.bottom, event.currentTarget);
    }
  };
  const contextHandler = (event: React.MouseEvent<HTMLElement>) => { event.preventDefault(); openAt(event.clientX, event.clientY, event.currentTarget); };
  const touchBegin = (event: React.TouchEvent<HTMLElement>) => {
    const touch = event.touches[0];
    if (!touch) return;
    if (touchStart.current) clearTimeout(touchStart.current.timer);
    const x = touch.clientX; const y = touch.clientY;
    const timer = setTimeout(() => openAt(x, y, event.currentTarget), 500);
    touchStart.current = { x, y, timer };
  };
  const touchMove = (event: React.TouchEvent<HTMLElement>) => {
    const touch = event.touches[0]; const start = touchStart.current;
    if (!touch || !start) return;
    if (Math.hypot(touch.clientX - start.x, touch.clientY - start.y) >= 8) { clearTimeout(start.timer); touchStart.current = null; }
  };
  const touchEnd = () => { if (touchStart.current) clearTimeout(touchStart.current.timer); touchStart.current = null; };
  const wrapped = React.Children.only(children) as React.ReactElement<Record<string, unknown>>;
  const child = React.cloneElement(wrapped, {
    onContextMenu: (event: React.MouseEvent<HTMLElement>) => { (wrapped.props.onContextMenu as ((event: React.MouseEvent<HTMLElement>) => void) | undefined)?.(event); if (!event.defaultPrevented) contextHandler(event); },
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => { (wrapped.props.onKeyDown as ((event: React.KeyboardEvent<HTMLElement>) => void) | undefined)?.(event); if (!event.defaultPrevented) keyHandler(event); },
    onTouchStart: (event: React.TouchEvent<HTMLElement>) => { (wrapped.props.onTouchStart as ((event: React.TouchEvent<HTMLElement>) => void) | undefined)?.(event); touchBegin(event); },
    onTouchMove: (event: React.TouchEvent<HTMLElement>) => { (wrapped.props.onTouchMove as ((event: React.TouchEvent<HTMLElement>) => void) | undefined)?.(event); touchMove(event); },
    onTouchEnd: (event: React.TouchEvent<HTMLElement>) => { (wrapped.props.onTouchEnd as ((event: React.TouchEvent<HTMLElement>) => void) | undefined)?.(event); touchEnd(); },
    onTouchCancel: touchEnd,
  });

  React.useEffect(() => {
    if (!open) return;
    const close = () => setOpenState(false);
    const scroll = () => close();
    window.addEventListener("resize", close);
    window.addEventListener("scroll", scroll, true);
    return () => { window.removeEventListener("resize", close); window.removeEventListener("scroll", scroll, true); };
  }, [open, setOpenState]);

  const renderItems = (rows: ContextMenuItem[]) => rows.map((item, index) => {
    if ("separator" in item) return <DropdownMenuSeparator key={`separator-${index}`} className="mx-2 my-1 h-px" />;
    const disabled = Boolean(item.disabledReason);
    const rowContents = <>
      <span className="flex size-4 shrink-0 items-center justify-center text-muted-foreground">{iconNode(item.icon)}</span>
      <span className="min-w-0 flex-1 truncate">{item.label}</span>
      <span className="ml-auto flex shrink-0 items-center gap-3 text-xs tabular-nums text-muted-foreground">{item.meta && <span>{item.meta}</span>}{item.shortcut && <span>{formatShortcut(item.shortcut)}</span>}</span>
    </>;
    const cls = "grid min-h-8 grid-cols-[16px_minmax(0,1fr)_auto] gap-3 rounded-lg px-2.5 py-1 text-sm outline-hidden focus:bg-accent focus:text-accent-foreground data-[disabled]:opacity-45 [&_svg]:size-4";
    if (item.children) return <DropdownMenuSub key={item.id}>
      <DropdownMenuSubTrigger className={cls} dir="auto">{rowContents}<ChevronRight aria-hidden="true" className="ms-1 size-4 rtl:rotate-180" /></DropdownMenuSubTrigger>
      <DropdownMenuPortal><DropdownMenuSubContent sideOffset={4} collisionPadding={8} className="max-h-[calc(100dvh-16px)] min-w-[224px] max-w-[min(320px,calc(100vw-16px))] overflow-y-auto rounded-2xl p-2">{renderItems(item.children)}</DropdownMenuSubContent></DropdownMenuPortal>
    </DropdownMenuSub>;
    const onSelect = () => { if (!disabled) item.onSelect?.(); };
    const menuRow = item.checked !== undefined
      ? <DropdownMenuCheckboxItem key={item.id} checked={item.checked} disabled={disabled} aria-disabled={disabled || undefined} onSelect={(event) => { if (disabled) event.preventDefault(); else onSelect(); }} data-danger={item.danger ? "" : undefined} className={`${cls} ${item.danger ? "text-destructive focus:bg-[var(--danger-soft)] focus:text-destructive" : ""}`}>
          {rowContents}
        </DropdownMenuCheckboxItem>
      : <DropdownMenuItem key={item.id} disabled={disabled} aria-disabled={disabled || undefined} title={item.disabledReason} onSelect={(event) => { if (disabled) event.preventDefault(); else onSelect(); }} data-danger={item.danger ? "" : undefined} className={`${cls} ${item.danger ? "text-destructive focus:bg-[var(--danger-soft)] focus:text-destructive" : ""}`}>
          {rowContents}
        </DropdownMenuItem>;
    return disabled && item.disabledReason ? <Tooltip key={item.id}><TooltipTrigger asChild><span className="block" tabIndex={-1}>{menuRow}</span></TooltipTrigger><TooltipContent>{item.disabledReason}</TooltipContent></Tooltip> : menuRow;
  });

  return <TooltipProvider><DropdownMenu open={open} onOpenChange={setOpenState} modal={false}>
    {child}
    <DropdownMenuContent
      data-slot="context-menu-content"
      data-density="compact"
      side="right" align="start" sideOffset={0} alignOffset={0}
      collisionPadding={8}
      avoidCollisions
      className={`fixed z-50 max-h-[calc(100dvh-16px)] min-w-[224px] max-w-[min(${hasMeta ? 380 : 320}px,calc(100vw-16px))] overflow-y-auto rounded-2xl p-2`}
      style={{ left: `min(${point.x}px, calc(100vw - ${hasMeta ? 388 : 328}px))`, top: `min(${point.y}px, calc(100dvh - 16px))`, animation: "context-menu-in 160ms ease-out" }}
      onKeyDown={(event) => {
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
          const next = `${typeAhead}${event.key}`.toLocaleLowerCase(); setTypeAhead(next);
          const rows = [...event.currentTarget.querySelectorAll<HTMLElement>("[role=menuitem]:not([aria-disabled=true])")];
          const match = rows.find((row) => row.textContent?.trim().toLocaleLowerCase().startsWith(next));
          match?.focus(); window.setTimeout(() => setTypeAhead(""), 600);
        }
      }}
      onCloseAutoFocus={(event) => { event.preventDefault(); target.current?.focus(); }}
    >{renderItems(items)}</DropdownMenuContent>
  </DropdownMenu></TooltipProvider>;
}
