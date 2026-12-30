import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const variants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg border-[1.5px] text-center text-base leading-tight font-semibold no-underline transition-[background-color,scale] duration-150 select-none focus-visible:rounded-lg active:scale-[0.97] aria-disabled:cursor-progress aria-disabled:opacity-70 disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        // Yellow marks the one main action on a screen.
        default: "border-transparent bg-primary font-bold text-primary-foreground hover:bg-primary-hover",
        secondary: "border-secondary bg-secondary text-secondary-foreground hover:bg-brand-deep",
        outline: "border-line bg-card text-foreground hover:bg-mint",
        ghost: "border-transparent bg-transparent text-foreground underline decoration-2 underline-offset-[0.2em] hover:bg-card/65",
        destructive: "border-destructive bg-card text-destructive hover:bg-destructive-soft",
        "destructive-solid": "border-destructive bg-destructive text-white hover:bg-[#8a1712]",
      },
      size: {
        // Every tappable size is at least 44px tall (mobile tap target).
        default: "min-h-11 px-4 py-2",
        lg: "min-h-11 px-5 py-2",
        icon: "size-11",
        "icon-lg": "size-12",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

/** Classes for links that look like buttons. Merged with cn, so a className really replaces the default it conflicts with. */
const buttonVariants = (props?: Parameters<typeof variants>[0]) => cn(variants(props))

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof variants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={buttonVariants({ variant, size, className })}
      {...props}
    />
  )
}

export { Button, buttonVariants }
