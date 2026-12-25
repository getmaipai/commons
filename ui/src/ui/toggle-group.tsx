// Copied by the shadcn registry for MaiPai Stack dashboard.
import * as React from "react"
import { type VariantProps } from "class-variance-authority"
import { cn } from "@/kit/utils"
import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui"

import { toggleVariants } from "@/kit/ui/toggle"

const ToggleGroupContext = React.createContext<
  VariantProps<typeof toggleVariants> & {
    spacing?: number
    fill?: boolean
  }
>({
  size: "default",
  variant: "default",
  spacing: 0,
  fill: false,
})

function ToggleGroup({
  className,
  variant,
  size,
  spacing,
  fill = false,
  wrap = false,
  children,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Root> &
  VariantProps<typeof toggleVariants> & {
    spacing?: number
    // KIT-3S-01: the items share the row's width equally (a two-option
    // segmented switch that spans its column).
    fill?: boolean
    // KIT-3S-01: the items wrap onto more lines (a cloud of choice chips).
    wrap?: boolean
  }) {
  // Segmented items sit inside one padded track; chips keep a gap. Both set
  // their own radius, so the edge-to-edge square-corner rule stays off.
  const gap = spacing ?? (variant === "chip" ? 2 : 0)
  return (
    <ToggleGroupPrimitive.Root
      data-slot="toggle-group"
      data-variant={variant}
      data-size={size}
      data-spacing={gap}
      data-fill={fill ? "true" : undefined}
      style={{ "--gap": gap } as React.CSSProperties}
      className={cn(
        "group/toggle-group flex min-h-[48px] w-fit items-center gap-[--spacing(var(--gap))] rounded-md",
        variant === "segmented" && "rounded-full bg-muted p-1",
        // A fill group wraps too: at large text on a phone the labels no longer fit one line, so the
        // items drop to a second line (each still spans its line) instead of pushing the row sideways.
        fill && "w-full min-w-0",
        (wrap || fill) && "flex-wrap",
        className
      )}
      {...props}
    >
      <ToggleGroupContext.Provider value={{ variant, size, spacing: gap, fill }}>
        {children}
      </ToggleGroupContext.Provider>
    </ToggleGroupPrimitive.Root>
  )
}

function ToggleGroupItem({
  className,
  children,
  variant,
  size,
  ...props
}: React.ComponentProps<typeof ToggleGroupPrimitive.Item> &
  VariantProps<typeof toggleVariants>) {
  const context = React.useContext(ToggleGroupContext)

  return (
    <ToggleGroupPrimitive.Item
      data-slot="toggle-group-item"
      data-variant={context.variant || variant}
      data-size={context.size || size}
      data-spacing={context.spacing}
      // Inherits toggleVariants' 48px floor. "default" size clears it
      // directly with real height/width, so it is safe edge-to-edge.
      // "sm"/"lg" carry a hit-area pseudo-element sized for a STANDALONE
      // toggle; ToggleGroup's own default spacing is 0 (edge-to-edge,
      // sharing a border), where that all-sides extension would reach
      // into the next item - the same overlap TabsTrigger's extension
      // had to avoid. Cancelled here rather than misfiring onto the
      // wrong item; "sm"/"lg" through a group are a compact, real-
      // spacing-required option, not a touch/TV target on their own.
      className={cn(
        toggleVariants({
          variant: context.variant || variant,
          size: context.size || size,
        }),
        "w-auto min-w-0 shrink-0 px-3 before:content-none focus:z-10 focus-visible:z-10",
        context.variant !== "segmented" && context.variant !== "chip" &&
          "data-[spacing=0]:rounded-none data-[spacing=0]:shadow-none data-[spacing=0]:first:rounded-l-md data-[spacing=0]:last:rounded-r-md data-[spacing=0]:data-[variant=outline]:border-l-0 data-[spacing=0]:data-[variant=outline]:first:border-l",
        context.fill && "h-auto min-h-12 max-w-full flex-1 py-2 text-center whitespace-normal",
        className
      )}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  )
}

export { ToggleGroup, ToggleGroupItem }
