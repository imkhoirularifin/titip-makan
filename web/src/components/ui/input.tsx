import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

export const fieldClass =
  "w-full min-w-0 rounded-lg border-[1.5px] border-input bg-card px-3 py-2 text-base transition-colors placeholder:text-[#66706c] hover:border-foreground focus-visible:rounded-lg focus-visible:border-foreground focus-visible:outline-offset-1 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:bg-destructive-soft"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return <InputPrimitive type={type} data-slot="input" className={cn(fieldClass, "min-h-[2.9rem]", className)} {...props} />
}

export { Input }
