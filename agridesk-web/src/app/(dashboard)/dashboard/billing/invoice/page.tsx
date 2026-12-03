"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Printer } from "lucide-react";
import { api } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { useDealer } from "@/lib/dealer-context";
import { formatDateTime, formatINR, formatQty, rupeesInWords, stateFromGstin } from "@/lib/format";
import { useT } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/states";

/** Printable invoice. Uses the browser's print-to-PDF so Hindi names and ₹ render correctly. */
function Invoice() {
  const t = useT();
  const id = useSearchParams().get("id") ?? "";
  const { dealer, shopName } = useDealer();
  const { data: bill, error, reload } = useLoad(() => api.bills.get(id), [id]);

  useEffect(() => {
    if (bill) document.title = `${shopName} ${bill.billNo}`;
  }, [bill, shopName]);

  if (error && !bill) return <ErrorState error={error} onRetry={reload} />;
  if (!bill) return <Skeleton className="h-[600px] w-full" />;

  const taxInvoice = !!dealer?.gstin;
  const hasGst = bill.gstAmount > 0;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex justify-end gap-2 print:hidden">
        <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> {t.invoice.print}</Button>
      </div>

      <article className="relative overflow-hidden rounded-xl border bg-card p-6 text-sm shadow-sm sm:p-8 print:rounded-none print:border-0 print:p-0">
        {bill.status === "cancelled" && (
          <p aria-label={t.invoice.cancelled} className="pointer-events-none absolute inset-0 flex items-center justify-center text-7xl font-black tracking-widest text-destructive/15 [transform:rotate(-20deg)]">
            CANCELLED
          </p>
        )}
        <header className="flex flex-col gap-4 border-b pb-4 sm:flex-row sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl font-bold">{shopName}</h1>
            {dealer?.address && <p className="whitespace-pre-line text-muted-foreground">{dealer.address}</p>}
            <p className="text-muted-foreground">{t.invoice.phone}: {dealer?.phone}</p>
            {dealer?.gstin && <p className="font-medium">GSTIN: {dealer.gstin}</p>}
            {stateFromGstin(dealer?.gstin) && <p className="text-muted-foreground">{t.invoice.state}: {stateFromGstin(dealer?.gstin)}</p>}
          </div>
          <div className="sm:text-right">
            <p className="text-base font-bold uppercase tracking-wide">{taxInvoice ? "Tax Invoice" : "Bill / Invoice"}</p>
            <p>{t.invoice.billNo}: <span className="font-mono font-semibold">{bill.billNo}</span></p>
            <p className="text-muted-foreground">{formatDateTime(bill.createdAt)}</p>
            {taxInvoice && stateFromGstin(dealer?.gstin) && <p className="text-xs text-muted-foreground">Place of supply: {stateFromGstin(dealer?.gstin)}</p>}
          </div>
        </header>

        <section className="border-b py-4">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{t.invoice.billTo}</p>
          <p className="font-semibold">{bill.farmerName}</p>
          <p className="text-muted-foreground">{bill.farmerPhone}{bill.farmerVillage ? ` · ${bill.farmerVillage}` : ""}</p>
        </section>

        <div>
          <table className="mt-4 w-full">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-2">#</th>
                <th className="py-2 pr-2">{t.invoice.item}</th>
                {hasGst && <th className="hidden py-2 pr-2 sm:table-cell">HSN</th>}
                <th className="hidden py-2 pr-2 text-right sm:table-cell">{t.invoice.qty}</th>
                <th className="hidden py-2 pr-2 text-right sm:table-cell">{t.invoice.rate}</th>
                <th className={`py-2 pr-2 text-right ${hasGst ? "hidden sm:table-cell" : ""}`}>{hasGst ? "Taxable" : t.invoice.amount}</th>
                {hasGst && <th className="hidden py-2 pr-2 text-right sm:table-cell">GST</th>}
                {hasGst && <th className="py-2 text-right">{t.invoice.total}</th>}
              </tr>
            </thead>
            <tbody>
              {bill.items.map((i, n) => (
                <tr key={i.id} className="border-b align-top">
                  <td className="py-2 pr-2 text-muted-foreground">{n + 1}</td>
                  <td className="py-2 pr-2">
                    {i.productName}
                    {i.batchNo && <span className="block text-xs text-muted-foreground">{t.invoice.batch(i.batchNo)}</span>}
                    <span className="tabular block text-xs text-muted-foreground sm:hidden">
                      {formatQty(i.quantity)} {i.unit} × {formatINR(i.unitPrice)}
                      {hasGst && ` · GST ${i.gstRate}% ${formatINR(i.gstAmount)}`}
                      {hasGst && i.hsnCode && ` · HSN ${i.hsnCode}`}
                    </span>
                  </td>
                  {hasGst && <td className="hidden py-2 pr-2 font-mono text-xs sm:table-cell">{i.hsnCode ?? "—"}</td>}
                  <td className="tabular hidden py-2 pr-2 text-right sm:table-cell">{formatQty(i.quantity)} {i.unit}</td>
                  <td className="tabular hidden py-2 pr-2 text-right sm:table-cell">{formatINR(i.unitPrice)}</td>
                  <td className={`tabular py-2 pr-2 text-right ${hasGst ? "hidden sm:table-cell" : "font-medium"}`}>{formatINR(i.total)}</td>
                  {hasGst && <td className="tabular hidden py-2 pr-2 text-right sm:table-cell">{formatINR(i.gstAmount)}<span className="block text-xs text-muted-foreground">{i.gstRate}%</span></td>}
                  {hasGst && <td className="tabular py-2 text-right font-medium">{formatINR(i.total + i.gstAmount)}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex justify-end">
          <dl className="w-full max-w-xs space-y-1.5">
            <div className="flex justify-between"><dt className="text-muted-foreground">{t.invoice.subtotal}</dt><dd className="tabular">{formatINR(bill.subtotal)}</dd></div>
            {hasGst && <div className="flex justify-between"><dt className="text-muted-foreground">CGST</dt><dd className="tabular">{formatINR(bill.cgstAmount)}</dd></div>}
            {hasGst && <div className="flex justify-between"><dt className="text-muted-foreground">SGST</dt><dd className="tabular">{formatINR(bill.sgstAmount)}</dd></div>}
            <div className="flex justify-between border-t pt-1.5 text-base font-bold"><dt>{t.invoice.grandTotal}</dt><dd className="tabular">{formatINR(bill.totalAmount)}</dd></div>
            <div className="flex justify-between"><dt className="text-muted-foreground">{t.invoice.paid(bill.method === "upi" ? "UPI" : bill.method === "credit" ? t.invoice.methodCredit : t.invoice.methodCash)}</dt><dd className="tabular">{formatINR(bill.paidAmount)}</dd></div>
            {bill.creditAmount > 0 && <div className="flex justify-between font-semibold text-destructive"><dt>{t.invoice.balanceDue}</dt><dd className="tabular">{formatINR(bill.creditAmount)}</dd></div>}
          </dl>
        </div>
        <p className="mt-3 border-t pt-3 text-xs">
          <span className="text-muted-foreground">{t.invoice.inWords} </span>
          <span className="font-medium">{rupeesInWords(bill.totalAmount)}</span>
        </p>

        <footer className="mt-8 flex items-end justify-between border-t pt-4 text-xs text-muted-foreground">
          <p>{t.invoice.thanks}</p>
          <p className="text-right">{t.invoice.signature}<br /><span className="mt-6 inline-block w-40 border-t" /></p>
        </footer>
      </article>
    </div>
  );
}

export default function InvoicePage() {
  return (
    <Suspense fallback={<Skeleton className="h-[600px] w-full" />}>
      <Invoice />
    </Suspense>
  );
}
