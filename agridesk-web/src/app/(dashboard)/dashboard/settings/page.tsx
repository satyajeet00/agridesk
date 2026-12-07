"use client";

import { useState } from "react";
import Link from "next/link";
import { Crown, KeyRound, Lock, Plus, Shield, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { api, type Dealer, type Staff } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { useDealer } from "@/lib/dealer-context";
import { errorCode, errorMessage, fieldErrors } from "@/lib/errors";
import { isLang, LANGS, msgs, setLang, useT } from "@/i18n";
import { formatDate, initials } from "@/lib/format";
import { getSession, saveSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DeleteConfirm } from "@/components/delete-confirm";
import { FieldError } from "@/components/field-error";
import { PageHeader } from "@/components/page-header";
import { ErrorState } from "@/components/states";
import { Badge } from "@/components/status-badge";
import SettingsLoading from "./loading";

const GSTIN_RE = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export default function SettingsPage() {
  const t = useT();
  const { dealer, isOwner, refreshDealer } = useDealer();

  if (!dealer) return <SettingsLoading />;

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title={t.settings.title} subtitle={t.settings.subtitle} />
      <ShopCard dealer={dealer} isOwner={isOwner} onSaved={refreshDealer} />
      <SubscriptionCard dealer={dealer} isOwner={isOwner} />
      <PasswordCard />
      {isOwner && <StaffCard />}
    </div>
  );
}

