"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, Search, BookOpen, Trash2, ChevronDown, MessageCircle, Receipt } from "lucide-react";
import { toast } from "sonner";
import { api, type LedgerEntry } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { useDealer } from "@/lib/dealer-context";
import { errorMessage } from "@/lib/errors";
import { useT } from "@/i18n";
import { formatDate, formatINR, initials } from "@/lib/format";
import { openWhatsApp, reminderMessage } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DeleteConfirm } from "@/components/delete-confirm";
import { PageHeader } from "@/components/page-header";
import { EmptyState, ErrorState } from "@/components/states";
import { Badge } from "@/components/status-badge";
import { LedgerEntryDialog, type EntryType } from "@/components/ledger-entry-dialog";
import LedgerLoading from "./loading";

const PAGE_SIZE = 25;
const inputCls =
  "h-10 rounded-lg border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

function Ledger() {
  const t = useT();
  const params = useSearchParams();
  const { isOwner, readOnly, shopName } = useDealer();
  const { data, error, reload } = useLoad(async () => {
    const [farmers, entries] = await Promise.all([api.farmers.list(), api.ledger.list()]);
    return { farmers, entries };
  });
  const [entryType, setEntryType] = useState<EntryType | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"all" | "credit" | "payment">("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [deleteTarget, setDeleteTarget] = useState<LedgerEntry | null>(null);

  // Deep link from the dashboard: /dashboard/ledger?action=payment
  useEffect(() => {
    const a = params.get("action");
    if ((a === "payment" || a === "credit") && !readOnly) setEntryType(a);
  }, [params, readOnly]);

  const filtered = useMemo(() => {
    let r = data?.entries ?? [];
    const q = search.trim().toLowerCase();
    if (q) r = r.filter((e) => e.farmerName.toLowerCase().includes(q) || e.farmerPhone.includes(q));
    if (typeFilter !== "all") r = r.filter((e) => e.type === typeFilter);
    if (dateFrom) {
      const from = new Date(`${dateFrom}T00:00:00+05:30`);
      r = r.filter((e) => new Date(e.date) >= from);
    }
    if (dateTo) {
      const to = new Date(`${dateTo}T23:59:59.999+05:30`);
      r = r.filter((e) => new Date(e.date) <= to);
    }
    return r;
  }, [data, search, typeFilter, dateFrom, dateTo]);

  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data) return <LedgerLoading />;

  const debtors = data.farmers.filter((f) => f.outstandingBalance > 0);
  const totalOutstanding = debtors.reduce((s, f) => s + f.outstandingBalance, 0);
  const filtering = !!(search || dateFrom || dateTo || typeFilter !== "all");
  const visible = filtered.slice(0, visibleCount);

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await api.ledger.delete(deleteTarget.id);
      toast.success(t.ledger.deleted);
      await reload();
    } catch (e) {
      toast.error(errorMessage(e, t.ledger.deleteFailed));
    }
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-5">
      <PageHeader title={t.ledger.title} subtitle={t.ledger.subtitle} />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-destructive/20 bg-destructive-soft p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-destructive-soft-foreground">{t.ledger.totalDue}</p>
              <p className="tabular mt-1 text-3xl font-bold text-destructive">{formatINR(totalOutstanding)}</p>
              <p className="mt-1 text-xs text-destructive-soft-foreground">{t.ledger.dueCount(debtors.length)}</p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-card">
              <BookOpen className="h-5 w-5 text-destructive" aria-hidden />
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={() => setEntryType("credit")}
            disabled={readOnly}
            className="rounded-xl border-2 border-dashed border-destructive/30 bg-card p-3 text-center outline-none transition-colors hover:bg-destructive-soft focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          >
            <ArrowUpRight className="mx-auto h-5 w-5 text-destructive" aria-hidden />
            <p className="mt-1.5 text-sm font-semibold text-destructive">{t.ledger.giveCredit}</p>
            <p className="text-xs text-muted-foreground">Add Credit</p>
          </button>
          <button
            onClick={() => setEntryType("payment")}
            disabled={readOnly}
            className="rounded-xl border-2 border-dashed border-primary/30 bg-card p-3 text-center outline-none transition-colors hover:bg-success-soft focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
          >
            <ArrowDownLeft className="mx-auto h-5 w-5 text-success" aria-hidden />
            <p className="mt-1.5 text-sm font-semibold text-success">{t.ledger.takePayment}</p>
            <p className="text-xs text-muted-foreground">Record Payment</p>
          </button>
          <div className="space-y-1.5 rounded-xl border-2 border-dashed border-primary/30 bg-card p-3 text-center">
            <MessageCircle className="mx-auto h-5 w-5 text-whatsapp" aria-hidden />
            <label htmlFor="reminder-pick" className="block text-xs font-semibold text-foreground">{t.ledger.sendReminder}</label>
            <select
              id="reminder-pick"
              disabled={debtors.length === 0}
              onChange={(e) => {
                const f = debtors.find((d) => d.id === e.target.value);
                if (f) openWhatsApp(f.phone, reminderMessage(f.name, f.outstandingBalance, shopName));
                e.target.value = "";
              }}
              className="w-full rounded border border-input bg-card px-1 py-1.5 text-xs"
            >
              <option value="">{debtors.length ? t.ledger.pickFarmer : t.ledger.noneDue}</option>
              {debtors.map((f) => (
                <option key={f.id} value={f.id}>{f.name} — {formatINR(f.outstandingBalance)}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-col flex-wrap gap-3 sm:flex-row">
        <div className="relative min-w-[200px] max-w-sm flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input type="search" aria-label={t.ledger.searchFarmer} placeholder={t.ledger.searchPlaceholder} value={search}
            onChange={(e) => setSearch(e.target.value)} className={`${inputCls} w-full pl-9`} />
        </div>
        <select aria-label={t.ledger.type} value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)} className={inputCls}>
          <option value="all">{t.ledger.all}</option>
          <option value="credit">{t.ledger.credit}</option>
          <option value="payment">{t.ledger.payment}</option>
        </select>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:gap-3">
          <label className="min-w-0 text-xs text-muted-foreground sm:contents">
            <span className="mb-1 block sm:sr-only">{t.ledger.from}</span>
            <input type="date" aria-label={t.ledger.from} value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={`${inputCls} w-full min-w-0 sm:w-auto`} />
          </label>
          <label className="min-w-0 text-xs text-muted-foreground sm:contents">
            <span className="mb-1 block sm:sr-only">{t.ledger.to}</span>
            <input type="date" aria-label={t.ledger.to} value={dateTo} onChange={(e) => setDateTo(e.target.value)} className={`${inputCls} w-full min-w-0 sm:w-auto`} />
          </label>
        </div>
        {filtering && (
          <Button variant="ghost" onClick={() => { setSearch(""); setDateFrom(""); setDateTo(""); setTypeFilter("all"); }}>
            {t.ledger.clearFilters}
          </Button>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted hover:bg-muted">
              <TableHead>{t.ledger.colFarmer}</TableHead>
              <TableHead className="hidden sm:table-cell">{t.ledger.colType}</TableHead>
              <TableHead className="text-right sm:text-left">{t.ledger.colAmount}</TableHead>
              <TableHead className="hidden sm:table-cell">{t.ledger.colNote}</TableHead>
              <TableHead className="hidden sm:table-cell">{t.ledger.colDate}</TableHead>
              <TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState
                    icon={BookOpen}
                    title={filtering ? t.ledger.noMatch : t.ledger.empty}
                    hint={filtering ? t.ledger.noMatchHint : t.ledger.emptyHint}
                  />
                </TableCell>
              </TableRow>
            ) : (
              visible.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <Link href={`/dashboard/farmers/view?id=${e.farmerId}`} className="flex items-center gap-2 hover:underline">
                      <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground sm:flex">{initials(e.farmerName)}</span>
                      <span className="min-w-0">
                        <span className="block max-w-[11rem] truncate text-sm font-medium sm:max-w-[14rem]">{e.farmerName}</span>
                        <span className="hidden text-xs text-muted-foreground sm:block">{e.farmerPhone}</span>
                        <span className="block text-xs text-muted-foreground sm:hidden">{formatDate(e.date)}{e.billNo ? ` · ${t.ledger.bill(e.billNo)}` : ""}</span>
                      </span>
                    </Link>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">
                    {e.type === "credit" ? <Badge tone="danger">{t.ledger.badgeCredit}</Badge> : <Badge tone="success">{t.ledger.badgePayment}</Badge>}
                  </TableCell>
                  <TableCell className="text-right sm:text-left">
                    <span className="sr-only sm:hidden">{e.type === "credit" ? `${t.ledger.badgeCredit} ` : `${t.ledger.badgePayment} `}</span>
                    <span className={`tabular text-sm font-semibold ${e.type === "credit" ? "text-destructive" : "text-success"}`}>
                      {e.type === "credit" ? "+" : "-"}{formatINR(e.amount)}
                    </span>
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                    {e.billNo ? (
                      <span className="inline-flex items-center gap-1"><Receipt className="h-3.5 w-3.5" aria-hidden />{t.ledger.bill(e.billNo)}</span>
                    ) : e.note || "—"}
                  </TableCell>
                  <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground sm:table-cell">{formatDate(e.date)}</TableCell>
                  <TableCell>
                    {isOwner && !e.billId && (
                      <Tooltip>
                        <TooltipTrigger aria-label={t.common.delete} onClick={() => setDeleteTarget(e)}
                          className="rounded-lg p-2 text-muted-foreground hover:bg-destructive-soft hover:text-destructive">
                          <Trash2 className="h-4 w-4" />
                        </TooltipTrigger>
                        <TooltipContent>{t.common.delete}</TooltipContent>
                      </Tooltip>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {visibleCount < filtered.length && (
          <div className="border-t p-3 text-center">
            <Button variant="ghost" onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}>
              <ChevronDown className="h-4 w-4" /> {t.ledger.more(filtered.length - visibleCount)}
            </Button>
          </div>
        )}
      </div>

      <LedgerEntryDialog
        open={entryType !== null}
        type={entryType ?? "credit"}
        farmers={data.farmers}
        onOpenChange={(o) => !o && setEntryType(null)}
        onSaved={reload}
      />
      <DeleteConfirm
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t.ledger.deleteTitle}
        description={t.ledger.deleteDesc(deleteTarget?.farmerName ?? "")}
      />
    </div>
  );
}

export default function LedgerPage() {
  return (
    <Suspense fallback={<LedgerLoading />}>
      <Ledger />
    </Suspense>
  );
}
