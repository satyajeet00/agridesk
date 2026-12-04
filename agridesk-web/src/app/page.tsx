"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight, BarChart3, BellRing, BookOpen, Check, CheckCheck, ChevronDown, Menu, MessageCircle,
  Package, Receipt, Shield, X, XCircle,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/language-switcher";
import { Logo } from "@/components/dashboard/brand";
import { FieldRows } from "@/components/auth/auth-shell";
import { useT } from "@/i18n";

const featureIcons = [BookOpen, Package, Receipt, MessageCircle, BarChart3, Shield];
const stepIcons = [Package, Receipt, BellRing];

const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50";

/** Phone-shaped preview of the dashboard, drawn with the app's own tokens. */
function PhoneMock() {
  const all = useT();
  const t = all.landing;
  const dues = ["₹45,000", "₹38,500", "₹32,000"];
  return (
    <div className="relative mx-auto w-full max-w-[300px]" aria-hidden>
      <div className="rounded-[2.4rem] border-[10px] border-foreground bg-background shadow-2xl shadow-primary/30">
        <div className="mx-auto mt-2 h-1.5 w-16 rounded-full bg-foreground/80" />
        <div className="space-y-3 p-4 pt-3">
          <div className="flex items-center justify-between rounded-xl bg-sidebar px-3 py-2.5">
            <Logo tone="dark" size="sm" className="[&>span:last-child>span]:text-sm" />
            <span className="truncate pl-2 text-[10px] text-sidebar-muted">{t.mockShop}</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border bg-card p-2.5">
              <p className="text-[10px] font-medium text-muted-foreground">{t.statToday}</p>
              <p className="tabular text-base font-bold text-success">₹24,500</p>
            </div>
            <div className="rounded-xl border bg-card p-2.5">
              <p className="text-[10px] font-medium text-muted-foreground">{t.statMonth}</p>
              <p className="tabular text-base font-bold text-success">₹6,18,200</p>
            </div>
          </div>
          <div className="rounded-xl border bg-card p-2.5">
            <p className="text-[10px] font-medium text-muted-foreground">{t.statCredit}</p>
            <p className="tabular text-lg font-bold text-destructive">₹4,85,200</p>
          </div>
          <div className="rounded-xl border bg-card p-2.5">
            <p className="mb-1.5 text-[10px] font-semibold text-muted-foreground">{t.topDebtors}</p>
            {t.sampleNames.map((n, i) => (
              <div key={n} className="flex items-center justify-between border-t py-1.5 text-xs first:border-t-0">
                <span className="flex items-center gap-2">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent text-[9px] font-bold text-accent-foreground">{n[0]}</span>
                  {n}
                </span>
                <span className="tabular font-semibold text-destructive">{dues[i]}</span>
              </div>
            ))}
          </div>
          <div className="h-9 rounded-xl bg-primary text-center text-xs font-semibold leading-9 text-primary-foreground">+ {all.dash.newBill}</div>
        </div>
      </div>
      <div className="absolute -left-6 bottom-20 flex items-center gap-2 rounded-2xl border bg-card px-3 py-2.5 text-xs font-medium shadow-xl sm:-left-14">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-whatsapp text-white"><MessageCircle className="h-4 w-4" /></span>
        {t.mockSent}
        <CheckCheck className="h-4 w-4 text-info" />
      </div>
    </div>
  );
}

