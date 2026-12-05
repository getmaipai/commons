// Copied by the shadcn registry for MaiPai Stack dashboard.
import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn, hitArea, HIT_FLOOR } from "@/kit/utils"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-all duration-[var(--press-duration)] ease-[var(--press-ease)] active:scale-[var(--press-scale)] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "rounded-full bg-primary text-primary-foreground hover:bg-primary/90",
        glass: "rounded-full bg-[var(--surface-glass)] text-foreground backdrop-blur-[var(--glass-blur)] shadow-[var(--shadow-glass)] hover:bg-[var(--surface-glass)]/80",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:bg-destructive/60 dark:focus-visible:ring-destructive/40",
        outline:
          "border bg-background hover:bg-accent hover:text-accent-foreground dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost:
          "hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50",
        link: "text-primary underline-offset-4 hover:underline",
        "quiet-link": "text-foreground font-normal underline-offset-4 hover:underline",
        // MEDIA-PLAYER-01: the strongest action over artwork (the Billboard's
        // Play): the page's text color as the fill, so it is light under a
        // `dark` scope and dark under a light one.
        inverse: "bg-foreground text-background hover:bg-foreground/90",
      },
      // 48px is the kit's hard minimum touch target (docs/UI.md); "default",
      // "lg" and "icon" clear it directly, with text-base to also clear the
      // 16px type floor. "xs"/"sm"/"icon-xs"/"icon-sm"/"icon-lg" stay
      // visually compact (desktop/mouse-only, never the only way to reach
      // an action a touch or TV surface must also use) but keep the same
      // 48px hit area with a transparent pseudo-element, the technique the
      // accessibility audit established for Switch's track: the target and
      // the artwork are different things.
      size: {
        default: "h-12 px-4 py-2 text-base has-[>svg]:px-3",
        // Deliberate type-floor exception (docs/UI.md): a fixed h-6 (24px)
        // button too short for 16px text - a caller choosing "xs" over
        // "default" (already text-base) is asking for the compact option
        // on purpose.
        xs: `h-6 gap-1 px-2 text-xs ${hitArea(3)} has-[>svg]:px-1.5 [&_svg:not([class*='size-'])]:size-3`,
        sm: `h-8 gap-1.5 px-3 ${hitArea(2)} has-[>svg]:px-2.5`,
        lg: "h-14 px-6 text-lg has-[>svg]:px-4",
        // 48 px at the standard spacing, but the density multiplier (0.9 on phones) takes it to 43.2: the pixel floor keeps the painted box at 44 or more.
        icon: "size-12 min-h-[44px] min-w-[44px]",
        control: `h-[var(--control-height)] px-5 text-base has-[>svg]:px-4 ${HIT_FLOOR}`,
        "icon-control": `size-[var(--control-height)] ${HIT_FLOOR}`,
        "icon-xs": `size-6 ${hitArea(3)} [&_svg:not([class*='size-'])]:size-3`,
        "icon-sm": `size-8 ${hitArea(2)}`,
        "icon-lg": `size-10 ${hitArea(1)}`,
      },
      // Additive layout axes (RULE9-COMMONS-VARIANTS-01). Every default is an
      // empty string, so a Button that sets none of them renders the exact
      // classes it did before. They exist so a caller never needs a
      // className to change layout (Home rule 9).
      align: {
        center: "",
        // Content starts at the leading edge (list rows, menu-like buttons).
        start: "justify-start text-left",
      },
      height: {
        fixed: "",
        // Grows with its content, never below the 48px touch floor.
        auto: "h-auto min-h-12 py-2",
      },
      width: {
        auto: "",
        full: "w-full",
      },
      // KIT-3S-01: "pill" makes any variant fully rounded (the companion flow's
      // Back, Continue, outline and secondary buttons). "default" keeps the
      // variant's own radius, so omitting it changes nothing.
      shape: {
        default: "",
        pill: "rounded-full",
      },
      wrap: {
        nowrap: "",
        // Long labels wrap instead of overflowing.
        wrap: "whitespace-normal text-left",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      align: "center",
      height: "fixed",
      width: "auto",
      shape: "default",
      wrap: "nowrap",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  align,
  height,
  width,
  shape,
  wrap,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, align, height, width, shape, wrap, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
