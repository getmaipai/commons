// Copied by the shadcn registry for MaiPai Stack dashboard.
import * as React from "react"
import { cn } from "@/kit/utils"

/**
 * `valid` marks a checked-and-good value (for example a confirm box that matches): the border and
 * ring take the success hue (--hue-teal) and `data-valid` is set. It never carries meaning alone:
 * pair it with visible text or an icon. `aria-invalid` wins when both are set.
 */
function Input({ className, type, valid, leading, shape = "default", fill = "outline", ...props }: React.ComponentProps<"input"> & {
  leading?: React.ReactNode
  valid?: boolean
  /** "pill" draws a fully rounded field (KIT-3S-01, the companion flow). Default keeps the rounded-md field. */
  shape?: "default" | "pill"
  fill?: "outline" | "surface"
}) {
  const input = (
    <input
      type={type}
      data-valid={valid ? "true" : undefined}
      data-slot="input"
      data-shape={shape === "default" ? undefined : shape}
      className={cn(
        // h-12/text-base at every width: docs/UI.md's 48px target and 16px
        // body-text floors apply on phone AND desktop, so there is no
        // `md:` demotion to a smaller size the way the unmodified generated
        // component would ship.
        fill === "surface" ? "h-12 w-full min-w-0 rounded-md border border-transparent bg-[var(--surface-1)] px-3 py-1 text-base outline-none shadow-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50" : "h-12 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base outline-none selection:bg-primary selection:text-primary-foreground file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30",
        "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40",
        "data-[valid=true]:border-[color:var(--hue-teal)] data-[valid=true]:ring-[color:var(--hue-teal)]/30 data-[valid=true]:aria-invalid:border-destructive",
        shape === "pill" && (leading ? "rounded-full pe-5 ps-11" : "rounded-full px-5"),
        // The leading icon sits at start-4 and is 1rem wide: any shape needs room for it, not only the pill.
        leading && shape !== "pill" && "ps-10",
        className
      )}
      {...props}
    />
  )
  return leading ? <span data-slot="input-leading" className="relative block w-full">{input}<span aria-hidden="true" className="pointer-events-none absolute inset-y-0 start-4 flex items-center text-muted-foreground [&>svg]:size-4">{leading}</span></span> : input
}

export { Input }
