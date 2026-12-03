"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api, type Product, type ProductInput } from "@/lib/api";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { useT } from "@/i18n";
import { CATEGORY_VALUES, categoryLabels, unitLabels } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FieldError } from "@/components/field-error";

export function ProductFormDialog({
  open, product, onOpenChange, onSaved,
}: { open: boolean; product: Product | null; onOpenChange: (o: boolean) => void; onSaved: () => Promise<void> | void }) {
  const t = useT();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{product ? t.productForm.editTitle : t.productForm.newTitle}</DialogTitle>
        </DialogHeader>
        {/* Keyed so the form resets each time it opens for a different product. */}
        {open && <ProductForm key={product?.id ?? "new"} product={product} onDone={() => onOpenChange(false)} onSaved={onSaved} />}
      </DialogContent>
    </Dialog>
  );
}

function ProductForm({
  product, onDone, onSaved,
}: { product: Product | null; onDone: () => void; onSaved: () => Promise<void> | void }) {
  const t = useT();
  const categories = categoryLabels();
  const units = unitLabels();
  const [category, setCategory] = useState(product?.category ?? "");
  const [unit, setUnit] = useState(product?.unit ?? "kg");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const threshold = String(fd.get("lowStockThreshold") ?? "").trim();
    const body: ProductInput = {
      name: String(fd.get("name") ?? "").trim(),
      category,
      unit,
      hsnCode: String(fd.get("hsnCode") ?? "").trim(),
      gstRate: Number(fd.get("gstRate") || 0),
      lowStockThreshold: threshold === "" ? null : Number(threshold),
    };

    const local: Record<string, string> = {};
    if (!body.name) local.name = t.productForm.nameRequired;
    if (!body.category) local.category = t.productForm.pickCategory;
    if (body.hsnCode && !/^(\d{4}|\d{6}|\d{8})$/.test(body.hsnCode)) local.hsnCode = t.productForm.hsnInvalid;
    if (!(body.gstRate! >= 0 && body.gstRate! <= 28)) local.gstRate = t.productForm.gstInvalid;
    if (body.lowStockThreshold != null && !(body.lowStockThreshold >= 0)) local.lowStockThreshold = t.productForm.qtyInvalid;
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      if (product) {
        await api.products.update(product.id, body);
        toast.success(t.productForm.updated);
      } else {
        await api.products.create(body);
        toast.success(t.productForm.added);
      }
      onDone();
      await onSaved();
    } catch (err) {
      const fe = fieldErrors(err);
      if (Object.keys(fe).length) setErrors(fe);
      else toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="p-name">{t.productForm.name}</Label>
        <Input id="p-name" name="name" defaultValue={product?.name} placeholder={t.productForm.namePlaceholder} maxLength={120}
          aria-invalid={!!errors.name} aria-describedby="p-name-err" autoFocus />
        <FieldError id="p-name-err" message={errors.name} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label id="p-cat-label">{t.productForm.category}</Label>
          <Select value={category} onValueChange={(v) => setCategory(v ?? "")} items={categories}>
            <SelectTrigger className="w-full" aria-labelledby="p-cat-label" aria-invalid={!!errors.category}>
              <SelectValue placeholder={t.productForm.choose} />
            </SelectTrigger>
            <SelectContent>
              {CATEGORY_VALUES.map((v) => <SelectItem key={v} value={v}>{categories[v]}</SelectItem>)}
            </SelectContent>
          </Select>
          <FieldError message={errors.category} />
        </div>
        <div className="space-y-2">
          <Label id="p-unit-label">{t.productForm.unit}</Label>
          <Select value={unit} onValueChange={(v) => setUnit(v ?? "kg")} items={units}>
            <SelectTrigger className="w-full" aria-labelledby="p-unit-label"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(units).map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="p-hsn">HSN Code</Label>
          <Input id="p-hsn" name="hsnCode" inputMode="numeric" defaultValue={product?.hsnCode ?? ""} placeholder="Optional" maxLength={8}
            aria-invalid={!!errors.hsnCode} aria-describedby="p-hsn-err" />
          <FieldError id="p-hsn-err" message={errors.hsnCode} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-gst">GST Rate (%)</Label>
          <Input id="p-gst" name="gstRate" type="number" min={0} max={28} step="0.01" defaultValue={product?.gstRate ?? 0}
            aria-invalid={!!errors.gstRate} aria-describedby="p-gst-err" />
          <FieldError id="p-gst-err" message={errors.gstRate} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="p-low">{t.productForm.lowAlert}</Label>
          <Input id="p-low" name="lowStockThreshold" type="number" min={0} step="any" defaultValue={product?.lowStockThreshold ?? ""}
            placeholder={t.productForm.lowPlaceholder} aria-invalid={!!errors.lowStockThreshold} aria-describedby="p-low-hint p-low-err" />
          <p id="p-low-hint" className="text-xs text-muted-foreground">{t.productForm.lowHint}</p>
          <FieldError id="p-low-err" message={errors.lowStockThreshold} />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>{t.common.cancel}</Button>
        <Button type="submit" disabled={loading} aria-busy={loading}>
          {loading ? t.common.saving : product ? t.productForm.update : t.productForm.add}
        </Button>
      </div>
    </form>
  );
}
