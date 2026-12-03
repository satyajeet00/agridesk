"use client";

import { cn } from "@/lib/utils";
import { useT } from "@/i18n";

const TONES = {
  success: "bg-success-soft text-success-soft-foreground",
  warning: "bg-warning-soft text-warning-soft-foreground",
  danger: "bg-destructive-soft text-destructive-soft-foreground",
  info: "bg-info-soft text-info",
  muted: "bg-muted text-muted-foreground",
} as const;

export function Badge({ tone, children, className }: { tone: keyof typeof TONES; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap", TONES[tone], className)}>
      {children}
    </span>
  );
}

export function BillStatusBadge({ status }: { status: "paid" | "partial" | "cancelled" }) {
  const t = useT().badge;
  if (status === "cancelled") return <Badge tone="muted">{t.cancelled}</Badge>;
  if (status === "partial") return <Badge tone="warning">{t.partial}</Badge>;
  return <Badge tone="success">{t.paid}</Badge>;
}

export function MethodBadge({ method }: { method: string }) {
  const t = useT().badge;
  if (method === "upi") return <Badge tone="info">UPI</Badge>;
  if (method === "credit") return <Badge tone="danger">{t.credit}</Badge>;
  return <Badge tone="success">{t.cash}</Badge>;
}
