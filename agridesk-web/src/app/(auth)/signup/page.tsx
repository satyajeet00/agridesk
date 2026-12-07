"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorCode, errorMessage, fieldErrors } from "@/lib/errors";
import { saveSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/field-error";
import { AuthShell, PasswordInput } from "@/components/auth/auth-shell";
import { useLang, useT } from "@/i18n";

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const all = useT();
  const t = all.auth;
  const language = useLang(); // the switcher at the top sets the shop's language too
  const [errors, setErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body = {
      shopName: String(fd.get("shopName") ?? "").trim(),
      ownerName: String(fd.get("ownerName") ?? "").trim(),
      phone: String(fd.get("phone") ?? "").trim(),
      email: String(fd.get("email") ?? "").trim(),
      password: String(fd.get("password") ?? ""),
      language,
    };
    const local: Record<string, string> = {};
    if (!body.shopName) local.shopName = t.errShop;
    if (!body.ownerName) local.ownerName = t.errOwner;
    if (!/^[6-9]\d{9}$/.test(body.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""))) local.phone = all.errors.invalid_phone;
    if (body.email && !/^\S+@\S+\.\S+$/.test(body.email)) local.email = t.errEmail;
    if (body.password.length < 8) local.password = t.errPassword;
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      saveSession(await api.auth.signup({ ...body, email: body.email || undefined }));
      router.replace("/dashboard");
    } catch (err) {
      const code = errorCode(err);
      if (code === "phone_already_exists") {
        setErrors({ phone: t.phoneTaken });
      } else if (code === "email_already_exists") {
        setErrors({ email: t.emailTaken });
      } else if (code === "invalid_phone") {
        setErrors({ phone: errorMessage(err) });
      } else if (Object.keys(fieldErrors(err)).length) {
        setErrors(fieldErrors(err));
      } else {
        toast.error(errorMessage(err, t.signupFailed));
      }
      setLoading(false);
    }
  }

  const field = (id: string, label: string, input: React.ReactNode) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {input}
      <FieldError id={`${id}-err`} message={errors[id]} />
    </div>
  );
  const aria = (id: string) => ({ "aria-invalid": !!errors[id], "aria-describedby": `${id}-err` });

  return (
    <AuthShell
      headline={<>{t.signupHeadline1}<br />{t.signupHeadline2}</>}
      points={t.signupPoints}
    >
      <h1 className="text-2xl font-bold text-foreground">{t.createAccount}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t.signupSub}</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
        {field("shopName", t.shopName,
          <Input id="shopName" name="shopName" autoComplete="organization" maxLength={120} placeholder={t.shopPlaceholder} autoFocus {...aria("shopName")} />)}
        {field("ownerName", t.ownerName,
          <Input id="ownerName" name="ownerName" autoComplete="name" maxLength={120} placeholder={t.ownerPlaceholder} {...aria("ownerName")} />)}
        {field("phone", t.mobile,
          <>
            <Input id="phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" {...aria("phone")} />
            <p className="text-xs text-muted-foreground">{t.mobileHint}</p>
          </>)}
        {field("email", t.emailOptional,
          <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" {...aria("email")} />)}
        {field("password", t.password,
          <PasswordInput id="password" name="password" autoComplete="new-password" placeholder={t.passwordMin} {...aria("password")} />)}
        <Button type="submit" size="lg" className="w-full" disabled={loading} aria-busy={loading}>
          {loading ? t.creating : t.create}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          {t.agreeA}{" "}
          <Link href="/terms" className="underline underline-offset-2 hover:text-foreground">{t.termsLink}</Link>{" "}
          {t.andWord}{" "}
          <Link href="/privacy" className="underline underline-offset-2 hover:text-foreground">{t.privacyLink}</Link>
          {t.agreeB === "." ? "." : ` ${t.agreeB}`}
        </p>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t.haveAccount}{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">{t.logIn}</Link>
      </p>
    </AuthShell>
  );
}