function ShopCard({ dealer, isOwner, onSaved }: { dealer: Dealer; isOwner: boolean; onSaved: () => Promise<void> }) {
  const t = useT();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body = {
      shopName: String(fd.get("shopName") ?? "").trim(),
      phone: String(fd.get("phone") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim(),
      address: String(fd.get("address") ?? "").trim(),
      gstin: String(fd.get("gstin") ?? "").trim().toUpperCase(),
      language: String(fd.get("language") ?? dealer.language),
    };
    const local: Record<string, string> = {};
    if (!body.shopName) local.shopName = t.settings.shopRequired;
    if (body.gstin && !GSTIN_RE.test(body.gstin)) local.gstin = t.settings.gstinInvalid;
    if (body.email && !/^\S+@\S+\.\S+$/.test(body.email)) local.email = t.settings.emailInvalid;
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      const updated = await api.settings.updateDealer(body);
      const s = getSession();
      if (s) saveSession({ ...s, shopName: updated.shopName, language: updated.language });
      if (isLang(updated.language)) setLang(updated.language); // the owner chose it: apply on this phone too
      toast.success(msgs().settings.updated); // in the language just saved
      await onSaved();
    } catch (err) {
      const fe = fieldErrors(err);
      if (errorCode(err) === "invalid_phone") setErrors({ phone: errorMessage(err) });
      else if (Object.keys(fe).length) setErrors(fe);
      else toast.error(errorMessage(err, t.settings.updateFailed));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t.settings.shopDetails}</CardTitle>
      </CardHeader>
      <CardContent>
        {!isOwner && (
          <p className="mb-4 flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
            <Lock className="h-4 w-4" aria-hidden /> {t.settings.ownerOnly}
          </p>
        )}
        <form onSubmit={handleSubmit} noValidate>
          <fieldset disabled={!isOwner} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="d-shop">{t.settings.shopName}</Label>
              <Input id="d-shop" name="shopName" defaultValue={dealer.shopName} maxLength={120}
                aria-invalid={!!errors.shopName} aria-describedby="d-shop-err" />
              <FieldError id="d-shop-err" message={errors.shopName} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="d-phone">{t.settings.phone}</Label>
                <Input id="d-phone" name="phone" type="tel" inputMode="numeric" defaultValue={dealer.phone}
                  aria-invalid={!!errors.phone} aria-describedby="d-phone-err" />
                <FieldError id="d-phone-err" message={errors.phone} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="d-email">{t.settings.email}</Label>
                <Input id="d-email" name="email" type="email" defaultValue={dealer.email ?? ""}
                  aria-invalid={!!errors.email} aria-describedby="d-email-err" />
                <FieldError id="d-email-err" message={errors.email} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="d-addr">{t.settings.address}</Label>
              <Input id="d-addr" name="address" defaultValue={dealer.address ?? ""} maxLength={500} placeholder={t.settings.addressPlaceholder} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="d-gstin">GSTIN</Label>
                <Input id="d-gstin" name="gstin" defaultValue={dealer.gstin ?? ""} placeholder="22AAAAA0000A1Z5" maxLength={15}
                  className="uppercase" aria-invalid={!!errors.gstin} aria-describedby="d-gstin-hint d-gstin-err" />
                <p id="d-gstin-hint" className="text-xs text-muted-foreground">{t.settings.gstinHint}</p>
                <FieldError id="d-gstin-err" message={errors.gstin} />
              </div>
              <fieldset className="space-y-2">
                <legend className="mb-2 text-sm font-medium">{t.settings.language}</legend>
                <div className="flex gap-2">
                  {LANGS.map((l) => ({ val: l.value, label: l.label })).map((l) => (
                    <label key={l.val} className="flex-1">
                      <input type="radio" name="language" value={l.val} defaultChecked={dealer.language === l.val} className="peer sr-only" />
                      <span className="flex h-10 cursor-pointer items-center justify-center rounded-lg border border-input bg-card text-sm font-medium text-muted-foreground transition-colors peer-checked:border-primary peer-checked:bg-accent peer-checked:text-accent-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-disabled:cursor-not-allowed">
                        {l.label}
                      </span>
                    </label>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{t.settings.languageHint}</p>
              </fieldset>
            </div>
            {isOwner && (
              <Button type="submit" disabled={loading} aria-busy={loading}>
                {loading ? t.common.saving : t.common.save}
              </Button>
            )}
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

function SubscriptionCard({ dealer, isOwner }: { dealer: Dealer; isOwner: boolean }) {
  const t = useT();
  const status = dealer.subscriptionStatus;
  const tone = status === "active" ? "success" : status === "trial" ? "warning" : "danger";
  const label = status === "active" ? t.settings.activePlan : status === "trial" ? t.settings.trial : t.settings.ended;
  const until = status === "trial" ? dealer.trialEndsAt : dealer.paidUntil;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">{t.settings.subscription}</CardTitle>
          <Badge tone={tone}><Shield className="mr-1 h-3 w-3" aria-hidden />{label}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {status === "expired" ? (
          <p className="text-sm text-foreground">
            {t.settings.endedNote(until ? formatDate(until) : "")}
          </p>
        ) : (
          until && (
            <p className="text-sm text-muted-foreground">
              {status === "trial" ? t.settings.trialEnds : t.settings.nextPayment}:{" "}
              <span className="font-medium text-foreground">{formatDate(until)}</span>
              <span className="tabular">{t.settings.daysLeft(dealer.daysLeft)}</span>
            </p>
          )
        )}
        {isOwner && status !== "active" && (
          <Button render={<Link href="/dashboard/upgrade" />} nativeButton={false}>{t.settings.subscribe}</Button>
        )}
        {isOwner && status === "active" && dealer.daysLeft <= 7 && (
          <Button variant="outline" render={<Link href="/dashboard/upgrade" />} nativeButton={false}>{t.settings.payNext}</Button>
        )}
      </CardContent>
    </Card>
  );
}

function PasswordCard() {
  const t = useT();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const currentPassword = String(fd.get("currentPassword") ?? "");
    const newPassword = String(fd.get("newPassword") ?? "");
    const confirm = String(fd.get("confirmPassword") ?? "");
    const local: Record<string, string> = {};
    if (!currentPassword) local.currentPassword = t.settings.curRequired;
    if (newPassword.length < 8) local.newPassword = t.settings.min8;
    else if (newPassword === currentPassword) local.newPassword = t.settings.differentPw;
    if (confirm !== newPassword) local.confirmPassword = t.settings.mismatch;
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      await api.auth.changePassword({ currentPassword, newPassword });
      toast.success(t.settings.pwChanged);
      form.reset();
    } catch (err) {
      if (errorCode(err) === "wrong_current_password") setErrors({ currentPassword: errorMessage(err) });
      else toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base"><KeyRound className="h-4 w-4" aria-hidden /> {t.settings.changePw}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="pw-cur">{t.settings.currentPw}</Label>
            <Input id="pw-cur" name="currentPassword" type="password" autoComplete="current-password"
              aria-invalid={!!errors.currentPassword} aria-describedby="pw-cur-err" />
            <FieldError id="pw-cur-err" message={errors.currentPassword} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pw-new">{t.settings.newPw}</Label>
              <Input id="pw-new" name="newPassword" type="password" autoComplete="new-password" placeholder={t.settings.min8}
                aria-invalid={!!errors.newPassword} aria-describedby="pw-new-err" />
              <FieldError id="pw-new-err" message={errors.newPassword} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pw-conf">{t.settings.confirmPw}</Label>
              <Input id="pw-conf" name="confirmPassword" type="password" autoComplete="new-password"
                aria-invalid={!!errors.confirmPassword} aria-describedby="pw-conf-err" />
              <FieldError id="pw-conf-err" message={errors.confirmPassword} />
            </div>
          </div>
          <Button type="submit" variant="outline" disabled={loading} aria-busy={loading}>
            {loading ? t.settings.changing : t.settings.changePw}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function StaffCard() {
  const t = useT();
  const { data: staff, error, reload } = useLoad(() => api.settings.listStaff());
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Staff | null>(null);

  async function handleRemove() {
    if (!deleteTarget) return;
    try {
      await api.settings.removeStaff(deleteTarget.id);
      toast.success(t.settings.staffRemoved);
      await reload();
    } catch (e) {
      toast.error(errorMessage(e, t.settings.removeFailed));
    }
    setDeleteTarget(null);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">{t.settings.staff}</CardTitle>
          <Button size="sm" onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" /> {t.settings.addStaff}</Button>
        </div>
        <p className="text-xs text-muted-foreground">{t.settings.staffHint}</p>
      </CardHeader>
      <CardContent>
        {error && !staff ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !staff ? (
          <p className="text-sm text-muted-foreground" role="status">{t.settings.loading}</p>
        ) : (
          <ul className="divide-y">
            {staff.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
                    {initials(s.name)}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{[s.phone, s.email].filter(Boolean).join(" · ")}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Badge tone={s.role === "owner" ? "warning" : "muted"}>
                    {s.role === "owner" ? <Crown className="mr-1 h-3 w-3" aria-hidden /> : <User className="mr-1 h-3 w-3" aria-hidden />}
                    {s.role === "owner" ? t.common.owner : t.common.staff}
                  </Badge>
                  {s.role !== "owner" && (
                    <Tooltip>
                      <TooltipTrigger aria-label={t.common.delete} onClick={() => setDeleteTarget(s)}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-destructive-soft hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </TooltipTrigger>
                      <TooltipContent>{t.common.delete}</TooltipContent>
                    </Tooltip>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <StaffFormDialog open={formOpen} onOpenChange={setFormOpen} onSaved={reload} />
      <DeleteConfirm
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={handleRemove}
        title={t.settings.removeTitle(deleteTarget?.name ?? "")}
        description={t.settings.removeDesc}
      />
    </Card>
  );
}

function StaffFormDialog({
  open, onOpenChange, onSaved,
}: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => Promise<void> | void }) {
  const t = useT();
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body = {
      name: String(fd.get("name") ?? "").trim(),
      phone: String(fd.get("phone") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim() || undefined,
      password: String(fd.get("password") ?? ""),
    };
    const local: Record<string, string> = {};
    if (!body.name) local.name = t.settings.nameRequired;
    if (!/^[6-9]\d{9}$/.test(body.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""))) local.phone = t.errors.invalid_phone;
    if (body.email && !/^\S+@\S+\.\S+$/.test(body.email)) local.email = t.settings.emailInvalid;
    if (body.password.length < 8) local.password = t.settings.min8;
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      await api.settings.addStaff(body);
      toast.success(t.settings.staffAdded);
      onOpenChange(false);
      await onSaved();
    } catch (err) {
      const fe = fieldErrors(err);
      const code = errorCode(err);
      if (code === "phone_already_exists" || code === "invalid_phone") setErrors({ phone: errorMessage(err) });
      else if (code === "email_already_exists") setErrors({ email: errorMessage(err) });
      else if (Object.keys(fe).length) setErrors(fe);
      else toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setErrors({}); onOpenChange(o); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{t.settings.addStaffTitle}</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="st-name">{t.settings.name}</Label>
            <Input id="st-name" name="name" maxLength={120} aria-invalid={!!errors.name} aria-describedby="st-name-err" autoFocus />
            <FieldError id="st-name-err" message={errors.name} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="st-phone">{t.settings.staffPhone}</Label>
            <Input id="st-phone" name="phone" type="tel" inputMode="numeric" autoComplete="off" placeholder="98765 43210"
              aria-invalid={!!errors.phone} aria-describedby="st-phone-err" />
            <FieldError id="st-phone-err" message={errors.phone} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="st-email">{t.settings.emailReq}</Label>
            <Input id="st-email" name="email" type="email" autoComplete="off" aria-invalid={!!errors.email} aria-describedby="st-email-err" />
            <FieldError id="st-email-err" message={errors.email} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="st-pw">{t.settings.password}</Label>
            <Input id="st-pw" name="password" type="password" autoComplete="new-password" placeholder={t.settings.min8}
              aria-invalid={!!errors.password} aria-describedby="st-pw-err" />
            <FieldError id="st-pw-err" message={errors.password} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>{t.common.cancel}</Button>
            <Button type="submit" disabled={loading} aria-busy={loading} className={cn(loading && "opacity-80")}>
              {loading ? t.settings.adding : t.settings.add}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
