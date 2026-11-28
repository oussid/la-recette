import * as React from "react"
import { cn } from "cn"

/**
 * The filled field look shared by inputs, textareas, select triggers and input groups:
 * grey at rest, white with an ink border while focused, red when `aria-invalid`.
 */
const fieldSurface =
  "w-full min-w-0 rounded-xl border border-transparent bg-muted text-base transition-colors outline-none placeholder:text-muted-foreground/70 hover:border-border focus-visible:border-foreground focus-visible:bg-background focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:bg-destructive/5"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        fieldSurface,
        "h-12 px-4 file:mr-3 file:h-8 file:rounded-full file:border-0 file:bg-background file:px-3 file:text-sm file:font-semibold file:text-foreground",
        type === "file" && "h-auto py-2",
        className
      )}
      {...props}
    />
  )
}

export { Input, fieldSurface }
