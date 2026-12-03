"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, MessageCircle, Printer, Phone, MapPin, Wallet, HandCoins, BookOpen, Pencil, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { useDealer } from "@/lib/dealer-context";
import { formatDate, formatINR } from "@/lib/format";
import { errorMessage } from "@/lib/errors";
import { useT } from "@/i18n";
import { openWhatsApp, reminderMessage } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/states";
import { Balance } from "@/components/money";
import { LedgerEntryDialog, type EntryType } from "@/components/ledger-entry-dialog";
import { DeleteConfirm } from "@/components/delete-confirm";
import { FarmerFormDialog } from "../farmer-form";

function Statement() {
  const t = useT();
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const { shopName, dealer, readOnly, isOwner } = useDealer();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const { data, error, reload } = useLoad(() => api.farmers.statement(id), [id]);
  const [entryType, setEntryType] = useState<EntryType | null>(null);

  if (!id) return <ErrorState error={null} />;
  if (error && !data) return <ErrorState error={error} onRetry={reload} />;
  if (!data) {
    return (
      <div className="space-y-4" aria-busy="true">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const { farmer, entries, totalCredit, totalPayment } = data;
  const newestFirst = [...entries].reverse();

  return (
    <div className="space-y-5">
      <div className="print:hidden">
        <Link href="/dashboard/farmers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" aria-hidden /> {t.statement.allFarmers}
        </Link>
      </div>

      {/* Print-only letterhead */}
      <div className="hidden print:block">
        <p className="text-xl font-bold">{shopName}</p>
        {dealer?.address && <p className="text-sm">{dealer.address}</p>}
        <p className="text-sm">{dealer?.phone}{dealer?.gstin ? ` · GSTIN ${dealer.gstin}` : ""}</p>
        <p className="mt-3 text-base font-semibold">{t.statement.title} · {formatDate(new Date().toISOString())}</p>
      </div>

      <section className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold tracking-tight">{farmer.name}</h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <a href={`tel:${farmer.phone}`} className="inline-flex items-center gap-1 hover:text-foreground">
                <Phone className="h-3.5 w-3.5" aria-hidden />{farmer.phone}
              </a>
              {farmer.village && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" aria-hidden />{farmer.village}</span>}
              {farmer.crops && <span>{t.statement.crops(farmer.crops)}</span>}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{t.statement.balance}</p>
            <Balance value={farmer.outstandingBalance} className="text-3xl" />
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-3 border-t pt-4 text-sm sm:max-w-md">
          <div><dt className="text-muted-foreground">{t.statement.totalCredit}</dt><dd className="tabular font-semibold">{formatINR(totalCredit)}</dd></div>
          <div><dt className="text-muted-foreground">{t.statement.totalPaid}</dt><dd className="tabular font-semibold">{formatINR(totalPayment)}</dd></div>
        </dl>

        <div className="mt-4 flex flex-wrap gap-2 print:hidden">
          <Button onClick={() => setEntryType("payment")} disabled={readOnly}><Wallet className="h-4 w-4" /> {t.statement.takePayment}</Button>
          <Button variant="outline" onClick={() => setEntryType("credit")} disabled={readOnly}><HandCoins className="h-4 w-4" /> {t.statement.giveCredit}</Button>
          {farmer.outstandingBalance > 0 && (
            <Button variant="outline" className="text-whatsapp" onClick={() => openWhatsApp(farmer.phone, reminderMessage(farmer.name, farmer.outstandingBalance, shopName))}>
              <MessageCircle className="h-4 w-4" /> {t.statement.remind}
            </Button>
          )}
          <Button variant="ghost" onClick={() => window.print()}><Printer className="h-4 w-4" /> {t.statement.print}</Button>
          <Button variant="ghost" onClick={() => setEditOpen(true)} disabled={readOnly}><Pencil className="h-4 w-4" /> {t.statement.editInfo}</Button>
          {isOwner && (
            <Button variant="ghost" className="text-destructive" onClick={() => setDeleteOpen(true)} disabled={readOnly}>
              <Trash2 className="h-4 w-4" /> {t.statement.deleteFarmer}
            </Button>
          )}
        </div>
        <FarmerFormDialog open={editOpen} farmer={farmer} onOpenChange={setEditOpen} onSaved={reload} />
        <DeleteConfirm
          open={deleteOpen}
          onOpenChange={setDeleteOpen}
          onConfirm={async () => {
            try {
              await api.farmers.delete(farmer.id);
              toast.success(t.farmers.deleted);
              router.replace("/dashboard/farmers");
            } catch (e) {
              toast.error(errorMessage(e, t.farmers.deleteFailed));
            }
            setDeleteOpen(false);
          }}
          title={t.farmers.deleteTitle(farmer.name)}
          description={t.farmers.deleteDescShort}
        />
      </section>

      <section className="overflow-x-auto rounded-xl border bg-card shadow-sm" aria-label={t.statement.entriesLabel}>
        {entries.length === 0 ? (
          <EmptyState icon={BookOpen} title={t.statement.empty} hint={t.statement.emptyHint} />
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted hover:bg-muted">
                <TableHead className="hidden sm:table-cell">{t.statement.colDate}</TableHead>
                <TableHead>{t.statement.colDetail}</TableHead>
                <TableHead className="text-right sm:hidden">{t.statement.colAmount}</TableHead>
                <TableHead className="hidden text-right sm:table-cell">{t.statement.colCredit}</TableHead>
                <TableHead className="hidden text-right sm:table-cell">{t.statement.colPaid}</TableHead>
                <TableHead className="text-right">{t.statement.colBalance}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {newestFirst.map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground sm:table-cell">{formatDate(e.date)}</TableCell>
                  <TableCell className="max-w-[10rem] whitespace-normal text-sm sm:max-w-none">
                    {e.billNo ? <span className="font-medium">{t.statement.bill(e.billNo)}</span> : e.type === "credit" ? t.statement.credit : t.statement.payment}
                    {e.note && !e.billNo && <span className="text-muted-foreground"> · {e.note}</span>}
                    <span className="block text-xs text-muted-foreground sm:hidden">{formatDate(e.date)}</span>
                  </TableCell>
                  <TableCell className={`tabular text-right text-sm sm:hidden ${e.type === "credit" ? "text-destructive" : "text-success"}`}>
                    {e.type === "credit" ? "+" : "−"}{formatINR(e.amount)}
                  </TableCell>
                  <TableCell className="tabular hidden text-right text-sm text-destructive sm:table-cell">{e.type === "credit" ? formatINR(e.amount) : ""}</TableCell>
                  <TableCell className="tabular hidden text-right text-sm text-success sm:table-cell">{e.type === "payment" ? formatINR(e.amount) : ""}</TableCell>
                  <TableCell className="tabular text-right text-sm font-semibold">{formatINR(e.balanceAfter)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <LedgerEntryDialog
        open={entryType !== null}
        type={entryType ?? "payment"}
        farmer={farmer}
        onOpenChange={(o) => !o && setEntryType(null)}
        onSaved={reload}
      />
      <p className="hidden text-xs print:block">{t.statement.madeWith}</p>
    </div>
  );
}

export default function FarmerStatementPage() {
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full" />}>
      <Statement />
    </Suspense>
  );
}
