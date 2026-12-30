import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

/**
 * Taste Skill 2.6 Restrained Status Chips:
 * Quiet ink/surface tones with one clear status signal instead of rainbow pills.
 */
const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[12px] font-medium leading-tight transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-[#11181c] text-white",
        secondary:
          "border-[rgba(17,24,28,0.1)] bg-[#f3f4f2] text-[#2b333b]",
        cyan:
          "border-[#0b6bcb]/20 bg-[#edf4fc] text-[#0954a1]",
        purple:
          "border-[rgba(17,24,28,0.12)] bg-[#f3f4f2] text-[#11181c]",
        warning:
          "border-amber-700/20 bg-amber-50/90 text-amber-900",
        success:
          "border-emerald-700/20 bg-emerald-50/90 text-emerald-900",
        destructive:
          "border-red-700/20 bg-red-50 text-red-900",
        outline:
          "border-[rgba(17,24,28,0.14)] bg-white text-[#3a444c]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
