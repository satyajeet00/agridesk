import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const TONES = {
  danger: { value: "text-destructive", chip: "bg-destructive-soft text-destructive" },
  success: { value: "text-success", chip: "bg-success-soft text-success" },
  info: { value: "text-foreground", chip: "bg-info-soft text-info" },
  warning: { value: "text-warning", chip: "bg-warning-soft text-warning" },
  neutral: { value: "text-foreground", chip: "bg-muted text-muted-foreground" },
} as const;

export function StatCard({
  label, sublabel, value, icon: Icon, tone = "neutral", href,
}: {
  label: string; sublabel?: string; value: React.ReactNode; icon: LucideIcon;
  tone?: keyof typeof TONES; href?: string;
}) {
  const t = TONES[tone];
  const body = (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className={cn("tabular mt-1 text-xl font-bold leading-tight break-words @[15rem]:text-2xl @[19rem]:text-3xl", t.value)}>{value}</p>
        {sublabel && <p className="mt-1 text-xs text-muted-foreground">{sublabel}</p>}
      </div>
      <div className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-xl", t.chip)}>
        <Icon className="h-5 w-5" aria-hidden />
      </div>
    </div>
  );
  const cls = "@container block rounded-xl border bg-card p-5 shadow-sm transition-shadow";
  return href ? (
    <Link href={href} className={cn(cls, "hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 outline-none")}>{body}</Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}
