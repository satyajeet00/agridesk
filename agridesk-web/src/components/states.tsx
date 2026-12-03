"use client";

import { AlertCircle, RotateCw, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/errors";

export function EmptyState({
  icon: Icon, title, hint, action,
}: { icon: LucideIcon; title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-accent">
        <Icon className="h-7 w-7 text-primary" aria-hidden />
      </div>
      <div>
        <p className="font-medium text-foreground">{title}</p>
        {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-card px-4 py-14 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive-soft">
        <AlertCircle className="h-7 w-7 text-destructive" aria-hidden />
      </div>
      <p className="max-w-sm text-sm text-foreground">{errorMessage(error, "डेटा लोड नहीं हो पाया।")}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RotateCw className="h-4 w-4" /> दोबारा कोशिश करें
        </Button>
      )}
    </div>
  );
}
