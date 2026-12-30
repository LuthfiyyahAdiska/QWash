import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-45 cursor-pointer [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[#11181c] text-white hover:bg-[#232d33] active:bg-[#0a0f12]",
        brand:
          "bg-[#0b6bcb] text-white hover:bg-[#0958a8] active:bg-[#074787]",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-red-800",
        outline:
          "border border-[rgba(17,24,28,0.14)] bg-white text-[#11181c] hover:bg-[#f6f6f3]",
        secondary:
          "bg-[#eef0ee] text-[#11181c] hover:bg-[#e3e6e3]",
        ghost: "text-[#3a444c] hover:bg-[#eef0ee] hover:text-[#11181c]",
        link: "text-[#0b6bcb] underline-offset-4 hover:underline",
        whatsapp:
          "bg-[#15803d] text-white hover:bg-[#166534]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-[13px]",
        lg: "h-11 rounded-lg px-5 text-[15px]",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
