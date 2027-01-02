// Copied by the shadcn registry for MaiPai Stack dashboard.
"use client"

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/kit/utils"
import { Tabs as TabsPrimitive } from "radix-ui"

const TabsVariantContext = React.createContext<string | undefined>(undefined)

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      orientation={orientation}
      className={cn(
        // gap-4, not gap-2: TabsTrigger's own 48px touch-target hit-area
        // extension (`before:-inset-*-3.5`, 14px) reaches past a smaller
        // gap into TabsContent's own top edge - a tap on the first few
        // pixels of a tab's content could activate the trigger instead.
        // 16px clears the 14px extension with a real margin.
        "group/tabs flex gap-4 data-[orientation=horizontal]:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-[orientation=horizontal]/tabs:h-9 group-data-[orientation=vertical]/tabs:h-fit group-data-[orientation=vertical]/tabs:flex-col data-[variant=line]:rounded-none",
  {
    variants: {
      variant: {
        default: "bg-muted",
        line: "gap-1 bg-transparent",
        // The soft filled pill of a settings page's tabs: the active one is a rounded fill, the others plain text, no underline.
        pill: "h-auto gap-1 rounded-none bg-transparent p-0",
        bottom: "w-full rounded-none bg-background border-t border-border pb-[env(safe-area-inset-bottom)] pt-1",
        ink: "relative h-[var(--ctl-l)] gap-1 rounded-full border border-[var(--elevation-hairline)] bg-[var(--chip-fill)] p-1 shadow-none",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function TabsList({
  className,
  variant = "default",
  position,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List> & { position?: "sticky" } &
  VariantProps<typeof tabsListVariants>) {
  const listRef = React.useRef<HTMLDivElement>(null)
  const [inkMeasured, setInkMeasured] = React.useState(false)
  const isInk = variant === "ink"
  const measureInk = React.useCallback(() => {
    const list = listRef.current
    const active = list?.querySelector<HTMLElement>("[role='tab'][data-state='active']")
    if (!isInk || !list || !active) return
    const rtl = getComputedStyle(list).direction === "rtl"
    const x = rtl ? list.scrollWidth - active.offsetLeft - active.offsetWidth - list.scrollLeft : active.offsetLeft - list.scrollLeft
    list.style.setProperty("--ink-x", `${x}px`)
    list.style.setProperty("--ink-w", `${active.offsetWidth}px`)
    list.style.setProperty("--ink-translate", rtl ? `-${x}px` : `${x}px`)
    setInkMeasured(true)
  }, [isInk])
  React.useLayoutEffect(() => {
    if (!isInk) return
    measureInk()
    const list = listRef.current
    if (!list) return
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measureInk)
    observer?.observe(list)
    list.querySelectorAll("[role='tab']").forEach((tab) => observer?.observe(tab))
    window.addEventListener("resize", measureInk)
    list.addEventListener("scroll", measureInk, { passive: true })
    const mutationObserver = new MutationObserver(measureInk)
    mutationObserver.observe(list, { subtree: true, attributes: true, attributeFilter: ["data-state", "aria-selected"] })
    return () => { observer?.disconnect(); mutationObserver.disconnect(); window.removeEventListener("resize", measureInk); list.removeEventListener("scroll", measureInk) }
  }, [isInk, measureInk])
  return (
    <TabsPrimitive.List
      ref={listRef}
      data-slot="tabs-list"
      data-variant={variant}
      data-position={position}
      // Deliberate touch-target-floor exception (docs/UI.md): Radix's own
      // RovingFocusGroup puts a real, roving `tabIndex` on this LIST
      // wrapper itself, not just on each trigger, so a touch-target sweep
      // catches the wrapper as if it were its own click target. It isn't
      // one: its two real targets are the TabsTrigger buttons inside, each
      // already cleared to 48px on its own.
      data-touch-target-exempt
      className={cn(tabsListVariants({ variant }), position === "sticky" && variant === "bottom" && "sticky bottom-0 z-10", className)}
      {...props}
    >
      {isInk && <span data-slot="tabs-ink" aria-hidden="true" className={cn("pointer-events-none absolute inset-y-1 start-0 z-0 w-[var(--ink-w)] rounded-full bg-[var(--chip-press)] shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_14%,transparent)] transition-[transform,width] duration-[var(--motion-pill)] ease-[var(--motion-ease-out)] motion-reduce:transition-none [[html[data-ease-motion=calm]_&]]:transition-none", !inkMeasured && "hidden")} style={{ transform: "translateX(var(--ink-translate))", width: "var(--ink-w)" }}/>}
      <TabsVariantContext.Provider value={variant ?? undefined}>{props.children}</TabsVariantContext.Provider>
    </TabsPrimitive.List>
  )
}

function TabsTrigger({
  className,
  children,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  const variant = React.useContext(TabsVariantContext)
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        // docs/UI.md's 48px touch-target floor: a transparent `::before`
        // extends the real tappable area past the compact painted trigger
        // rather than growing the tab bar itself. Only the CROSS axis
        // (horizontal tabs sit side by side, so only Y needs the credit;
        // vertical tabs stack top to bottom, so only X would) - extending
        // both axes would overlap into the next trigger, since the default
        // TabsList variant has no gap between triggers.
        //
        // text-muted-foreground, not shadcn's own text-foreground/60: an
        // inactive trigger's opacity-reduced foreground measured only
        // 4.42:1 against the approved light theme's own --muted (Home
        // step 5a, 2026-09-20), under WCAG AA's 4.5:1 floor - the same
        // class of bug as sidebar.tsx's own SidebarGroupLabel opacity.
        // --muted-foreground is a real, already-audited token for exactly
        // this "quiet secondary text" role (5.4:1 against --muted) and
        // matches what this component's own dark mode already does one
        // line down, so light and dark now share one rule instead of two.
        "relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-sm font-medium whitespace-nowrap text-muted-foreground transition-all before:absolute before:content-[''] group-data-[orientation=horizontal]/tabs:before:inset-[min(0px,calc((100%-49px)/2))] group-data-[orientation=vertical]/tabs:before:inset-[min(0px,calc((100%-49px)/2))] group-data-[orientation=vertical]/tabs:w-full group-data-[orientation=vertical]/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 dark:hover:text-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "group-data-[variant=pill]/tabs-list:flex-none group-data-[variant=pill]/tabs-list:rounded-full group-data-[variant=pill]/tabs-list:bg-transparent group-data-[variant=pill]/tabs-list:px-3 group-data-[variant=pill]/tabs-list:data-[state=active]:border-transparent group-data-[variant=pill]/tabs-list:data-[state=active]:bg-settings-selected group-data-[variant=pill]/tabs-list:data-[state=active]:text-foreground group-data-[variant=pill]/tabs-list:after:hidden dark:group-data-[variant=pill]/tabs-list:data-[state=active]:border-transparent dark:group-data-[variant=pill]/tabs-list:data-[state=active]:bg-settings-selected",
        "group-data-[variant=ink]/tabs-list:z-[1] group-data-[variant=ink]/tabs-list:h-full group-data-[variant=ink]/tabs-list:px-4 group-data-[variant=ink]/tabs-list:rounded-full group-data-[variant=ink]/tabs-list:border-transparent group-data-[variant=ink]/tabs-list:text-[13px] group-data-[variant=ink]/tabs-list:font-medium group-data-[variant=ink]/tabs-list:text-[var(--muted-foreground)] group-data-[variant=ink]/tabs-list:flex-none group-data-[variant=ink]/tabs-list:data-[state=active]:font-semibold group-data-[variant=ink]/tabs-list:data-[state=active]:text-[var(--foreground)] group-data-[variant=ink]/tabs-list:data-[state=active]:bg-transparent group-data-[variant=ink]/tabs-list:data-[state=active]:border-transparent dark:group-data-[variant=ink]/tabs-list:data-[state=active]:bg-transparent dark:group-data-[variant=ink]/tabs-list:data-[state=active]:border-transparent group-data-[variant=ink]/tabs-list:after:hidden group-data-[variant=ink]/tabs-list:focus-visible:ring-2 group-data-[variant=ink]/tabs-list:focus-visible:ring-inset group-data-[variant=ink]/tabs-list:focus-visible:outline-0 group-data-[variant=ink]/tabs-list:disabled:opacity-[var(--disabled-chip)] group-data-[variant=ink]/tabs-list:aria-disabled:opacity-[var(--disabled-chip)]",
        "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:border-transparent dark:group-data-[variant=line]/tabs-list:data-[state=active]:bg-transparent",
        "data-[state=active]:bg-background data-[state=active]:text-foreground dark:data-[state=active]:border-input dark:data-[state=active]:bg-input/30 dark:data-[state=active]:text-foreground",
        "group-data-[variant=bottom]/tabs-list:min-h-12 group-data-[variant=bottom]/tabs-list:flex-1 group-data-[variant=bottom]/tabs-list:flex-col group-data-[variant=bottom]/tabs-list:gap-1 group-data-[variant=bottom]/tabs-list:rounded-full group-data-[variant=bottom]/tabs-list:py-1 group-data-[variant=bottom]/tabs-list:data-[state=active]:border-transparent group-data-[variant=bottom]/tabs-list:data-[state=active]:bg-muted dark:group-data-[variant=bottom]/tabs-list:data-[state=active]:border-transparent dark:group-data-[variant=bottom]/tabs-list:data-[state=active]:bg-muted group-data-[variant=bottom]/tabs-list:before:hidden group-data-[variant=bottom]/tabs-list:after:hidden",
        "after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-[orientation=horizontal]/tabs:after:inset-x-0 group-data-[orientation=horizontal]/tabs:after:bottom-[-5px] group-data-[orientation=horizontal]/tabs:after:h-0.5 group-data-[orientation=vertical]/tabs:after:inset-y-0 group-data-[orientation=vertical]/tabs:after:-right-1 group-data-[orientation=vertical]/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100",
        className
      )}
      {...props}
    >
      {variant === "ink" && props.value !== undefined ? <span className="relative grid"><span className="invisible col-start-1 row-start-1 font-semibold" aria-hidden="true">{children}</span><span className="col-start-1 row-start-1">{children}</span></span> : children}
    </TabsPrimitive.Trigger>
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none motion-fade", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
