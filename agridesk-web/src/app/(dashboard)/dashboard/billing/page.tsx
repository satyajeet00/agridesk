"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Search, Receipt, Eye, Printer, Ban } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { api, type Bill } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { useDealer } from "@/lib/dealer-context";
import { errorMessage } from "@/lib/errors";
import { useT } from "@/i18n";
import { formatDate, formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DeleteConfirm } from "@/components/delete-confirm";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { BillStatusBadge, MethodBadge } from "@/components/status-badge";
import { NewBillDialog } from "./new-bill-dialog";
import { BillDetailDialog } from "./bill-detail-dialog";
import BillingLoading from "./loading";

type StatusFilter = "all" | "partial" | "cancelled";

function Billing() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const { isOwner, readOnly, shopName } = useDealer();
  const { data, error, reload } = useLoad(async () => {
    const [bills, farmers, products] = await Promise.all([api.bills.list(), api.farmers.list(), api.products.list()]);
    return { bills, farmers, products };
  });
  const [formOpen, setFormOpen] = useState(false);
  const [detail, setDetail] = useState<Bill | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Bill | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");

  useEffect(() => {
    if (params.get("new") === "1" && !readOnly) {
      setFormOpen(true);
      router.replace("/dashboard/billing");
    }
  }, [params, readOnly, router]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.bills ?? []).filter((b) => {
      if (status === "partial" && !(b.status === "partial")) return false;
      if (status === "cancelled" && b.status !== "cancelled") return false;
      return !q || b.farmerName.toLowerCase().includes(q) || b.billNo.toLowerCase().includes(q) || b.farmerPhone.includes(q);
    });
  }, [data, search, status]);

  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <BillingLoading />;

  const active = data.bills.filter((b) => b.status !== "cancelled");
  const openNew = () => setFormOpen(true);

  async function handleCancel() {
    if (!cancelTarget) return;
    try {
      await api.bills.cancel(cancelTarget.id);
      toast.success(t.billing.cancelled, { description: t.billing.cancelledDesc });
      await reload();
    } catch (e) {
      toast.error(errorMessage(e, t.billing.cancelFailed));
    }
    setCancelTarget(null);
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={t.billing.title}
        subtitle={t.billing.subtitle(active.length, formatINR(active.reduce((s, b) => s + b.totalAmount, 0)))}
        action={<Button onClick={openNew} disabled={readOnly}><Plus className="h-4 w-4" /> {t.billing.newBill}</Button>}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input type="search" aria-label={t.billing.searchLabel} placeholder={t.billing.searchPlaceholder} value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-lg border border-input bg-card pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
        </div>
        <div role="tablist" aria-label={t.billing.filterLabel} className="inline-flex self-start rounded-lg border bg-card p-1">
          {([["all", t.billing.filterAll], ["partial", t.billing.filterPartial], ["cancelled", t.billing.filterCancelled]] as const).map(([v, label]) => (
            <button key={v} role="tab" aria-selected={status === v} onClick={() => setStatus(v)}
              className={cn("rounded-md px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring",
                status === v ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:text-foreground")}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted hover:bg-muted">
              <TableHead className="hidden sm:table-cell">{t.billing.colBill}</TableHead>
              <TableHead>{t.billing.colFarmer}</TableHead>
              <TableHead className="text-right sm:text-left">{t.billing.colAmount}</TableHead>
              <TableHead className="hidden sm:table-cell">{t.billing.colPaid}</TableHead>
              <TableHead className="hidden sm:table-cell">{t.billing.colDate}</TableHead>
              <TableHead className="w-20 sm:w-28"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  {search || status !== "all" ? (
                    <EmptyState icon={Search} title={t.billing.noMatch} hint={t.billing.noMatchHint} />
                  ) : (
                    <EmptyState icon={Receipt} title={t.billing.empty} hint={t.billing.emptyHint}
                      action={<Button size="sm" onClick={openNew} disabled={readOnly}><Plus className="h-4 w-4" /> {t.billing.firstBill}</Button>} />
                  )}
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((b) => {
                const cancelled = b.status === "cancelled";
                return (
                  <TableRow key={b.id} className={cn(cancelled && "opacity-70")}>
                    <TableCell className="hidden sm:table-cell">
                      <span className="font-mono text-sm">{b.billNo}</span>
                    </TableCell>
                    <TableCell>
                      <p className="max-w-[9.5rem] truncate text-sm font-medium sm:max-w-[12rem]">{b.farmerName}</p>
                      <p className="hidden text-xs text-muted-foreground sm:block">{b.farmerPhone}</p>
                      <p className="text-xs text-muted-foreground sm:hidden"><span className="font-mono">{b.billNo}</span> · {formatDate(b.createdAt)}</p>
                    </TableCell>
                    <TableCell className="text-right sm:text-left">
                      <p className={cn("tabular text-sm font-semibold", cancelled && "line-through")}>{formatINR(b.totalAmount)}</p>
                      {cancelled ? <BillStatusBadge status="cancelled" />
                        : b.creditAmount > 0 && <p className="tabular text-xs text-destructive">{t.billing.credit(formatINR(b.creditAmount))}</p>}
                    </TableCell>
                    <TableCell className="hidden sm:table-cell"><MethodBadge method={b.method} /></TableCell>
                    <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground sm:table-cell">{formatDate(b.createdAt)}</TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-0.5">
                        <Tooltip>
                          <TooltipTrigger aria-label={t.billing.view} onClick={() => setDetail(b)}
                            className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground">
                            <Eye className="h-4 w-4" />
                          </TooltipTrigger>
                          <TooltipContent>{t.billing.view}</TooltipContent>
                        </Tooltip>
                        <Tooltip>
                          <TooltipTrigger
                            aria-label={t.billing.print}
                            render={<Link href={`/dashboard/billing/invoice?id=${b.id}`} target="_blank" />}
                            className="hidden rounded-lg p-2 text-muted-foreground hover:bg-info-soft hover:text-info sm:inline-flex"
                          >
                            <Printer className="h-4 w-4" />
                          </TooltipTrigger>
                          <TooltipContent>{t.billing.printPdf}</TooltipContent>
                        </Tooltip>
                        {isOwner && !cancelled && (
                          <Tooltip>
                            <TooltipTrigger aria-label={t.billing.cancelBill} onClick={() => setCancelTarget(b)}
                              className="rounded-lg p-2 text-muted-foreground hover:bg-destructive-soft hover:text-destructive">
                              <Ban className="h-4 w-4" />
                            </TooltipTrigger>
                            <TooltipContent>{t.billing.cancelBill}</TooltipContent>
                          </Tooltip>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <NewBillDialog open={formOpen} onOpenChange={setFormOpen} farmers={data.farmers} products={data.products}
        onCreated={async (bill) => { await reload(); setDetail(bill); }} />
      <BillDetailDialog bill={detail} shopName={shopName} onOpenChange={(o) => !o && setDetail(null)} />
      <DeleteConfirm
        open={!!cancelTarget}
        onOpenChange={(o) => !o && setCancelTarget(null)}
        onConfirm={handleCancel}
        title={t.billing.cancelTitle(cancelTarget?.billNo ?? "")}
        description={t.billing.cancelDesc}
        confirmLabel={t.billing.cancelConfirm}
      />
    </div>
  );
}

export default function BillingPage() {
  return (
    <Suspense fallback={<BillingLoading />}>
      <Billing />
    </Suspense>
  );
}