export default function LandingPage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = useT().landing;
  const links = [
    ["#how", t.navHow], ["#features", t.navFeatures], ["#pricing", t.navPricing], ["#faq", t.navFaq],
  ] as const;

  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"><Logo /></Link>
          <div className="hidden items-center gap-7 lg:flex">
            {links.map(([href, label]) => (
              <a key={href} href={href} className="text-sm text-muted-foreground transition-colors hover:text-foreground">{label}</a>
            ))}
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher className="hidden sm:flex" />
            <Link href="/login" className="hidden px-3 py-2 text-sm font-medium text-foreground hover:text-primary sm:inline-flex">{t.login}</Link>
            <Link href="/signup" className="hidden rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary-hover sm:inline-flex">{t.start}</Link>
            <button onClick={() => setMenuOpen(!menuOpen)} aria-label="Menu" aria-expanded={menuOpen}
              className="rounded-lg p-2 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden">
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {menuOpen && (
          <div className="space-y-1 border-t bg-card px-4 py-4 lg:hidden">
            {links.map(([href, label]) => (
              <a key={href} href={href} onClick={() => setMenuOpen(false)} className="block rounded-lg px-2 py-2 text-sm text-foreground hover:bg-muted">{label}</a>
            ))}
            <div className="px-2 pt-2 sm:hidden"><LanguageSwitcher /></div>
            <div className="flex gap-3 border-t pt-3 sm:hidden">
              <Link href="/login" className="flex-1 rounded-lg border px-4 py-2.5 text-center text-sm font-medium hover:bg-muted">{t.login}</Link>
              <Link href="/signup" className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-center text-sm font-semibold text-primary-foreground">{t.start}</Link>
            </div>
          </div>
        )}
      </nav>

      {/* Hero */}
      <header className="relative overflow-hidden">
        <FieldRows className="text-primary/10" />
        <div className="pointer-events-none absolute -top-40 right-0 h-[28rem] w-[28rem] rounded-full bg-primary/15 blur-3xl" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-14 sm:px-6 md:pt-20 lg:grid-cols-[1.15fr_1fr] lg:pb-28">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-card px-3.5 py-1.5 text-xs font-medium text-accent-foreground shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" /> {t.badge}
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.15] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              {t.heroA} <span className="relative whitespace-nowrap text-primary">{t.heroB}
                <svg viewBox="0 0 120 12" className="absolute -bottom-2 left-0 h-3 w-full text-primary/40" preserveAspectRatio="none" aria-hidden>
                  <path d="M2 9C30 3 90 2 118 7" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
                </svg>
              </span>{" "}{t.heroC}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">{t.heroSub}</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link href="/signup" className={primaryBtn}>{t.tryFree} <ArrowRight className="h-4 w-4" /></Link>
              <a href="#how" className="inline-flex items-center justify-center rounded-xl border bg-card px-7 py-3.5 text-sm font-semibold text-foreground transition hover:border-primary/40">
                {t.navHow}
              </a>
            </div>
            <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2">
              {t.trust.map((x) => (
                <li key={x} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Check className="h-4 w-4 text-primary" aria-hidden /> {x}
                </li>
              ))}
            </ul>
          </div>
          <PhoneMock />
        </div>
      </header>

      {/* Register vs Beejaank */}
      <section className="bg-sidebar py-20 text-sidebar-foreground md:py-24">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-sidebar-primary">{t.compareTag}</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white md:text-4xl">{t.compareTitle}</h2>
          <div className="mt-10 overflow-hidden rounded-2xl border border-sidebar-border">
            <div className="grid grid-cols-2 bg-sidebar-accent/60 text-xs font-semibold uppercase tracking-wide">
              <p className="px-4 py-3 text-sidebar-muted sm:px-6">{t.compareBefore}</p>
              <p className="px-4 py-3 text-sidebar-primary sm:px-6">{t.compareAfter}</p>
            </div>
            {t.compareRows.map(([before, after]) => (
              <div key={before} className="grid grid-cols-2 border-t border-sidebar-border text-sm">
                <p className="flex gap-2.5 px-4 py-4 text-sidebar-foreground/75 sm:px-6">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive-soft" aria-hidden /> {before}
                </p>
                <p className="flex gap-2.5 bg-sidebar-accent/25 px-4 py-4 font-medium text-white sm:px-6">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-sidebar-primary" aria-hidden /> {after}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight md:text-4xl">{t.howTitle}</h2>
          <ol className="mt-14 grid gap-6 md:grid-cols-3">
            {t.steps.map(([title, body], i) => {
              const Icon = stepIcons[i];
              return (
                <li key={title} className="relative rounded-2xl border bg-card p-7 shadow-sm">
                  <span className="absolute right-6 top-5 text-5xl font-extrabold text-primary/10" aria-hidden>{i + 1}</span>
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/30">
                    <Icon className="h-6 w-6" aria-hidden />
                  </span>
                  <h3 className="mt-5 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{body}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 bg-card py-20 md:py-28">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">{t.navFeatures}</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">{t.featuresTitle}</h2>
            <p className="mt-4 text-lg text-muted-foreground">{t.featuresSub}</p>
          </div>
          <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {t.features.map(([title, description], i) => {
              const Icon = featureIcons[i];
              return (
                <div key={title} className="bg-card p-7 transition-colors hover:bg-accent/40">
                  <Icon className="h-7 w-7 text-primary" aria-hidden />
                  <h3 className="mt-4 text-base font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 py-20 md:py-28">
        <div className="mx-auto grid max-w-5xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">{t.navPricing}</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">{t.pricingTitle}</h2>
            <p className="mt-4 text-lg text-muted-foreground">{t.pricingSub}</p>
            <ul className="mt-8 grid gap-3 sm:grid-cols-2">
              {t.pricingPoints.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-accent">
                    <Check className="h-3 w-3 text-primary" aria-hidden />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative overflow-hidden rounded-3xl bg-sidebar p-8 text-center text-sidebar-foreground shadow-2xl shadow-primary/20 sm:p-10">
            <FieldRows className="text-sidebar-primary/10" />
            <div className="relative">
              <span className="rounded-full bg-sidebar-primary px-3 py-1 text-xs font-semibold text-sidebar-primary-foreground">{t.everything}</span>
              <p className="mt-6">
                <span className="text-6xl font-extrabold tracking-tight text-white">₹499</span>
                <span className="text-sidebar-muted">{t.perMonth}</span>
              </p>
              <p className="mt-2 text-sm text-sidebar-muted">{t.pricingNote}</p>
              <Link href="/signup" className="mt-8 flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-accent-foreground transition hover:bg-accent">
                {t.startFree} <ArrowRight className="h-4 w-4" />
              </Link>
              <p className="mt-3 text-xs text-sidebar-muted">{t.noCardShort}</p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 bg-card py-20 md:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight md:text-4xl">{t.faqTitle}</h2>
          <div className="mt-10 divide-y rounded-2xl border">
            {t.faqs.map(([q, a]) => (
              <details key={q} className="group px-5 py-1 sm:px-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <p className="pb-5 text-sm leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 py-20 sm:px-6">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-primary px-6 py-14 text-center text-primary-foreground shadow-xl shadow-primary/25 sm:px-12">
          <FieldRows className="text-white/10" />
          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">{t.ctaTitle}</h2>
            <p className="mt-4 text-lg text-white/85">{t.ctaBody}</p>
            <Link href="/signup" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-8 py-3.5 text-sm font-semibold text-accent-foreground shadow-sm transition hover:bg-accent">
              {t.ctaButton} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t bg-card py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:px-6 md:flex-row">
          <div className="flex flex-col items-center gap-2 md:items-start">
            <Logo size="sm" />
            <p className="text-sm text-muted-foreground">{t.footerTag}</p>
          </div>
          <div className="flex flex-col items-center gap-2 md:items-end">
            <nav aria-label="Legal" className="flex gap-4 text-sm">
              <Link href="/privacy" className="text-muted-foreground hover:text-foreground hover:underline">Privacy</Link>
              <Link href="/terms" className="text-muted-foreground hover:text-foreground hover:underline">Terms</Link>
            </nav>
            <p className="text-sm text-muted-foreground">&copy; {new Date().getFullYear()} Beejaank. {t.madeIn}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
