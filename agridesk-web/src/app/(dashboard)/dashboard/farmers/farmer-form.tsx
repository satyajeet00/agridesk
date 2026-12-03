"use client";

import { useState } from "react";
import { toast } from "sonner";
import { api, type Farmer } from "@/lib/api";
import { errorCode, errorMessage, fieldErrors } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError } from "@/components/field-error";

export function FarmerFormDialog({
  open, farmer, onOpenChange, onSaved,
}: { open: boolean; farmer: Farmer | null; onOpenChange: (o: boolean) => void; onSaved: () => Promise<void> | void }) {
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
    if (!body.name) local.name = "नाम ज़रूरी है";
    if (body.phone.replace(/\D/g, "").length < 10) local.phone = "सही 10 अंकों का मोबाइल नंबर डालें";
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      if (farmer) {
        await api.farmers.update(farmer.id, body);
        toast.success("किसान अपडेट हो गया");
      } else {
        await api.farmers.create(body);
        toast.success("किसान जोड़ दिया गया");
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
          <DialogTitle>{farmer ? "किसान अपडेट करें" : "नया किसान जोड़ें"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="f-name">नाम / Name *</Label>
              <Input id="f-name" name="name" defaultValue={farmer?.name} placeholder="किसान का नाम" maxLength={120}
                aria-invalid={!!errors.name} aria-describedby="f-name-err" autoFocus />
              <FieldError id="f-name-err" message={errors.name} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="f-phone">फ़ोन / Phone *</Label>
              <Input id="f-phone" name="phone" type="tel" inputMode="numeric" defaultValue={farmer?.phone} placeholder="98765 43210"
                aria-invalid={!!errors.phone} aria-describedby="f-phone-err" />
              <FieldError id="f-phone-err" message={errors.phone} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="f-village">गाँव / Village</Label>
              <Input id="f-village" name="village" defaultValue={farmer?.village || ""} placeholder="गाँव का नाम" maxLength={120} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="f-crops">फसल / Crops</Label>
              <Input id="f-crops" name="crops" defaultValue={farmer?.crops || ""} placeholder="गेहूं, धान, सोयाबीन" maxLength={255} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>रद्द करें</Button>
            <Button type="submit" disabled={loading} aria-busy={loading}>
              {loading ? "सेव हो रहा है..." : farmer ? "अपडेट करें" : "जोड़ें"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
