"use client";

import { useState } from "react";
import Link from "next/link";
import { Crown, KeyRound, Lock, Plus, Shield, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { api, type Dealer, type Staff } from "@/lib/api";
import { useLoad } from "@/lib/use-load";
import { useDealer } from "@/lib/dealer-context";
import { errorCode, errorMessage, fieldErrors } from "@/lib/errors";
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
  const { dealer, isOwner, refreshDealer } = useDealer();

  if (!dealer) return <SettingsLoading />;

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader title="सेटिंग्स / Settings" subtitle="दुकान की जानकारी, सब्सक्रिप्शन, पासवर्ड और स्टाफ" />
      <ShopCard dealer={dealer} isOwner={isOwner} onSaved={refreshDealer} />
      <SubscriptionCard dealer={dealer} isOwner={isOwner} />
      <PasswordCard />
      {isOwner && <StaffCard />}
    </div>
  );
}

function ShopCard({ dealer, isOwner, onSaved }: { dealer: Dealer; isOwner: boolean; onSaved: () => Promise<void> }) {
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
    if (!body.shopName) local.shopName = "दुकान का नाम ज़रूरी है";
    if (body.gstin && !GSTIN_RE.test(body.gstin)) local.gstin = "GSTIN 15 अक्षरों का होता है, जैसे 22AAAAA0000A1Z5";
    if (body.email && !/^\S+@\S+\.\S+$/.test(body.email)) local.email = "सही ईमेल डालें";
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      const updated = await api.settings.updateDealer(body);
      const s = getSession();
      if (s) saveSession({ ...s, shopName: updated.shopName, language: updated.language });
      toast.success("जानकारी अपडेट हो गई");
      await onSaved();
    } catch (err) {
      const fe = fieldErrors(err);
      if (errorCode(err) === "invalid_phone") setErrors({ phone: errorMessage(err) });
      else if (Object.keys(fe).length) setErrors(fe);
      else toast.error(errorMessage(err, "अपडेट नहीं हो सका"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">दुकान की जानकारी / Shop Details</CardTitle>
      </CardHeader>
      <CardContent>
        {!isOwner && (
          <p className="mb-4 flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
            <Lock className="h-4 w-4" aria-hidden /> यह जानकारी सिर्फ़ दुकान मालिक बदल सकते हैं।
          </p>
        )}
        <form onSubmit={handleSubmit} noValidate>
          <fieldset disabled={!isOwner} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="d-shop">दुकान का नाम *</Label>
              <Input id="d-shop" name="shopName" defaultValue={dealer.shopName} maxLength={120}
                aria-invalid={!!errors.shopName} aria-describedby="d-shop-err" />
              <FieldError id="d-shop-err" message={errors.shopName} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="d-phone">फ़ोन</Label>
                <Input id="d-phone" name="phone" type="tel" inputMode="numeric" defaultValue={dealer.phone}
                  aria-invalid={!!errors.phone} aria-describedby="d-phone-err" />
                <FieldError id="d-phone-err" message={errors.phone} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="d-email">ईमेल</Label>
                <Input id="d-email" name="email" type="email" defaultValue={dealer.email ?? ""}
                  aria-invalid={!!errors.email} aria-describedby="d-email-err" />
                <FieldError id="d-email-err" message={errors.email} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="d-addr">पता / Address</Label>
              <Input id="d-addr" name="address" defaultValue={dealer.address ?? ""} maxLength={500} placeholder="बिल पर छपेगा" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="d-gstin">GSTIN</Label>
                <Input id="d-gstin" name="gstin" defaultValue={dealer.gstin ?? ""} placeholder="22AAAAA0000A1Z5" maxLength={15}
                  className="uppercase" aria-invalid={!!errors.gstin} aria-describedby="d-gstin-hint d-gstin-err" />
                <p id="d-gstin-hint" className="text-xs text-muted-foreground">होने पर बिल &quot;Tax Invoice&quot; बनेगा</p>
                <FieldError id="d-gstin-err" message={errors.gstin} />
              </div>
              <fieldset className="space-y-2">
                <legend className="mb-2 text-sm font-medium">भाषा / Language</legend>
                <div className="flex gap-2">
                  {[{ val: "hi", label: "हिंदी" }, { val: "en", label: "English" }].map((l) => (
                    <label key={l.val} className="flex-1">
                      <input type="radio" name="language" value={l.val} defaultChecked={dealer.language === l.val} className="peer sr-only" />
                      <span className="flex h-10 cursor-pointer items-center justify-center rounded-lg border border-input bg-card text-sm font-medium text-muted-foreground transition-colors peer-checked:border-primary peer-checked:bg-accent peer-checked:text-accent-foreground peer-focus-visible:ring-3 peer-focus-visible:ring-ring/50 peer-disabled:cursor-not-allowed">
                        {l.label}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
            {isOwner && (
              <Button type="submit" disabled={loading} aria-busy={loading}>
                {loading ? "सेव हो रहा है..." : "सेव करें"}
              </Button>
            )}
          </fieldset>
        </form>
      </CardContent>
    </Card>
  );
}

function SubscriptionCard({ dealer, isOwner }: { dealer: Dealer; isOwner: boolean }) {
  const status = dealer.subscriptionStatus;
  const tone = status === "active" ? "success" : status === "trial" ? "warning" : "danger";
  const label = status === "active" ? "चालू प्लान" : status === "trial" ? "फ्री ट्रायल" : "प्लान खत्म";
  const until = status === "trial" ? dealer.trialEndsAt : dealer.paidUntil;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">सब्सक्रिप्शन / Subscription</CardTitle>
          <Badge tone={tone}><Shield className="mr-1 h-3 w-3" aria-hidden />{label}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {status === "expired" ? (
          <p className="text-sm text-foreground">
            प्लान {until ? `${formatDate(until)} को` : ""} खत्म हो गया। आपका सारा डेटा सुरक्षित है और देखा जा सकता है;
            नए बिल और एंट्री के लिए सब्सक्राइब करें।
          </p>
        ) : (
          until && (
            <p className="text-sm text-muted-foreground">
              {status === "trial" ? "ट्रायल खत्म" : "अगला भुगतान"}:{" "}
              <span className="font-medium text-foreground">{formatDate(until)}</span>
              <span className="tabular"> ({dealer.daysLeft} दिन बाकी)</span>
            </p>
          )
        )}
        {isOwner && status !== "active" && (
          <Button render={<Link href="/dashboard/upgrade" />} nativeButton={false}>सब्सक्राइब करें · ₹499/माह</Button>
        )}
        {isOwner && status === "active" && dealer.daysLeft <= 7 && (
          <Button variant="outline" render={<Link href="/dashboard/upgrade" />} nativeButton={false}>अगले महीने के लिए भुगतान करें</Button>
        )}
      </CardContent>
    </Card>
  );
}

function PasswordCard() {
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
    if (!currentPassword) local.currentPassword = "मौजूदा पासवर्ड डालें";
    if (newPassword.length < 8) local.newPassword = "कम से कम 8 अक्षर";
    else if (newPassword === currentPassword) local.newPassword = "नया पासवर्ड पुराने से अलग रखें";
    if (confirm !== newPassword) local.confirmPassword = "दोनों पासवर्ड एक जैसे नहीं हैं";
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      await api.auth.changePassword({ currentPassword, newPassword });
      toast.success("पासवर्ड बदल गया");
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
        <CardTitle className="flex items-center gap-2 text-base"><KeyRound className="h-4 w-4" aria-hidden /> पासवर्ड बदलें</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="pw-cur">मौजूदा पासवर्ड</Label>
            <Input id="pw-cur" name="currentPassword" type="password" autoComplete="current-password"
              aria-invalid={!!errors.currentPassword} aria-describedby="pw-cur-err" />
            <FieldError id="pw-cur-err" message={errors.currentPassword} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pw-new">नया पासवर्ड</Label>
              <Input id="pw-new" name="newPassword" type="password" autoComplete="new-password" placeholder="कम से कम 8 अक्षर"
                aria-invalid={!!errors.newPassword} aria-describedby="pw-new-err" />
              <FieldError id="pw-new-err" message={errors.newPassword} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="pw-conf">नया पासवर्ड दोबारा</Label>
              <Input id="pw-conf" name="confirmPassword" type="password" autoComplete="new-password"
                aria-invalid={!!errors.confirmPassword} aria-describedby="pw-conf-err" />
              <FieldError id="pw-conf-err" message={errors.confirmPassword} />
            </div>
          </div>
          <Button type="submit" variant="outline" disabled={loading} aria-busy={loading}>
            {loading ? "बदल रहे हैं..." : "पासवर्ड बदलें"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function StaffCard() {
  const { data: staff, error, reload } = useLoad(() => api.settings.listStaff());
  const [formOpen, setFormOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Staff | null>(null);

  async function handleRemove() {
    if (!deleteTarget) return;
    try {
      await api.settings.removeStaff(deleteTarget.id);
      toast.success("स्टाफ हटा दिया गया");
      await reload();
    } catch (e) {
      toast.error(errorMessage(e, "हटा नहीं सके"));
    }
    setDeleteTarget(null);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">स्टाफ / Staff</CardTitle>
          <Button size="sm" onClick={() => setFormOpen(true)}><Plus className="h-4 w-4" /> स्टाफ जोड़ें</Button>
        </div>
        <p className="text-xs text-muted-foreground">स्टाफ बिल, किसान, उधारी और स्टॉक का काम कर सकते हैं। हटाना, बिल रद्द करना और सेटिंग्स सिर्फ़ मालिक के पास हैं।</p>
      </CardHeader>
      <CardContent>
        {error && !staff ? (
          <ErrorState error={error} onRetry={reload} />
        ) : !staff ? (
          <p className="text-sm text-muted-foreground" role="status">लोड हो रहा है...</p>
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
                    <p className="truncate text-xs text-muted-foreground">{s.email}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Badge tone={s.role === "owner" ? "warning" : "muted"}>
                    {s.role === "owner" ? <Crown className="mr-1 h-3 w-3" aria-hidden /> : <User className="mr-1 h-3 w-3" aria-hidden />}
                    {s.role === "owner" ? "मालिक" : "स्टाफ"}
                  </Badge>
                  {s.role !== "owner" && (
                    <Tooltip>
                      <TooltipTrigger aria-label="हटाएं" onClick={() => setDeleteTarget(s)}
                        className="rounded-lg p-2 text-muted-foreground hover:bg-destructive-soft hover:text-destructive">
                        <Trash2 className="h-4 w-4" />
                      </TooltipTrigger>
                      <TooltipContent>हटाएं</TooltipContent>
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
        title={`"${deleteTarget?.name}" को हटाएं?`}
        description="इनका लॉगिन तुरंत बंद हो जाएगा। इनके बनाए बिल और एंट्री वैसे ही रहेंगे।"
      />
    </Card>
  );
}

function StaffFormDialog({
  open, onOpenChange, onSaved,
}: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: () => Promise<void> | void }) {
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body = {
      name: String(fd.get("name") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim(),
      password: String(fd.get("password") ?? ""),
    };
    const local: Record<string, string> = {};
    if (!body.name) local.name = "नाम ज़रूरी है";
    if (!/^\S+@\S+\.\S+$/.test(body.email)) local.email = "सही ईमेल डालें";
    if (body.password.length < 8) local.password = "कम से कम 8 अक्षर";
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      await api.settings.addStaff(body);
      toast.success("स्टाफ जोड़ दिया गया");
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

  return (
    <Dialog open={open} onOpenChange={(o) => { setErrors({}); onOpenChange(o); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>स्टाफ जोड़ें / Add Staff</DialogTitle></DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor="st-name">नाम *</Label>
            <Input id="st-name" name="name" maxLength={120} aria-invalid={!!errors.name} aria-describedby="st-name-err" autoFocus />
            <FieldError id="st-name-err" message={errors.name} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="st-email">ईमेल *</Label>
            <Input id="st-email" name="email" type="email" autoComplete="off" aria-invalid={!!errors.email} aria-describedby="st-email-err" />
            <FieldError id="st-email-err" message={errors.email} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="st-pw">पासवर्ड *</Label>
            <Input id="st-pw" name="password" type="password" autoComplete="new-password" placeholder="कम से कम 8 अक्षर"
              aria-invalid={!!errors.password} aria-describedby="st-pw-err" />
            <FieldError id="st-pw-err" message={errors.password} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>रद्द करें</Button>
            <Button type="submit" disabled={loading} aria-busy={loading} className={cn(loading && "opacity-80")}>
              {loading ? "जोड़ रहे हैं..." : "जोड़ें"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
