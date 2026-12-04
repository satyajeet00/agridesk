import { useId } from "react";
import { cn } from "@/lib/utils";

const SIZES = { sm: "h-8 w-8", md: "h-9 w-9", lg: "h-11 w-11", xl: "h-14 w-14" } as const;

/** Beejaank (बीजांक = seed + figures) mark: a seedling growing out of an open account book. Drawn in-house. */
export function BrandMark({ size = "md", className }: { size?: keyof typeof SIZES; className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 48 48" className={cn(SIZES[size], "shrink-0", className)} aria-hidden focusable="false">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#16a34a" />
          <stop offset="1" stopColor="#14532d" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="13" fill={`url(#${id})`} />
      <path d="M9 31.5c5-1.6 10-1 15 2 5-3 10-3.6 15-2v5.2c-5-1.6-10-1-15 2-5-3-10-3.6-15-2z" fill="#fff" />
      <path d="M24 32.5V19" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24 24.5c-6 0-9.6-3.6-9.6-9.4 5.9 0 9.6 3.6 9.6 9.4z" fill="#bbf7d0" />
      <path d="M24 20.5c0-6.6 3.9-10.6 11-10.6 0 6.6-4 10.6-11 10.6z" fill="#fff" />
    </svg>
  );
}

/** Mark + wordmark. `tone="dark"` for the green sidebar and dark panels. */
export function Logo({
  size = "md", tone = "light", className,
}: { size?: keyof typeof SIZES; tone?: "light" | "dark"; className?: string }) {
  const text = size === "xl" ? "text-3xl" : size === "lg" ? "text-2xl" : size === "sm" ? "text-lg" : "text-xl";
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark size={size} />
      <span className="flex flex-col leading-none">
        <span className={cn(text, "tracking-tight", tone === "dark" ? "text-white" : "text-foreground")}>
          <span className="font-semibold">Beej</span>
          <span className={cn("font-extrabold", tone === "dark" ? "text-sidebar-primary" : "text-primary")}>aank</span>
        </span>
        {(size === "lg" || size === "xl") && (
          <span className={cn("mt-1 text-sm font-semibold", tone === "dark" ? "text-sidebar-muted" : "text-muted-foreground")} lang="hi">बीजांक</span>
        )}
      </span>
    </span>
  );
}
