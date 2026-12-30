"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function TrackingSearchForm({
  defaultValue = "",
  compact = false,
}: {
  defaultValue?: string;
  compact?: boolean;
}) {
  const [code, setCode] = useState(defaultValue);
  const [isLoading, setIsLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      inputRef.current?.focus();
      return;
    }
    setIsLoading(true);
    router.push(`/track/${encodeURIComponent(cleaned)}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={
        compact
          ? "flex w-full flex-col gap-2 sm:flex-row"
          : "flex w-full max-w-lg flex-col gap-2.5 sm:flex-row sm:items-center"
      }
    >
      <div className="relative flex-1 min-w-0">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#636d77]" />
        <Input
          ref={inputRef}
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="QW-2612-8K4P"
          aria-label="Nomor Resi Laundry"
          className={
            compact
              ? "pl-10 font-mono text-[13.5px] uppercase"
              : "h-11 border-[rgba(17,24,28,0.18)] bg-white pl-10 font-mono text-[14.5px] uppercase tracking-[0.02em]"
          }
        />
      </div>
      <Button
        type="submit"
        variant="brand"
        size={compact ? "default" : "lg"}
        disabled={isLoading}
        className="shrink-0"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Memuat
          </>
        ) : (
          "Lihat Status"
        )}
      </Button>
    </form>
  );
}
