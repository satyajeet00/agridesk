"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api, type Product, type ProductInput } from "@/lib/api";
import { errorMessage, fieldErrors } from "@/lib/errors";
import { CATEGORIES, CATEGORY_LABELS, UNITS } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FieldError } from "@/components/field-error";

export function ProductFormDialog({
  open, product, onOpenChange, onSaved,
}: { open: boolean; product: Product | null; onOpenChange: (o: boolean) => void; onSaved: () => Promise<void> | void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{product ? "प्रोडक्ट अपडेट करें" : "नया प्रोडक्ट जोड़ें"}</DialogTitle>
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
    if (!body.name) local.name = "प्रोडक्ट का नाम ज़रूरी है";
    if (!body.category) local.category = "कैटेगरी चुनें";
    if (body.hsnCode && !/^(\d{4}|\d{6}|\d{8})$/.test(body.hsnCode)) local.hsnCode = "HSN 4, 6 या 8 अंकों का होता है";
    if (!(body.gstRate! >= 0 && body.gstRate! <= 28)) local.gstRate = "GST 0 से 28% के बीच होना चाहिए";
    if (body.lowStockThreshold != null && !(body.lowStockThreshold >= 0)) local.lowStockThreshold = "सही मात्रा डालें";
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      if (product) {
        await api.products.update(product.id, body);
        toast.success("प्रोडक्ट अपडेट हो गया");
      } else {
        await api.products.create(body);
        toast.success("प्रोडक्ट जोड़ दिया गया");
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
        <Label htmlFor="p-name">प्रोडक्ट का नाम *</Label>
        <Input id="p-name" name="name" defaultValue={product?.name} placeholder="जैसे: DAP 50kg" maxLength={120}
          aria-invalid={!!errors.name} aria-describedby="p-name-err" autoFocus />
        <FieldError id="p-name-err" message={errors.name} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label id="p-cat-label">कैटेगरी *</Label>
          <Select value={category} onValueChange={(v) => setCategory(v ?? "")} items={CATEGORY_LABELS}>
            <SelectTrigger className="w-full" aria-labelledby="p-cat-label" aria-invalid={!!errors.category}>
              <SelectValue placeholder="चुनें" />
            </SelectTrigger>
            <SelectContent>
              {CATEGORIES.map((c) => <SelectItem key={c.value} value={c.value}>{c.hi} / {c.en}</SelectItem>)}
            </SelectContent>
          </Select>
          <FieldError message={errors.category} />
        </div>
        <div className="space-y-2">
          <Label id="p-unit-label">यूनिट / Unit</Label>
          <Select value={unit} onValueChange={(v) => setUnit(v ?? "kg")} items={UNITS}>
            <SelectTrigger className="w-full" aria-labelledby="p-unit-label"><SelectValue /></SelectTrigger>
            <SelectContent>
              {Object.entries(UNITS).map(([v, label]) => <SelectItem key={v} value={v}>{label}</SelectItem>)}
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
          <Label htmlFor="p-low">कम स्टॉक अलर्ट</Label>
          <Input id="p-low" name="lowStockThreshold" type="number" min={0} step="any" defaultValue={product?.lowStockThreshold ?? ""}
            placeholder="जैसे: 20" aria-invalid={!!errors.lowStockThreshold} aria-describedby="p-low-hint p-low-err" />
          <p id="p-low-hint" className="text-xs text-muted-foreground">इससे कम होने पर अलर्ट</p>
          <FieldError id="p-low-err" message={errors.lowStockThreshold} />
        </div>
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>रद्द करें</Button>
        <Button type="submit" disabled={loading} aria-busy={loading}>
          {loading ? "सेव हो रहा है..." : product ? "अपडेट करें" : "जोड़ें"}
        </Button>
      </div>
    </form>
  );
}
