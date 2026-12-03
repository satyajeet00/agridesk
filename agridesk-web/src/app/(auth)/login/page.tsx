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

export default function LoginPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const email = String(fd.get("email") ?? "").trim();
    const password = String(fd.get("password") ?? "");
    if (!email || !password) { setFormError("ईमेल और पासवर्ड दोनों डालें"); return; }
    setFormError("");
    setLoading(true);
    try {
      saveSession(await api.auth.login({ email, password }));
      router.replace("/dashboard");
    } catch (err) {
      const code = errorCode(err);
      const msg = code === "invalid_credentials" || code === "unauthorized"
        ? "ईमेल या पासवर्ड गलत है"
        : errorMessage(err);
      setFormError(msg);
      setLoading(false);
    }
  }

  return (
    <AuthShell
      headline={<>अपनी दुकान का पूरा<br />हिसाब-किताब यहाँ रखें</>}
      points={["उधारी खाता, हर किसान का", "GST बिल, प्रिंट या WhatsApp", "स्टॉक और एक्सपायरी अलर्ट"]}
    >
      <h1 className="text-2xl font-bold text-foreground">वापस स्वागत है</h1>
      <p className="mt-1 text-sm text-muted-foreground">अपने अकाउंट में लॉग इन करें</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">ईमेल / Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" inputMode="email" placeholder="you@example.com"
            aria-describedby="login-err" autoFocus />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">पासवर्ड / Password</Label>
          <PasswordInput id="password" name="password" autoComplete="current-password" placeholder="अपना पासवर्ड डालें"
            aria-describedby="login-err" />
        </div>
        <FieldError id="login-err" message={formError} />
        <Button type="submit" size="lg" className="w-full" disabled={loading} aria-busy={loading}>
          {loading ? "लॉग इन हो रहा है..." : "लॉग इन करें"}
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          पासवर्ड भूल गए? स्टाफ अपने दुकान मालिक से, मालिक सपोर्ट से संपर्क करें।
        </p>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        अकाउंट नहीं है?{" "}
        <Link href="/signup" className="font-medium text-primary underline-offset-4 hover:underline">रजिस्टर करें</Link>
      </p>
    </AuthShell>
  );
}
