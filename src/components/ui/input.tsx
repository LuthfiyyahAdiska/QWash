import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-lg border border-input bg-white px-3 py-2 text-[14px] text-[#11181c] transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-[#87929d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b6bcb]/25 focus-visible:border-[#0b6bcb] disabled:cursor-not-allowed disabled:opacity-50",
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";

export { Input };
