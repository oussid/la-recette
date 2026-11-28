import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

/** Pill buttons. `asChild` renders the child instead (a `Link`, an `<a>`), with the button look. */
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-brand-strong",
        secondary: "bg-secondary text-secondary-foreground hover:bg-border aria-expanded:bg-border",
        outline: "border border-border bg-background hover:bg-muted aria-expanded:bg-muted",
        ghost: "hover:bg-muted aria-expanded:bg-muted",
        destructive: "bg-destructive/10 text-destructive hover:bg-destructive/15",
        "destructive-solid": "bg-destructive text-white hover:bg-red-700",
        whatsapp: "bg-green-600 text-white hover:bg-green-700",
        link: "rounded-md underline-offset-4 hover:underline",
      },
      size: {
        default: "min-h-11 px-5 text-sm",
        sm: "h-9 px-4 text-sm",
        /** The full-width call to action of a page. */
        lg: "h-14 w-full px-6 text-base",
        icon: "size-11",
        "icon-sm": "size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  type,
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
      // A plain button never submits by accident; `asChild` children keep their own semantics.
      type={asChild ? type : (type ?? "button")}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

/**
 * Round, icon-only button. `label` is required: it is the accessible name and the tooltip.
 * Pass `asChild` with a `Link` for an icon link.
 */
function IconButton({
  label,
  className,
  variant = "ghost",
  size = "icon",
  ...props
}: React.ComponentProps<typeof Button> & { label: string }) {
  return (
    <Button
      aria-label={label}
      title={label}
      variant={variant}
      size={size}
      className={cn("relative active:scale-95", className)}
      {...props}
    />
  )
}

export { Button, IconButton, buttonVariants }
