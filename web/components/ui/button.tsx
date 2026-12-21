import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-control border border-transparent text-[13.5px] font-medium whitespace-nowrap transition-[background-color,color,border-color,box-shadow,opacity,transform] duration-150 select-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:not-aria-[haspopup]:translate-y-px active:not-aria-[haspopup]:brightness-95 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-[15px]",
  {
    variants: {
      variant: {
        // The one filled button per view.
        default: "border-btn bg-linear-to-b from-btn-hi to-btn text-white shadow-primary hover:from-btn hover:to-btn",
        // Only for a yes to someone's request.
        approve: "border-approve bg-linear-to-b from-approve-hi to-approve text-white shadow-primary hover:from-approve hover:to-approve",
        // Only on the landing page, over a painting or the night bar.
        sun: "sun text-btn font-semibold hover:brightness-105",
        outline: "border-input bg-card shadow-control hover:bg-muted aria-expanded:bg-muted",
        secondary: "bg-secondary text-secondary-foreground hover:bg-muted",
        ghost: "text-muted-foreground hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground",
        // Decline and turn off: red text on a white button. Never a red fill.
        destructive: "border-bad/25 bg-card text-destructive shadow-control hover:border-bad/40 hover:bg-bad-bg",
        // Only the final confirm of a destructive action.
        danger: "border-destructive bg-linear-to-b from-no to-destructive text-white shadow-primary hover:from-destructive",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-[34px] gap-1.5 px-3.5",
        xs: "h-6 gap-1 px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-[29px] gap-1.5 px-2.5 text-[13px]",
        lg: "h-10 gap-1.5 px-4",
        icon: "size-[34px]",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-[29px]",
        "icon-lg": "size-10",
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
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
