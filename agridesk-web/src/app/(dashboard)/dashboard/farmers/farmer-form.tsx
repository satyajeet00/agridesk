"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api, type Farmer } from "@/lib/api";
import { errorCode, errorMessage, fieldErrors } from "@/lib/errors";
import { useT } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError } from "@/components/field-error";

export function FarmerFormDialog({
  open, farmer, onOpenChange, onSaved,
}: { open: boolean; farmer: Farmer | null; onOpenChange: (o: boolean) => void; onSaved: () => Promise<void> | void }) {
  const t = useT();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body = {
      name: String(fd.get("name") ?? "").trim(),
      phone: String(fd.get("phone") ?? "").trim(),
      village: String(fd.get("village") ?? "").trim() || undefined,
      crops: String(fd.get("crops") ?? "").trim() || undefined,
    };
    const local: Record<string, string> = {};
    if (!body.name) local.name = t.farmerForm.nameRequired;
    if (body.phone.replace(/\D/g, "").length < 10) local.phone = t.errors.invalid_phone;
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      if (farmer) {
        await api.farmers.update(farmer.id, body);
        toast.success(t.farmerForm.updated);
      } else {
        await api.farmers.create(body);
        toast.success(t.farmerForm.added);
      }
      onOpenChange(false);
      await onSaved();
    } catch (err) {
      if (errorCode(err) === "invalid_phone") setErrors({ phone: errorMessage(err) });
      else if (Object.keys(fieldErrors(err)).length) setErrors(fieldErrors(err));
      else toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setErrors({}); onOpenChange(o); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{farmer ? t.farmerForm.editTitle : t.farmerForm.newTitle}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="f-name">{t.farmerForm.name}</Label>
              <Input id="f-name" name="name" defaultValue={farmer?.name} placeholder={t.farmerForm.namePlaceholder} maxLength={120}
                aria-invalid={!!errors.name} aria-describedby="f-name-err" autoFocus />
              <FieldError id="f-name-err" message={errors.name} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="f-phone">{t.farmerForm.phone}</Label>
              <Input id="f-phone" name="phone" type="tel" inputMode="numeric" defaultValue={farmer?.phone} placeholder="98765 43210"
                aria-invalid={!!errors.phone} aria-describedby="f-phone-err" />
              <FieldError id="f-phone-err" message={errors.phone} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="f-village">{t.farmerForm.village}</Label>
              <Input id="f-village" name="village" defaultValue={farmer?.village || ""} placeholder={t.farmerForm.villagePlaceholder} maxLength={120} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="f-crops">{t.farmerForm.crops}</Label>
              <Input id="f-crops" name="crops" defaultValue={farmer?.crops || ""} placeholder={t.farmerForm.cropsPlaceholder} maxLength={255} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
            <Button type="submit" disabled={loading} aria-busy={loading}>
              {loading ? t.common.saving : farmer ? t.farmerForm.update : t.farmerForm.add}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
