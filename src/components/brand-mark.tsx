import { cn } from "@/lib/utils";

/**
 * Single-ink geometric mark: a laundry drum window crossed by a waterline.
 * Drawn in currentColor with one focal waterline accent — no gradients or clip-art.
 */
export function BrandMark({
  className,
  size = "md",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const boxSize =
    size === "sm" ? "h-7 w-7" : size === "lg" ? "h-10 w-10" : "h-8 w-8";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-lg bg-[#11181c] text-white",
        boxSize,
        className
      )}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className="h-[62%] w-[62%]"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="8.25" />
        <path
          d="M5.2 13.2c1.8-1.4 3.8-1.4 5.6 0s3.8 1.4 5.6 0l2.4-1.3"
          stroke="#5eb0ff"
          strokeWidth="2.1"
        />
      </svg>
    </span>
  );
}
