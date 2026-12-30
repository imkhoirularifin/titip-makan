"use client"

import { Checkbox as CheckboxPrimitive } from "@base-ui/react/checkbox"
import { cn } from "cn"
import { CheckIcon } from "lucide-react"

function Checkbox({ className, ...props }: CheckboxPrimitive.Root.Props) {
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      className={cn(
        "grid size-[1.6rem] shrink-0 cursor-pointer place-items-center rounded-[0.45rem] border-2 border-input bg-card text-white transition-[background-color,scale] duration-300 ease-spring focus-visible:rounded-[0.45rem] aria-invalid:border-destructive data-checked:scale-[1.08] data-checked:border-brand data-checked:bg-brand",
        className
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="grid place-content-center">
        <CheckIcon className="check-draw size-4 stroke-3" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

export { Checkbox }
