"use client";

import Link from "next/link";
import { useT } from "@/i18n";
import { AlertTriangle, Crown } from "lucide-react";
import type { Dealer } from "@/lib/api";

export function TrialBanner({ dealer, isOwner }: { dealer: Dealer | null; isOwner: boolean }) {
  const all = useT();
  const t = all.plan;
  if (!dealer || dealer.subscriptionStatus === "active" && dealer.daysLeft > 3) return null;

  if (dealer.subscriptionStatus === "expired") {
    return (
      <div role="status" className="flex flex-col items-start justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive-soft px-4 py-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-destructive" aria-hidden />
          <p className="text-sm text-destructive-soft-foreground">
            <span className="font-semibold">{t.expiredTitle}</span> {t.expiredBody}
          </p>
        </div>
        {isOwner ? (
          <Link href="/dashboard/upgrade" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-destructive px-4 py-2 text-xs font-medium text-white hover:opacity-90">
            <Crown className="h-3.5 w-3.5" aria-hidden /> {t.subscribeNow}
          </Link>
        ) : (
          <p className="text-xs text-destructive-soft-foreground">{t.askOwner}</p>
        )}
      </div>
    );
  }

  if (dealer.daysLeft > 5) return null;
  const isTrial = dealer.subscriptionStatus === "trial";
  return (
    <div role="status" className="flex flex-col items-start justify-between gap-3 rounded-xl border border-warning/30 bg-warning-soft px-4 py-3 sm:flex-row sm:items-center">
      <div className="flex items-center gap-2">
        <Crown className="h-4 w-4 shrink-0 text-warning" aria-hidden />
        <p className="text-sm text-warning-soft-foreground">
          <span className="font-semibold">{isTrial ? t.trial : t.plan}: {t.daysLeft(dealer.daysLeft)}</span>{" "}
          {isTrial ? t.trialHint : t.renewHint}
        </p>
      </div>
      {isOwner && (
        <Link href="/dashboard/upgrade" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-warning px-4 py-2 text-xs font-medium text-white hover:opacity-90">
          <Crown className="h-3.5 w-3.5" aria-hidden /> {all.common.perMonth}
        </Link>
      )}
    </div>
  );
}
