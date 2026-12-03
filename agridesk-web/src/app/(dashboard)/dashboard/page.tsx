"use client";

import Link from "next/link";
import { Users, AlertTriangle, TrendingUp, BookOpen, ArrowUpRight, PackageX, Receipt, Wallet, CalendarDays } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { formatDate, formatINR, initials } from "@/lib/format";
import { useDealer } from "@/lib/dealer-context";
import { useT } from "@/i18n";
import { StatCard } from "@/components/stat-card";
import { ErrorState } from "@/components/states";
import { BillStatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import DashboardLoading from "./loading";

export default function DashboardPage() {
  const t = useT();
  const { session } = useDealer();
  const { data, error, reload } = useLoad(() => api.dashboard.overview());

  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <DashboardLoading />;

  const firstName = session.name?.split(" ")[0] ?? "";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t.dash.title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t.dash.greeting(firstName)}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/dashboard/billing?new=1" className={buttonVariants()}>
            <Receipt className="h-4 w-4" /> {t.dash.newBill}
          </Link>
          <Link href="/dashboard/ledger?action=payment" className={buttonVariants({ variant: "outline" })}>
            <Wallet className="h-4 w-4" /> {t.dash.takePayment}
          </Link>
        </div>
      </div>

      {data.todaySales !== null && data.monthSales !== null && (
        <section aria-label={t.dash.salesSection} className="grid gap-4 sm:grid-cols-2">
          <StatCard label={t.dash.todaySales} sublabel={t.dash.todaySalesSub} value={formatINR(data.todaySales)} icon={TrendingUp} tone="success" href="/dashboard/billing" />
          <StatCard label={t.dash.monthSales} sublabel={t.dash.monthSalesSub} value={formatINR(data.monthSales)} icon={CalendarDays} tone="success" />
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label={t.dash.totalCredit} sublabel={t.dash.totalCreditSub} value={formatINR(data.totalOutstanding)} icon={BookOpen} tone="danger" href="/dashboard/ledger" />
        <StatCard label={t.dash.farmers} sublabel={t.dash.farmersSub} value={data.totalFarmers} icon={Users} tone="info" href="/dashboard/farmers" />
        <StatCard label={t.dash.expiring} sublabel={t.dash.expiringSub} value={data.expiringStock} icon={AlertTriangle} tone="warning" href="/dashboard/inventory" />
        <StatCard label={t.dash.lowStock} sublabel={t.dash.lowStockSub} value={data.lowStock} icon={PackageX} tone={data.lowStock > 0 ? "danger" : "neutral"} href="/dashboard/inventory?filter=low" />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <section className="rounded-xl border bg-card p-5 shadow-sm lg:col-span-2" aria-labelledby="debtors-h">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="debtors-h" className="text-base font-semibold">{t.dash.topDebtors}</h2>
            <Link href="/dashboard/farmers" className="flex items-center gap-0.5 text-xs font-medium text-primary hover:underline">
              {t.dash.seeAll} <ArrowUpRight className="h-3 w-3" aria-hidden />
            </Link>
          </div>
          {data.topDebtors.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{t.dash.noCredit}</p>
          ) : (
            <ul className="divide-y">
              {data.topDebtors.map((f) => (
                <li key={f.id}>
                  <Link href={`/dashboard/farmers/view?id=${f.id}`} className="flex items-center justify-between gap-3 rounded-lg px-1 py-2.5 hover:bg-muted">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">{initials(f.name)}</div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{f.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{f.village || f.phone}</p>
                      </div>
                    </div>
                    <span className="tabular text-sm font-semibold text-destructive">{formatINR(f.outstandingBalance)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border bg-card p-5 shadow-sm lg:col-span-3" aria-labelledby="bills-h">
          <div className="mb-3 flex items-center justify-between">
            <h2 id="bills-h" className="text-base font-semibold">{t.dash.recentBills}</h2>
            <Link href="/dashboard/billing" className="flex items-center gap-0.5 text-xs font-medium text-primary hover:underline">
              {t.dash.seeAll} <ArrowUpRight className="h-3 w-3" aria-hidden />
            </Link>
          </div>
          {data.recentBills.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-muted-foreground">{t.dash.noBills}</p>
              <Link href="/dashboard/billing?new=1" className={cn(buttonVariants({ size: "sm" }), "mt-3")}>{t.dash.firstBill}</Link>
            </div>
          ) : (
            <ul className="divide-y">
              {data.recentBills.map((b) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">{initials(b.farmerName)}</div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{b.farmerName}</p>
                      <p className="text-xs text-muted-foreground">{b.billNo} · {formatDate(b.createdAt)}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="tabular text-sm font-semibold">{formatINR(b.totalAmount)}</p>
                    {b.creditAmount > 0 ? (
                      <p className="tabular text-xs text-destructive">{t.dash.creditLabel(formatINR(b.creditAmount))}</p>
                    ) : (
                      <BillStatusBadge status={b.status} />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
