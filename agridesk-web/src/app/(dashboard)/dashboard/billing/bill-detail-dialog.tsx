"use client";

import Link from "next/link";
import { MessageCircle, Printer } from "lucide-react";
import type { Bill } from "@/lib/api";
import { formatDateTime, formatINR, formatQty } from "@/lib/format";
import { useT } from "@/i18n";
import { billMessage, openWhatsApp } from "@/lib/whatsapp";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BillStatusBadge, MethodBadge } from "@/components/status-badge";
import { cn } from "@/lib/utils";

export function BillDetailDialog({ bill, shopName, onOpenChange }: { bill: Bill | null; shopName: string; onOpenChange: (o: boolean) => void }) {
  const t = useT();
  return (
    <Dialog open={!!bill} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto">
        <DialogHeader><DialogTitle>{t.billDetail.title(bill?.billNo ?? "")}</DialogTitle></DialogHeader>
        {bill && (
          <div className="space-y-4">
            <div className="flex justify-between gap-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{bill.farmerName}</p>
                <p className="text-muted-foreground">{bill.farmerPhone}</p>
              </div>
              <div className="space-y-1 text-right">
                <p className="text-muted-foreground">{formatDateTime(bill.createdAt)}</p>
                <div className="flex justify-end gap-1"><MethodBadge method={bill.method} /><BillStatusBadge status={bill.status} /></div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted text-muted-foreground">
                    <th className="px-3 py-2 text-left font-medium">{t.billDetail.item}</th>
                    <th className="px-3 py-2 text-right font-medium">{t.billDetail.qty}</th>
                    <th className="px-3 py-2 text-right font-medium">{t.billDetail.price}</th>
                    <th className="px-3 py-2 text-right font-medium">{t.billDetail.total}</th>
                  </tr>
                </thead>
                <tbody>
                  {bill.items.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="px-3 py-2">
                        {item.productName}
                        {item.gstRate > 0 && <span className="block text-xs text-muted-foreground">GST {item.gstRate}%{item.hsnCode ? ` · HSN ${item.hsnCode}` : ""}</span>}
                      </td>
                      <td className="tabular px-3 py-2 text-right text-muted-foreground">{formatQty(item.quantity)} {item.unit}</td>
                      <td className="tabular px-3 py-2 text-right text-muted-foreground">{formatINR(item.unitPrice)}</td>
                      <td className="tabular px-3 py-2 text-right font-medium">{formatINR(item.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <dl className="space-y-2 rounded-lg bg-muted p-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted-foreground">{t.billDetail.subtotal}</dt><dd className="tabular">{formatINR(bill.subtotal)}</dd></div>
              {bill.gstAmount > 0 && (
                <>
                  <div className="flex justify-between"><dt className="text-muted-foreground">CGST</dt><dd className="tabular">{formatINR(bill.cgstAmount)}</dd></div>
                  <div className="flex justify-between"><dt className="text-muted-foreground">SGST</dt><dd className="tabular">{formatINR(bill.sgstAmount)}</dd></div>
                </>
              )}
              <div className="flex justify-between border-t pt-2 text-base font-bold"><dt>{t.billDetail.grandTotal}</dt><dd className="tabular">{formatINR(bill.totalAmount)}</dd></div>
              <div className="flex justify-between text-success"><dt>{t.billDetail.paid}</dt><dd className="tabular">{formatINR(bill.paidAmount)}</dd></div>
              {bill.creditAmount > 0 && (
                <div className="flex justify-between font-medium text-destructive"><dt>{t.billDetail.credit}</dt><dd className="tabular">{formatINR(bill.creditAmount)}</dd></div>
              )}
            </dl>

            {bill.status === "cancelled" && (
              <p className="rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
                {t.billDetail.cancelledNote(formatDateTime(bill.cancelledAt))}
              </p>
            )}

            <div className="flex gap-2">
              <Link href={`/dashboard/billing/invoice?id=${bill.id}`} target="_blank" className={cn(buttonVariants(), "flex-1")}>
                <Printer className="h-4 w-4" /> {t.billDetail.print}
              </Link>
              {bill.status !== "cancelled" && (
                <Button className="flex-1 bg-whatsapp hover:bg-whatsapp/90" onClick={() => openWhatsApp(bill.farmerPhone, billMessage(bill, shopName))}>
                  <MessageCircle className="h-4 w-4" /> WhatsApp
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
