"use client";

import { useEffect, useId, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BellRing, Check, CheckCheck, Eye, EyeOff, MessageCircle } from "lucide-react";
import { Logo } from "@/components/dashboard/brand";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { getSession } from "@/lib/session";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useT } from "@/i18n";

/** Faint crop rows behind the brand panels. Decorative only. */
export function FieldRows({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg className={cn("pointer-events-none absolute inset-0 h-full w-full", className)} aria-hidden focusable="false">
      <defs>
        <pattern id={id} width="28" height="28" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
          <path d="M0 14h28" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 6" strokeLinecap="round" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

/** A glimpse of the product on the brand panel: a sent bill and a credit reminder. */
function Glimpse() {
  const t = useT();
  const name = t.landing.sampleNames[0];
  return (
    <div className="relative mx-auto h-60 w-full max-w-sm" aria-hidden>
      <div className="absolute left-0 top-0 w-64 rotate-[-3deg] rounded-2xl bg-white p-4 text-foreground shadow-2xl shadow-black/30">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{t.auth.glimpseBill}</span><span className="tabular">₹3,450</span>
        </div>
        <p className="mt-1 text-sm font-semibold">{name}</p>
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-success-soft px-2.5 py-1.5 text-xs font-medium text-success-soft-foreground">
          <MessageCircle className="h-3.5 w-3.5" /> {t.auth.glimpseSent} <CheckCheck className="ml-auto h-3.5 w-3.5" />
        </div>
      </div>
      <div className="absolute bottom-0 right-0 w-60 rotate-[2deg] rounded-2xl bg-white p-4 text-foreground shadow-2xl shadow-black/30">
        <p className="text-xs text-muted-foreground">{t.landing.sampleNames[1]} · {t.auth.glimpseDue}</p>
        <p className="tabular mt-0.5 text-xl font-bold text-destructive">₹12,400</p>
        <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-whatsapp px-3 py-1 text-xs font-medium text-white">
          <BellRing className="h-3 w-3" /> {t.auth.glimpseRemind}
        </div>
      </div>
    </div>
  );
}

/** Two-column auth layout: brand panel on large screens, a green header band on phones. */
export function AuthShell({
  headline, points, children,
}: { headline: React.ReactNode; points: string[]; children: React.ReactNode }) {
  const router = useRouter();
  const t = useT();

  // Already signed in: skip the form.
  useEffect(() => {
    if (getSession()?.token) router.replace("/dashboard");
  }, [router]);

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-12 text-sidebar-foreground lg:flex lg:w-[46%]">
        <FieldRows className="text-sidebar-primary/15" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-sidebar-primary/20 blur-3xl" aria-hidden />
        <Link href="/" className="relative w-fit rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring/60">
          <Logo tone="dark" size="lg" />
        </Link>
        <div className="relative space-y-10">
          <div>
            <h2 className="text-4xl font-bold leading-tight text-white">{headline}</h2>
            <ul className="mt-6 space-y-3">
              {points.map((p) => (
                <li key={p} className="flex items-center gap-3">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sidebar-primary">
                    <Check className="h-3 w-3 text-sidebar-primary-foreground" aria-hidden />
                  </span>
                  <span className="text-sm text-sidebar-foreground">{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <Glimpse />
        </div>
        <div className="relative flex items-center justify-between text-sm text-sidebar-muted">
          <span>{t.auth.tagline}</span>
          <span>{t.auth.langsLine}</span>
        </div>
      </aside>

      <main className="relative flex flex-1 flex-col">
        {/* Phone header band */}
        <div className="relative overflow-hidden bg-sidebar px-5 pb-16 pt-5 text-sidebar-foreground lg:hidden">
          <FieldRows className="text-sidebar-primary/15" />
          <div className="relative flex items-center justify-between gap-3">
            <Link href="/" className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-sidebar-ring/60"><Logo tone="dark" size="sm" /></Link>
            <LanguageSwitcher tone="dark" />
          </div>
          <p className="relative mt-6 text-xl font-bold leading-snug text-white">{headline}</p>
        </div>

        <LanguageSwitcher className="absolute right-6 top-6 z-10 hidden lg:flex" />
        <div className="relative -mt-10 flex flex-1 items-start justify-center px-4 pb-10 sm:px-6 lg:mt-0 lg:items-center">
          <div className="w-full max-w-sm rounded-2xl border bg-card p-6 shadow-lg sm:p-8 lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}

export function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  const t = useT();
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className="pr-11" />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? t.auth.hidePassword : t.auth.showPassword}
        aria-pressed={show}
        className="absolute right-0.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
