

import { Tabs as TabsPrimitive } from "@base-ui/react/tabs"
import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"

import { cn } from "../../lib/utils"

const TabsVariantContext = React.createContext<string | undefined>(undefined)

function Tabs({
  className,
  orientation = "horizontal",
  ...props
}: TabsPrimitive.Root.Props) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      data-orientation={orientation}
      className={cn(
        "cn-tabs group/tabs flex gap-2 data-horizontal:flex-col",
        className
      )}
      {...props}
    />
  )
}

const tabsListVariants = cva(
  "group/tabs-list inline-flex w-fit items-center justify-center rounded-lg p-[3px] text-muted-foreground group-data-horizontal/tabs:h-8 group-data-vertical/tabs:h-fit group-data-vertical/tabs:flex-col data-[variant=line]:rounded-none",
  {
    variants: {
      variant: {
        default: "bg-muted",
        line: "gap-1 bg-transparent",
        // MEDIA-POLISH-01: chip tabs, the media apps' section strip (YouTube's
        // Home, Library, Subscriptions): outlined pills in a row that scrolls
        // sideways on a phone, the selected one filled with the page's text
        // colour. Additive; the default and line variants are unchanged.
        pill: "h-auto! max-w-full justify-start gap-1.5 overflow-x-auto overflow-y-hidden rounded-none bg-transparent p-0.5 [scrollbar-width:none]",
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
  scroll,
  ...props
}: TabsPrimitive.List.Props & VariantProps<typeof tabsListVariants> & {
  /** Chip strip: triggers keep their width and the row scrolls sideways with no scrollbar. Under `html[data-pro-look]` the pill variant does this by default; `false` opts out. */
  scroll?: boolean
}) {
  const listRef = React.useRef<HTMLDivElement>(null)
  const [inkMeasured, setInkMeasured] = React.useState(false)
  const isInk = variant === "ink"
  const measureInk = React.useCallback(() => {
    if (!isInk || !listRef.current) return
    const list = listRef.current
    const active = list.querySelector<HTMLElement>("[role='tab'][data-active], [role='tab'][aria-selected='true']")
    if (!active) return
    const rtl = getComputedStyle(list).direction === "rtl"
    const scroll = list.scrollLeft
    const x = rtl
      ? list.scrollWidth - (active.offsetLeft + active.offsetWidth) - scroll
      : active.offsetLeft - scroll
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
    mutationObserver.observe(list, { subtree: true, attributes: true, attributeFilter: ["data-active", "aria-selected"] })
    return () => {
      observer?.disconnect()
      mutationObserver.disconnect()
      window.removeEventListener("resize", measureInk)
      list.removeEventListener("scroll", measureInk)
    }
  }, [isInk, measureInk])
  return (
    <TabsPrimitive.List
      ref={listRef}
      data-slot="tabs-list"
      data-variant={variant}
      data-scroll={scroll === undefined ? undefined : String(scroll)}
      className={cn("cn-tabs-list", tabsListVariants({ variant }), className)}
      {...props}
    >
      {isInk && <span data-slot="tabs-ink" aria-hidden="true" className={cn("pointer-events-none absolute inset-y-1 start-0 z-0 w-[var(--ink-w)] rounded-full bg-[var(--chip-press)] shadow-[inset_0_1px_0_color-mix(in_srgb,var(--foreground)_14%,transparent)] transition-[transform,width] duration-[var(--motion-pill)] ease-[var(--motion-ease-out)] motion-reduce:transition-none [[html[data-ease-motion=calm]_&]]:transition-none", !inkMeasured && "hidden")} style={{ transform: "translateX(var(--ink-translate))", width: "var(--ink-w)" }}/>}
      <TabsVariantContext.Provider value={variant ?? undefined}>{props.children}</TabsVariantContext.Provider>
    </TabsPrimitive.List>
  )
}

function TabsTrigger({ className, children, ...props }: TabsPrimitive.Tab.Props) {
  const variant = React.useContext(TabsVariantContext)
  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        "cn-tabs-trigger relative inline-flex h-[calc(100%-1px)] flex-1 items-center justify-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 text-sm font-medium whitespace-nowrap text-muted-foreground transition-all group-data-vertical/tabs:w-full group-data-vertical/tabs:justify-start hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 aria-disabled:pointer-events-none aria-disabled:opacity-50 dark:text-muted-foreground dark:hover:text-foreground group-data-[variant=default]/tabs-list:data-active:shadow-sm group-data-[variant=line]/tabs-list:data-active:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        "group-data-[variant=line]/tabs-list:bg-transparent group-data-[variant=line]/tabs-list:data-active:bg-transparent dark:group-data-[variant=line]/tabs-list:data-active:border-transparent dark:group-data-[variant=line]/tabs-list:data-active:bg-transparent",
        "data-active:bg-background data-active:text-foreground dark:data-active:border-input dark:data-active:bg-input/30 dark:data-active:text-foreground",
        "group-data-[variant=pill]/tabs-list:h-9! group-data-[variant=pill]/tabs-list:flex-none group-data-[variant=pill]/tabs-list:rounded-full! group-data-[variant=pill]/tabs-list:border-border! group-data-[variant=pill]/tabs-list:px-3.5 group-data-[variant=pill]/tabs-list:font-semibold group-data-[variant=pill]/tabs-list:data-active:border-foreground! group-data-[variant=pill]/tabs-list:data-active:bg-foreground! group-data-[variant=pill]/tabs-list:data-active:text-background! group-data-[variant=pill]/tabs-list:data-active:shadow-none",
        "group-data-[variant=ink]/tabs-list:z-[1] group-data-[variant=ink]/tabs-list:h-full group-data-[variant=ink]/tabs-list:px-4 group-data-[variant=ink]/tabs-list:rounded-full group-data-[variant=ink]/tabs-list:border-transparent group-data-[variant=ink]/tabs-list:text-[13px] group-data-[variant=ink]/tabs-list:font-medium group-data-[variant=ink]/tabs-list:text-[var(--muted-foreground)] group-data-[variant=ink]/tabs-list:flex-none group-data-[variant=ink]/tabs-list:data-active:font-semibold group-data-[variant=ink]/tabs-list:data-active:text-[var(--foreground)] group-data-[variant=ink]/tabs-list:data-active:bg-transparent group-data-[variant=ink]/tabs-list:data-active:border-transparent group-data-[variant=ink]/tabs-list:data-active:shadow-none dark:group-data-[variant=ink]/tabs-list:data-active:bg-transparent dark:group-data-[variant=ink]/tabs-list:data-active:border-transparent group-data-[variant=ink]/tabs-list:after:hidden group-data-[variant=ink]/tabs-list:focus-visible:ring-2 group-data-[variant=ink]/tabs-list:focus-visible:ring-inset group-data-[variant=ink]/tabs-list:focus-visible:outline-0 group-data-[variant=ink]/tabs-list:data-active:opacity-100 group-data-[variant=ink]/tabs-list:disabled:opacity-[var(--disabled-chip)] group-data-[variant=ink]/tabs-list:aria-disabled:opacity-[var(--disabled-chip)]",
        // A11Y-DEBT-01: the pill tabs are 44 px or less tall; a `::before` hit layer reaches 48 px (the `::after` is the active underline).
        "before:absolute before:inset-[min(0px,calc((100%-49px)/2))] before:content-['']",
        "after:absolute after:bg-foreground after:opacity-0 after:transition-opacity group-data-horizontal/tabs:after:inset-x-0 group-data-horizontal/tabs:after:bottom-[-5px] group-data-horizontal/tabs:after:h-0.5 group-data-vertical/tabs:after:inset-y-0 group-data-vertical/tabs:after:-right-1 group-data-vertical/tabs:after:w-0.5 group-data-[variant=line]/tabs-list:data-active:after:opacity-100",
        className
      )}
      {...props}
    >
      {variant === "ink" && props.value !== undefined ? <span className="relative grid"><span className="invisible col-start-1 row-start-1 font-semibold" aria-hidden="true">{children}</span><span className="col-start-1 row-start-1">{children}</span></span> : children}
    </TabsPrimitive.Tab>
  )
}

function TabsContent({ className, ...props }: TabsPrimitive.Panel.Props) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn("cn-tabs-content flex-1 text-sm outline-none", className)}
      {...props}
    />
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, tabsListVariants }
