import { cn } from "@/lib/utils";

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
  if (status === "cancelled") return <Badge tone="muted">रद्द</Badge>;
  if (status === "partial") return <Badge tone="warning">उधारी बाकी</Badge>;
  return <Badge tone="success">पूरा भुगतान</Badge>;
}

export function MethodBadge({ method }: { method: string }) {
  if (method === "upi") return <Badge tone="info">UPI</Badge>;
  if (method === "credit") return <Badge tone="danger">उधारी</Badge>;
  return <Badge tone="success">नकद</Badge>;
}
