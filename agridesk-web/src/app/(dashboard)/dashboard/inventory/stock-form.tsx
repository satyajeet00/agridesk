"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api, type Product } from "@/lib/api";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError } from "@/components/field-error";

function todayIST(): string {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

export function StockFormDialog({
  product, onOpenChange, onSaved,
}: { product: Product | null; onOpenChange: (o: boolean) => void; onSaved: () => Promise<void> | void }) {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const unit = product?.unit ?? "";

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!product) return;
    const fd = new FormData(e.currentTarget);
    const num = (k: string) => {
      const v = String(fd.get(k) ?? "").trim();
      return v === "" ? NaN : Number(v);
    };
    const expiryDay = String(fd.get("expiryDate") ?? "");
    const body = {
      productId: product.id,
      batchNo: String(fd.get("batchNo") ?? "").trim() || undefined,
      quantity: num("quantity"),
      costPrice: num("costPrice"),
      sellingPrice: num("sellingPrice"),
      // Sellable through the whole expiry day, shop time (IST).
      expiryDate: expiryDay ? new Date(`${expiryDay}T23:59:59+05:30`).toISOString() : undefined,
      supplierName: String(fd.get("supplierName") ?? "").trim() || undefined,
    };

    const local: Record<string, string> = {};
    if (!(body.quantity > 0)) local.quantity = "मात्रा 0 से ज़्यादा होनी चाहिए";
    if (!(body.costPrice >= 0)) local.costPrice = "खरीद मूल्य डालें";
    if (!(body.sellingPrice > 0)) local.sellingPrice = "बिक्री मूल्य डालें";
    if (expiryDay && expiryDay < todayIST()) local.expiryDate = "एक्सपायर हो चुका स्टॉक नहीं जोड़ सकते";
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      await api.products.addStock(body);
      toast.success("स्टॉक जोड़ दिया गया");
      onOpenChange(false);
      await onSaved();
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const margin = (cost: number, sell: number) => (cost > 0 && sell > 0 ? Math.round(((sell - cost) / cost) * 100) : null);
  const [prices, setPrices] = useState({ cost: 0, sell: 0 });
  const m = margin(prices.cost, prices.sell);

  return (
    <Dialog open={!!product} onOpenChange={(o) => { if (!o) { setErrors({}); setPrices({ cost: 0, sell: 0 }); } onOpenChange(o); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>स्टॉक जोड़ें</DialogTitle>
          {product && <DialogDescription className="truncate">{product.name}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate
          onChange={(e) => {
            const f = e.currentTarget;
            setPrices({
              cost: Number((f.elements.namedItem("costPrice") as HTMLInputElement)?.value || 0),
              sell: Number((f.elements.namedItem("sellingPrice") as HTMLInputElement)?.value || 0),
            });
          }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="s-batch">बैच नंबर</Label>
              <Input id="s-batch" name="batchNo" placeholder="Optional" maxLength={50} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-qty">मात्रा / Quantity ({unit}) *</Label>
              <Input id="s-qty" name="quantity" type="number" min={0} step="any" inputMode="decimal"
                aria-invalid={!!errors.quantity} aria-describedby="s-qty-err" />
              <FieldError id="s-qty-err" message={errors.quantity} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="s-cost">खरीद मूल्य / Cost (₹/{unit}) *</Label>
              <Input id="s-cost" name="costPrice" type="number" min={0} step="0.01" inputMode="decimal"
                aria-invalid={!!errors.costPrice} aria-describedby="s-cost-err" />
              <FieldError id="s-cost-err" message={errors.costPrice} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-sell">बिक्री मूल्य / Sell (₹/{unit}) *</Label>
              <Input id="s-sell" name="sellingPrice" type="number" min={0} step="0.01" inputMode="decimal"
                aria-invalid={!!errors.sellingPrice} aria-describedby="s-sell-err s-margin" />
              <FieldError id="s-sell-err" message={errors.sellingPrice} />
              {m !== null && (
                <p id="s-margin" className={m < 0 ? "text-xs text-destructive" : "text-xs text-muted-foreground"}>
                  {m < 0 ? `घाटा: ${m}%` : `मार्जिन: ${m}%`}
                </p>
              )}
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="s-exp">एक्सपायरी / Expiry</Label>
              <Input id="s-exp" name="expiryDate" type="date" min={todayIST()}
                aria-invalid={!!errors.expiryDate} aria-describedby="s-exp-err" />
              <FieldError id="s-exp-err" message={errors.expiryDate} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="s-sup">सप्लायर / Supplier</Label>
              <Input id="s-sup" name="supplierName" placeholder="Optional" maxLength={120} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>रद्द करें</Button>
            <Button type="submit" disabled={loading} aria-busy={loading}>
              {loading ? "जोड़ रहे हैं..." : "स्टॉक जोड़ें"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
