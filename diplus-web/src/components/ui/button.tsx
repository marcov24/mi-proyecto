import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "../../lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 transition-all ease-in-out duration-300 disabled:cursor-not-allowed disabled:pointer-events-none disabled:select-none px-4 py-2 select-none cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-primary text-white hover:bg-primary",
        destructive:
          "bg-rose-500 text-white hover:bg-rose-500/90",
        outline:
          "border border-zinc-300 bg-background  hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-zinc-200 text-secondary-foreground  hover:bg-zinc-300",
        tertiary:
          "text-primary hover:bg-primary/10 border border-primary",
        ghost: "hover:bg-zinc-200 ",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-8 ",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        icon: "h-8 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }