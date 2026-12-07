"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { errorCode, errorMessage } from "@/lib/errors";
import { saveSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/field-error";
import { AuthShell, PasswordInput } from "@/components/auth/auth-shell";
import { hasStoredLang, isLang, setLang, useT } from "@/i18n";

export default function LoginPage() {
  const router = useRouter();
  const all = useT();
  const t = all.auth;
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const login = String(fd.get("login") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    if (!login || !password) { setFormError(t.needBoth); return; }
    setFormError("");
    setLoading(true);
    try {
      const session = await api.auth.login({ login, password });
      saveSession(session);
      // First login on this device: use the shop's language until someone switches.
      if (!hasStoredLang() && isLang(session.language)) setLang(session.language);
      router.replace("/dashboard");
    } catch (err) {
      const code = errorCode(err);
      setFormError(code === "invalid_credentials" || code === "unauthorized" ? all.errors.invalid_credentials : errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <AuthShell headline={<>{t.loginHeadline1}<br />{t.loginHeadline2}</>} points={t.loginPoints}>
      <h1 className="text-2xl font-bold text-foreground">{t.welcomeBack}</h1>
      <p className="mt-1 text-sm text-muted-foreground">{t.loginSub}</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="login">{t.mobile}</Label>
          {/* type=tel brings up the number pad; older accounts can still type an email here on a computer. */}
          <Input id="login" name="login" type="tel" inputMode="tel" autoComplete="username" placeholder="98765 43210"
            maxLength={60} aria-describedby="login-err" autoFocus />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">{t.password}</Label>
          <PasswordInput id="password" name="password" autoComplete="current-password" placeholder={t.passwordPlaceholder}
            aria-describedby="login-err" />
        </div>
        <FieldError id="login-err" message={formError} />
        <Button type="submit" size="lg" className="w-full" disabled={loading} aria-busy={loading}>
          {loading ? t.loggingIn : t.logIn}
        </Button>
        <p className="text-center text-xs text-muted-foreground">{t.forgot}</p>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {t.noAccount}{" "}
        <Link href="/signup" className="font-medium text-primary underline-offset-4 hover:underline">{t.register}</Link>
      </p>
    </AuthShell>
  );
}
