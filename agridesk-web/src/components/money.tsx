import { cn } from "@/lib/utils";
import { formatINR } from "@/lib/format";

/** A farmer balance: udhari in red, advance in green, zero as "चुकता". */
export function Balance({ value, className }: { value: number; className?: string }) {
  if (Math.abs(value) < 0.005) {
    return <span className={cn("text-sm font-semibold text-success", className)}>✓ चुकता</span>;
  }
  if (value < 0) {
    return (
      <span className={cn("tabular text-sm font-semibold text-success", className)} title="एडवांस जमा">
        {formatINR(-value)} एडवांस
      </span>
    );
  }
  return <span className={cn("tabular text-sm font-semibold text-destructive", className)}>{formatINR(value)}</span>;
}

export function Money({ value, className }: { value: number; className?: string }) {
  return <span className={cn("tabular", className)}>{formatINR(value)}</span>;
}
