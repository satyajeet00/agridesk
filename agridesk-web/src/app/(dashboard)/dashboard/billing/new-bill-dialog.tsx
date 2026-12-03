"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api, type Bill, type Farmer, type Product, type StockBatch } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { msgs, useT } from "@/i18n";
import { formatINR, formatQty, roundPaise } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Line = { key: number; productId: string; batchId: string; quantity: string; unitPrice: string };
type Method = "cash" | "upi" | "credit";

const METHODS: Method[] = ["cash", "upi", "credit"];

let keySeq = 1;
const emptyLine = (): Line => ({ key: keySeq++, productId: "", batchId: "", quantity: "", unitPrice: "" });

/** Batches that can be sold today: in stock, not expired, earliest expiry first (same order as the server's FIFO). */
function sellable(p: Product | undefined) {
  if (!p) return [];
  const now = Date.now();
  return p.stockBatches
    .filter((b) => b.quantity > 0 && (!b.expiryDate || new Date(b.expiryDate).getTime() > now))
    .sort((a, b) => {
      if (!a.expiryDate) return 1;
      if (!b.expiryDate) return -1;
      return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
    });
}

export function NewBillDialog({
  open, onOpenChange, farmers, products, onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  farmers: Farmer[];
  products: Product[];
  onCreated: (bill: Bill) => Promise<void> | void;
}) {
  const t = useT();
  const [farmerId, setFarmerId] = useState("");
  const [lines, setLines] = useState<Line[]>([emptyLine()]);
  const [method, setMethod] = useState<Method>("cash");
  const [paid, setPaid] = useState("");
  const [loading, setLoading] = useState(false);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  // Per line: available stock and money, rounded like the server (taxable and GST each to paise).
  const computed = lines.map((l) => {
    const p = byId.get(l.productId);
    const batches = sellable(p);
    const available = l.batchId
      ? batches.find((b) => b.id === l.batchId)?.quantity ?? 0
      : batches.reduce((s, b) => s + b.quantity, 0);
    const qty = Number(l.quantity) || 0;
    const taxable = roundPaise(qty * (Number(l.unitPrice) || 0));
    const gst = roundPaise((taxable * (p?.gstRate ?? 0)) / 100);
    return { p, batches, available, qty, taxable, gst, over: qty > available };
  });
  const subtotal = roundPaise(computed.reduce((s, c) => s + c.taxable, 0));
  const gstTotal = roundPaise(computed.reduce((s, c) => s + c.gst, 0));
  const total = roundPaise(subtotal + gstTotal);
  const paidNum = paid === "" ? (method === "credit" ? 0 : total) : Math.min(Number(paid) || 0, total);
  const credit = roundPaise(total - paidNum);
  const farmer = farmers.find((f) => f.id === farmerId);

  function reset() {
    setFarmerId(""); setLines([emptyLine()]); setMethod("cash"); setPaid("");
  }

  function update(idx: number, patch: Partial<Line>) {
    setLines((prev) => {
      const next = [...prev];
      next[idx] = { ...next[idx], ...patch };
      if (patch.productId !== undefined) {
        const first = sellable(byId.get(patch.productId))[0];
        next[idx].batchId = "";
        next[idx].unitPrice = first ? String(first.sellingPrice) : "";
      }
      if (patch.batchId) {
        const b = sellable(byId.get(next[idx].productId)).find((x) => x.id === patch.batchId);
        if (b) next[idx].unitPrice = String(b.sellingPrice);
      }
      return next;
    });
  }

  async function submit() {
    if (!farmerId) { toast.error(t.newBill.pickFarmer); return; }
    const valid = lines
      .map((l, i) => ({ l, c: computed[i] }))
      .filter(({ l, c }) => l.productId && c.qty > 0 && Number(l.unitPrice) > 0);
    if (valid.length === 0) { toast.error(t.newBill.addItem); return; }
    const short = valid.find(({ c }) => c.over);
    if (short) {
      toast.error(t.newBill.onlyInStock(short.c.p?.name ?? "", formatQty(short.c.available), short.c.p?.unit ?? ""));
      return;
    }
    setLoading(true);
    try {
      const bill = await api.bills.create({
        farmerId,
        items: valid.map(({ l }) => ({
          productId: l.productId,
          batchId: l.batchId || undefined,
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice),
        })),
        method,
        paidAmount: paid === "" ? undefined : Number(paid),
      });
      toast.success(t.newBill.created, { description: `${bill.billNo} · ${formatINR(bill.totalAmount)}` });
      reset();
      onOpenChange(false);
      await onCreated(bill);
    } catch (e) {
      toast.error(errorMessage(e, t.newBill.failed));
    } finally {
      setLoading(false);
    }
  }

  const productLabels = Object.fromEntries(products.map((p) => [p.id, p.name]));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-xl overflow-y-auto">
        <DialogHeader><DialogTitle>{t.newBill.title}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>{t.newBill.farmer}</Label>
            <Select value={farmerId} onValueChange={(v) => setFarmerId(v ?? "")}
              items={Object.fromEntries(farmers.map((f) => [f.id, `${f.name} (${f.phone})`]))}>
              <SelectTrigger className="w-full"><SelectValue placeholder={t.newBill.pickFarmer} /></SelectTrigger>
              <SelectContent>
                {farmers.map((f) => <SelectItem key={f.id} value={f.id}>{f.name} ({f.phone})</SelectItem>)}
              </SelectContent>
            </Select>
            {farmer && farmer.outstandingBalance > 0 && (
              <p className="text-xs text-destructive">{t.newBill.alreadyDue(formatINR(farmer.outstandingBalance))}</p>
            )}
            {farmers.length === 0 && <p className="text-xs text-muted-foreground">{t.newBill.addFarmerFirst}</p>}
          </div>

          <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">{t.newBill.items}</legend>
            {lines.map((line, idx) => {
              const c = computed[idx];
              return (
                <div key={line.key} className="space-y-2 rounded-lg border bg-muted/60 p-3">
                  <div className="flex items-end gap-2">
                    <div className="min-w-0 flex-1">
                      <Select value={line.productId} onValueChange={(v) => update(idx, { productId: v ?? "" })}
                        items={productLabels}>
                        <SelectTrigger className="w-full" aria-label={t.newBill.itemProduct(idx + 1)}><SelectValue placeholder={t.newBill.product} /></SelectTrigger>
                        <SelectContent>
                          {products.map((p) => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                    <Input className="w-20" placeholder="Qty" aria-label={t.newBill.qty} type="number" inputMode="decimal" min="0" step="any"
                      value={line.quantity} onChange={(e) => update(idx, { quantity: e.target.value })} aria-invalid={c.over} />
                    <Input className="w-24" placeholder="₹ Price" aria-label={t.newBill.price} type="number" inputMode="decimal" min="0" step="0.01"
                      value={line.unitPrice} onChange={(e) => update(idx, { unitPrice: e.target.value })} />
                    {lines.length > 1 && (
                      <button type="button" aria-label={t.newBill.removeItem} className="rounded-md p-2.5 text-muted-foreground hover:text-destructive"
                        onClick={() => setLines((p) => p.filter((_, i) => i !== idx))}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {c.p && (
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className={cn(c.over ? "font-medium text-destructive" : "text-muted-foreground")}>
                        {c.available > 0 ? t.newBill.stock(formatQty(c.available), c.p.unit) : t.newBill.outOfStock}
                        {c.over && t.newBill.notEnough}
                        {c.p.gstRate > 0 && ` · GST ${c.p.gstRate}%`}
                      </span>
                      {c.taxable > 0 && <span className="tabular text-muted-foreground">{formatINR(c.taxable + c.gst)}</span>}
                    </div>
                  )}
                  {c.batches.length > 1 && (
                    <Select value={line.batchId || "auto"} onValueChange={(v) => update(idx, { batchId: v === "auto" ? "" : v ?? "" })}
                      items={{ auto: t.newBill.autoBatch, ...Object.fromEntries(c.batches.map((b) => [b.id, batchLabel(b)])) }}>
                      <SelectTrigger className="h-9 w-full text-xs" aria-label={t.newBill.batch}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="auto">{t.newBill.autoBatch}</SelectItem>
                        {c.batches.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {batchLabel(b)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              );
            })}
            <Button type="button" variant="outline" size="sm" onClick={() => setLines((p) => [...p, emptyLine()])}>
              <Plus className="h-3.5 w-3.5" /> {t.newBill.moreItems}
            </Button>
          </fieldset>

          <div className="space-y-1 rounded-lg border bg-muted/60 p-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t.newBill.subtotal}</span>
              <span className="tabular">{formatINR(subtotal)}</span>
            </div>
            {gstTotal > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">GST (CGST + SGST)</span>
                <span className="tabular">{formatINR(gstTotal)}</span>
              </div>
            )}
            <div className="flex justify-between border-t pt-1 text-sm font-bold">
              <span>{t.newBill.total}</span>
              <span className="tabular text-lg">{formatINR(total)}</span>
            </div>
          </div>

          <div className="space-y-2">
            <Label>{t.newBill.method}</Label>
            <div role="radiogroup" aria-label={t.newBill.methodLabel} className="grid grid-cols-3 gap-2">
              {METHODS.map((val) => ({ val, label: val === "upi" ? "UPI" : t.newBill[val] })).map((m) => (
                <button
                  key={m.val}
                  type="button"
                  role="radio"
                  aria-checked={method === m.val}
                  onClick={() => { setMethod(m.val); setPaid(""); }}
                  className={cn(
                    "h-10 rounded-lg border text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    method === m.val ? "border-primary bg-accent text-accent-foreground ring-1 ring-primary" : "bg-card text-muted-foreground hover:bg-muted"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="paid">{t.newBill.paidNow}</Label>
            <Input id="paid" type="number" inputMode="decimal" min="0" step="0.01" value={paid}
              onChange={(e) => setPaid(e.target.value)}
              placeholder={method === "credit" ? "0" : String(total)} />
            <p className="text-xs text-muted-foreground">
              {method === "credit" ? t.newBill.blankCredit : t.newBill.blankPaid}
            </p>
          </div>

          {total > 0 && credit > 0 && (
            <p className="rounded-lg bg-destructive-soft px-3 py-2 text-sm text-destructive-soft-foreground">
              {t.newBill.willAdd(formatINR(credit))}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
            <Button onClick={submit} disabled={loading} aria-busy={loading}>
              {loading ? t.newBill.creating : t.newBill.create}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function batchLabel(b: StockBatch): string {
  const t = msgs().newBill;
  return t.batchLine(b.batchNo || t.noBatchNo, formatQty(b.quantity), formatINR(b.sellingPrice));
}
