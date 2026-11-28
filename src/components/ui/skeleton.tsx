import { cn } from "cn"

/**
 * Loading placeholder. A block-level span, so it is valid anywhere, inline text included
 * (pass `inline-block` there). Recolour it with a `bg-*` class, e.g. on the ink hero.
 */
function Skeleton({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden
      data-slot="skeleton"
      className={cn("block animate-pulse rounded-md bg-muted motion-reduce:animate-none", className)}
      {...props}
    />
  )
}

export { Skeleton }
