// Copied by the shadcn registry for MaiPai Stack dashboard.
"use client"

import * as React from "react"
import { cn } from "@/kit/utils"
import { CheckIcon, ChevronRightIcon, CircleIcon } from "lucide-react"
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui"

function DropdownMenu({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Root>) {
  return <DropdownMenuPrimitive.Root data-slot="dropdown-menu" {...props} />
}

function DropdownMenuPortal({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Portal>) {
  return (
    <DropdownMenuPrimitive.Portal data-slot="dropdown-menu-portal" {...props} />
  )
}

function DropdownMenuTrigger({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Trigger>) {
  return (
    <DropdownMenuPrimitive.Trigger
      data-slot="dropdown-menu-trigger"
      {...props}
    />
  )
}

function DropdownMenuContent({
  className,
  sideOffset = 4,
  density = "default",
  width = "default",
  container,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Content> & {
  /** "content": the menu sizes to its widest row, at least 14rem and at most
   * 22rem (never wider than the viewport minus 2rem), so a row with a
   * description wraps to about two lines instead of a narrow column.
   * "default": unchanged (8rem minimum, 12rem when compact). */
  width?: "default" | "content"
  /** "compact": the chat row menu's size (single-line 32px rows, text-sm,
   * 192px minimum width), so one conversation menu looks the same wherever
   * it opens. Items and checkbox items inside follow it. */
  density?: "default" | "compact"
  /** Where the menu portals to (default: the document body). The Player
   * passes its own root so a menu still shows in fullscreen, where only the
   * fullscreen element's subtree is drawn. */
  container?: HTMLElement | null
}) {
  return (
    <DropdownMenuPrimitive.Portal container={container ?? undefined}>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        data-density={density}
        data-width={width}
        sideOffset={sideOffset}
        className={cn(
          "z-50 max-h-(--radix-dropdown-menu-content-available-height) min-w-[8rem] motion-reveal overflow-x-hidden overflow-y-auto surface-menu p-1 text-popover-foreground data-[density=compact]:min-w-48 data-[density=compact]:rounded-xl data-[density=compact]:p-1.5 data-[width=content]:w-max data-[width=content]:min-w-56 data-[width=content]:max-w-[min(22rem,calc(100vw-2rem))]",
          className
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  )
}

function DropdownMenuGroup({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Group>) {
  return (
    <DropdownMenuPrimitive.Group data-slot="dropdown-menu-group" {...props} />
  )
}

function DropdownMenuItem({
  className,
  inset,
  variant = "default",
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Item> & {
  inset?: boolean
  variant?: "default" | "destructive"
}) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      data-inset={inset}
      data-variant={variant}
      // min-h-12/text-base: docs/UI.md's 48px target and 16px text floors
      // apply to a menu item exactly as they do to any other control.
      className={cn(
        "relative flex min-h-12 cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-base in-data-[density=compact]:min-h-8 in-data-[density=compact]:rounded-lg in-data-[density=compact]:text-sm in-data-[density=compact]:px-2.5 outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[inset]:pl-8 data-[variant=destructive]:text-destructive data-[variant=destructive]:focus:bg-destructive/10 data-[variant=destructive]:focus:text-destructive dark:data-[variant=destructive]:focus:bg-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground data-[variant=destructive]:*:[svg]:text-destructive!",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.CheckboxItem>) {
  return (
    <DropdownMenuPrimitive.CheckboxItem
      data-slot="dropdown-menu-checkbox-item"
      // min-h-12/text-base: the same touch-target and type floors as
      // DropdownMenuItem.
      className={cn(
        "relative flex min-h-12 cursor-default items-center gap-2 rounded-sm py-1.5 pr-2 pl-8 text-base in-data-[density=compact]:min-h-8 in-data-[density=compact]:rounded-lg in-data-[density=compact]:text-sm outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      checked={checked}
      {...props}
    >
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <CheckIcon className="size-4" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.CheckboxItem>
  )
}

function DropdownMenuRadioGroup({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioGroup>) {
  return (
    <DropdownMenuPrimitive.RadioGroup
      data-slot="dropdown-menu-radio-group"
      {...props}
    />
  )
}

function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.RadioItem>) {
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      // min-h-12/text-base: the same touch-target and type floors as
      // DropdownMenuItem.
      className={cn(
        "relative flex min-h-12 cursor-default items-center gap-2 rounded-sm py-1.5 pr-2 pl-8 text-base outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    >
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <CircleIcon className="size-2 fill-current" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
      {children}
    </DropdownMenuPrimitive.RadioItem>
  )
}

function DropdownMenuLabel({
  className,
  inset,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Label> & {
  inset?: boolean
}) {
  return (
    <DropdownMenuPrimitive.Label
      data-slot="dropdown-menu-label"
      data-inset={inset}
      // text-base, not text-sm: the type floor (docs/UI.md).
      className={cn(
        "px-2 py-1.5 text-base font-medium data-[inset]:pl-8",
        className
      )}
      {...props}
    />
  )
}

function DropdownMenuSeparator({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

function DropdownMenuShortcut({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn(
        "ml-auto text-xs tracking-widest text-muted-foreground",
        className
      )}
      {...props}
    />
  )
}

// A11Y/phone (VF-EDIT-04): a fly-out submenu cannot be used by touch on a phone (it opens beside its parent, off the edge and taller than the
// room), so below 640 px a submenu is an inline accordion: its trigger toggles, and its items sit indented right under it inside the same menu.
const PHONE_MENU_QUERY = "(max-width: 639.98px)"
const SubInlineContext = React.createContext<{ open: boolean; toggle: (open?: boolean) => void } | null>(null)

function usePhoneMenu(): boolean {
  const [phone, setPhone] = React.useState(false)
  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return
    const list = window.matchMedia(PHONE_MENU_QUERY)
    const update = () => setPhone(list.matches)
    update()
    list.addEventListener?.("change", update)
    return () => list.removeEventListener?.("change", update)
  }, [])
  return phone
}

function DropdownMenuSub({
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.Sub>) {
  const phone = usePhoneMenu()
  const [open, setOpen] = React.useState(false)
  const toggle = React.useCallback((next?: boolean) => setOpen((current) => (next === undefined ? !current : next)), [])
  if (phone) {
    return <SubInlineContext.Provider value={{ open, toggle }}>{props.children}</SubInlineContext.Provider>
  }
  return <DropdownMenuPrimitive.Sub data-slot="dropdown-menu-sub" {...props} />
}

function DropdownMenuSubTrigger({
  className,
  inset,
  children,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubTrigger> & {
  inset?: boolean
}) {
  const inline = React.useContext(SubInlineContext)
  const triggerClass = cn(
    "flex min-h-12 cursor-default items-center gap-2 rounded-sm px-2 py-1.5 text-base outline-hidden select-none focus:bg-accent focus:text-accent-foreground data-[inset]:pl-8 data-[state=open]:bg-accent data-[state=open]:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted-foreground",
    className
  )
  if (inline) {
    return (
      <DropdownMenuPrimitive.Item
        data-slot="dropdown-menu-sub-trigger"
        data-inset={inset}
        data-state={inline.open ? "open" : "closed"}
        aria-expanded={inline.open}
        className={triggerClass}
        onSelect={(event) => { event.preventDefault(); inline.toggle() }}
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") { event.preventDefault(); inline.toggle(true) }
          if (event.key === "ArrowLeft") { event.preventDefault(); inline.toggle(false) }
        }}
      >
        {children}
        <ChevronRightIcon className={cn("ml-auto size-4 transition-transform", inline.open && "rotate-90")} />
      </DropdownMenuPrimitive.Item>
    )
  }
  return (
    <DropdownMenuPrimitive.SubTrigger
      data-slot="dropdown-menu-sub-trigger"
      data-inset={inset}
      // min-h-12/text-base: the same touch-target and type floors as
      // DropdownMenuItem.
      className={triggerClass}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ml-auto size-4" />
    </DropdownMenuPrimitive.SubTrigger>
  )
}

function DropdownMenuSubContent({
  className,
  ...props
}: React.ComponentProps<typeof DropdownMenuPrimitive.SubContent>) {
  const inline = React.useContext(SubInlineContext)
  if (inline) {
    if (!inline.open) return null
    return <div role="group" data-slot="dropdown-menu-sub-content" data-inline="" className="ms-3 border-s border-border/60 ps-1">{props.children}</div>
  }
  return (
    <DropdownMenuPrimitive.SubContent
      data-slot="dropdown-menu-sub-content"
      className={cn(
        "z-50 min-w-[8rem] motion-reveal overflow-hidden surface-menu p-1 text-popover-foreground",
        className
      )}
      {...props}
    />
  )
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
}
