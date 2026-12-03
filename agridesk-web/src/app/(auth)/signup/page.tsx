"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorCode, errorMessage, fieldErrors } from "@/lib/errors";
import { saveSession } from "@/lib/session";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError } from "@/components/field-error";
import { AuthShell, PasswordInput } from "@/components/auth/auth-shell";

export default function SignupPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState<"hi" | "en">("hi");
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
    if (!body.shopName) local.shopName = "दुकान का नाम डालें";
    if (!body.ownerName) local.ownerName = "अपना नाम डालें";
    if (!/^[6-9]\d{9}$/.test(body.phone.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, ""))) local.phone = "सही 10 अंकों का मोबाइल नंबर डालें";
    if (!/^\S+@\S+\.\S+$/.test(body.email)) local.email = "सही ईमेल डालें";
    if (body.password.length < 8) local.password = "पासवर्ड कम से कम 8 अक्षर का रखें";
    setErrors(local);
    if (Object.keys(local).length) return;

    setLoading(true);
    try {
      saveSession(await api.auth.signup(body));
      router.replace("/dashboard");
    } catch (err) {
      const code = errorCode(err);
      if (code === "email_already_exists") {
        setErrors({ email: "यह ईमेल पहले से रजिस्टर्ड है" });
      } else if (code === "invalid_phone") {
        setErrors({ phone: errorMessage(err) });
      } else if (Object.keys(fieldErrors(err)).length) {
        setErrors(fieldErrors(err));
      } else {
        toast.error(errorMessage(err, "रजिस्ट्रेशन में दिक्कत आई"));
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
      headline={<>अपनी दुकान को<br />डिजिटल बनाएं</>}
      points={["14 दिन फ्री, कोई कार्ड नहीं", "2 मिनट में सेटअप", "उधारी, स्टॉक और बिल एक जगह", "WhatsApp पर किसानों को रिमाइंडर"]}
    >
      <h1 className="text-2xl font-bold text-foreground">नया अकाउंट बनाएं</h1>
      <p className="mt-1 text-sm text-muted-foreground">14 दिन फ्री। कोई कार्ड नहीं चाहिए।</p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
        {field("shopName", "दुकान का नाम / Shop Name",
          <Input id="shopName" name="shopName" autoComplete="organization" maxLength={120} placeholder="श्री कृषि सेवा केंद्र" autoFocus {...aria("shopName")} />)}
        {field("ownerName", "आपका नाम / Your Name",
          <Input id="ownerName" name="ownerName" autoComplete="name" maxLength={120} placeholder="राजेश कुमार" {...aria("ownerName")} />)}
        {field("phone", "मोबाइल / Phone",
          <Input id="phone" name="phone" type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="98765 43210" {...aria("phone")} />)}
        {field("email", "ईमेल / Email",
          <Input id="email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="you@example.com" {...aria("email")} />)}
        {field("password", "पासवर्ड / Password",
          <PasswordInput id="password" name="password" autoComplete="new-password" placeholder="कम से कम 8 अक्षर" {...aria("password")} />)}
        <fieldset>
          <legend className="mb-2 text-sm font-medium">भाषा / Language</legend>
          <div className="flex gap-2" role="radiogroup">
            {([{ val: "hi", label: "हिंदी" }, { val: "en", label: "English" }] as const).map((l) => (
              <button key={l.val} type="button" role="radio" aria-checked={language === l.val} onClick={() => setLanguage(l.val)}
                className={cn(
                  "h-10 flex-1 rounded-lg border text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  language === l.val ? "border-primary bg-accent text-accent-foreground" : "border-input bg-card text-muted-foreground hover:text-foreground"
                )}>
                {l.label}
              </button>
            ))}
          </div>
        </fieldset>
        <Button type="submit" size="lg" className="w-full" disabled={loading} aria-busy={loading}>
          {loading ? "अकाउंट बन रहा है..." : "अकाउंट बनाएं"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        पहले से अकाउंट है?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-4 hover:underline">लॉग इन करें</Link>
      </p>
    </AuthShell>
  );
}
