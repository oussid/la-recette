import * as React from "react"
import { cn } from "cn"
import { fieldSurface } from "@/components/ui/input"

/** Grows with its content (`field-sizing: content`), from three lines up to a cap. */
function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(fieldSurface, "flex field-sizing-content max-h-72 min-h-24 resize-none px-4 py-3", className)}
      {...props}
    />
  )
}

export { Textarea }
