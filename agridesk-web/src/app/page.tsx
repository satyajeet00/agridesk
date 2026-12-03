"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BookOpen,
  Package,
  Receipt,
  BarChart3,
  MessageCircle,
  Shield,
  ArrowRight,
  Check,
  Star,
  Leaf,
  Smartphone,
  Menu,
  X,
} from "lucide-react";

const features = [
  {
    icon: BookOpen,
    title: "Udhari Khata",
    titleHi: "उधारी खाता",
    description: "Track every rupee of credit given to farmers. No more forgotten debts.",
  },
  {
    icon: Package,
    title: "Stock Management",
    titleHi: "स्टॉक प्रबंधन",
    description: "Batch tracking, expiry alerts, low stock warnings. Never lose money to expired stock.",
  },
  {
    icon: Receipt,
    title: "Quick Billing",
    titleHi: "तुरंत बिल",
    description: "Generate bills in seconds. Share on WhatsApp. GST-ready.",
  },
  {
    icon: MessageCircle,
    title: "WhatsApp Reminders",
    titleHi: "WhatsApp रिमाइंडर",
    description: "Send payment reminders to farmers with one tap. Collect faster.",
  },
  {
    icon: BarChart3,
    title: "Business Reports",
    titleHi: "बिज़नेस रिपोर्ट",
    description: "Today's and this month's sales, total udhari, top debtors — at a glance.",
  },
  {
    icon: Shield,
    title: "Safe & Secure",
    titleHi: "सुरक्षित डेटा",
    description: "Each shop's data is private to that shop and sent only over HTTPS. Bills are cancelled, never silently deleted.",
  },
];

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-card">
      {/* Nav */}
      <nav className="border-b border-primary/20 bg-background/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-primary flex items-center justify-center">
              <Leaf className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold text-foreground tracking-tight">
              AgriDesk
            </span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-sm text-muted-foreground hover:text-primary-hover transition-colors">Features</a>
            <a href="#pricing" className="text-sm text-muted-foreground hover:text-primary-hover transition-colors">Pricing</a>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/login" className="hidden sm:inline-flex text-sm font-medium text-muted-foreground hover:text-primary-hover px-4 py-2">
              Log in
            </Link>
            <Link href="/signup" className="hidden sm:inline-flex text-sm font-medium text-white bg-primary hover:bg-primary-hover rounded-lg px-5 py-2.5 transition-colors shadow-sm">
              शुरू करें
            </Link>
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2 rounded-lg text-muted-foreground hover:bg-accent hover:text-primary-hover transition-colors">
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-primary/20 bg-card px-6 py-4 space-y-3">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-muted-foreground hover:text-primary-hover py-1">Features</a>
            <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="block text-sm text-muted-foreground hover:text-primary-hover py-1">Pricing</a>
            <div className="flex gap-3 pt-2 border-t border-border">
              <Link href="/login" className="flex-1 text-center text-sm font-medium text-muted-foreground border border-border rounded-lg px-4 py-2.5 hover:bg-muted">
                Log in
              </Link>
              <Link href="/signup" className="flex-1 text-center text-sm font-medium text-white bg-primary hover:bg-primary-hover rounded-lg px-4 py-2.5">
                शुरू करें
              </Link>
            </div>
          </div>
        )}
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-accent via-background to-accent" />
        <div className="relative max-w-6xl mx-auto px-6 pt-20 pb-24 md:pt-28 md:pb-32">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-2 rounded-full bg-accent border border-primary/30 px-4 py-1.5 mb-6">
              <Star className="h-3.5 w-3.5 text-primary fill-primary" />
              <span className="text-xs font-medium text-accent-foreground">भारत के कृषि डीलर्स के लिए बनाया गया</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold text-foreground tracking-tight leading-[1.1]">
              अपनी दुकान का हिसाब{" "}
              <span className="text-primary">स्मार्ट</span> रखें
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mt-6 max-w-2xl mx-auto leading-relaxed">
              उधारी, स्टॉक, बिलिंग — सब कुछ अपने फ़ोन से मैनेज करें।
              <br className="hidden md:block" />
              <span className="text-muted-foreground">Manage credit, stock & billing — all from your phone.</span>
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-10">
              <Link
                href="/signup"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white font-medium rounded-lg px-8 py-3.5 text-sm transition-all shadow-sm shadow-primary/20 hover:shadow-md"
              >
                14 दिन फ्री ट्राई करें <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#features"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 border border-border hover:border-primary/40 bg-card text-foreground font-medium rounded-lg px-8 py-3.5 text-sm transition-all"
              >
                Features देखें
              </a>
            </div>
            <p className="text-xs text-muted-foreground mt-4">
              कोई क्रेडिट कार्ड नहीं चाहिए &middot; 2 मिनट में शुरू करें
            </p>
          </div>

          {/* Dashboard Preview */}
          <div className="mt-16 max-w-4xl mx-auto">
            <div className="rounded-2xl border border-primary/30 bg-card shadow-2xl shadow-primary/10 overflow-hidden">
              <div className="bg-sidebar px-6 py-3 flex items-center gap-2">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-sidebar-primary/40" />
                  <div className="w-3 h-3 rounded-full bg-sidebar-primary/40" />
                  <div className="w-3 h-3 rounded-full bg-sidebar-primary/40" />
                </div>
                <span className="text-sidebar-muted text-xs ml-2">AgriDesk Dashboard</span>
              </div>
              <div className="p-6 md:p-8">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="rounded-xl bg-destructive-soft border border-destructive/20 p-4">
                    <p className="text-xs text-destructive font-medium">कुल उधारी</p>
                    <p className="text-2xl font-bold text-destructive mt-1">₹4,85,200</p>
                  </div>
                  <div className="rounded-xl bg-accent border border-primary/20 p-4">
                    <p className="text-xs text-sidebar-primary font-medium">आज की बिक्री</p>
                    <p className="text-2xl font-bold text-accent-foreground mt-1">₹24,500</p>
                  </div>
                  <div className="rounded-xl bg-warning-soft border border-warning/30 p-4">
                    <p className="text-xs text-warning font-medium">एक्सपायरी जल्द</p>
                    <p className="text-2xl font-bold text-warning mt-1">12</p>
                  </div>
                  <div className="rounded-xl bg-info-soft border border-info/20 p-4">
                    <p className="text-xs text-info font-medium">कुल किसान</p>
                    <p className="text-2xl font-bold text-info mt-1">156</p>
                  </div>
                </div>
                <div className="mt-6 flex gap-4">
                  <div className="flex-1 rounded-xl bg-muted border border-border p-4">
                    <p className="text-xs text-muted-foreground font-semibold mb-3">टॉप उधारी वाले किसान</p>
                    <div className="space-y-2.5">
                      {["रामू यादव — ₹45,000", "सुरेश पटेल — ₹38,500", "मोहन सिंह — ₹32,000"].map((f) => (
                        <div key={f} className="flex items-center justify-between text-sm">
                          <span className="text-foreground">{f.split("—")[0]}</span>
                          <span className="font-semibold text-destructive">{f.split("—")[1]}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="hidden md:flex flex-1 rounded-xl bg-muted border border-border p-4 items-end gap-1.5 justify-center">
                    {[30, 50, 35, 65, 45, 80, 60, 75, 55, 90, 70, 85].map((h, i) => (
                      <div key={i} className="w-5 rounded-t bg-sidebar-primary/60" style={{ height: `${h}%` }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile callout */}
      <section className="py-16 bg-sidebar">
        <div className="max-w-4xl mx-auto px-6 flex flex-col md:flex-row items-center gap-8">
          <div className="h-16 w-16 rounded-2xl bg-white/10 flex items-center justify-center shrink-0">
            <Smartphone className="h-8 w-8 text-sidebar-muted" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-white">फ़ोन पर चलाएं, कहीं भी</h3>
            <p className="text-sidebar-muted mt-1 text-sm">
              किसी भी फ़ोन के browser में खोलें, कुछ इंस्टॉल नहीं करना। बिल वहीं से प्रिंट या WhatsApp करें।
              <br />
              <span className="text-sidebar-muted">Works in any phone or computer browser.</span>
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-20 md:py-28 bg-muted">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-sm font-semibold text-primary tracking-wide uppercase">Features</p>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-3 tracking-tight">
              आपकी दुकान के लिए सब कुछ
            </h2>
            <p className="text-muted-foreground mt-4 text-lg">Everything your shop needs, in one app.</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="bg-card rounded-xl border border-border p-6 hover:shadow-lg hover:border-primary/30 transition-all group">
                <div className="h-12 w-12 rounded-xl bg-accent flex items-center justify-center mb-4 group-hover:bg-accent transition-colors">
                  <f.icon className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  {f.titleHi} <span className="text-muted-foreground font-normal text-sm">/ {f.title}</span>
                </h3>
                <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 md:py-28 bg-card">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <p className="text-sm font-semibold text-primary tracking-wide uppercase">Pricing</p>
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mt-3 tracking-tight">
              एक दाम, सब कुछ शामिल
            </h2>
            <p className="text-muted-foreground mt-4 text-lg">One price. Everything included. No hidden charges.</p>
          </div>
          <div className="max-w-md mx-auto">
            <div className="rounded-2xl border-2 border-primary/30 bg-card p-8 shadow-lg ring-1 ring-primary/10">
              <div className="text-center">
                <span className="text-xs font-semibold text-primary bg-accent rounded-full px-3 py-1">
                  सब कुछ शामिल / Everything Included
                </span>
                <div className="mt-6">
                  <span className="text-5xl font-bold text-foreground">₹499</span>
                  <span className="text-muted-foreground text-sm">/महीना</span>
                </div>
                <p className="text-sm text-muted-foreground mt-2">हर भुगतान पर 30 दिन · कोई ऑटो-डेबिट नहीं</p>
              </div>
              <ul className="mt-8 space-y-3">
                {[
                  "अनलिमिटेड किसान / Unlimited farmers",
                  "उधारी खाता / Credit ledger",
                  "स्टॉक और एक्सपायरी ट्रैकिंग / Stock & expiry tracking",
                  "बिलिंग + GST / Billing + GST",
                  "WhatsApp रिमाइंडर / WhatsApp reminders",
                  "डैशबोर्ड / Dashboard",
                  "हिंदी + English",
                  "फ़ोन और कंप्यूटर, दोनों पर / Phone + desktop",
                  "स्टाफ अकाउंट / Staff accounts",
                ].map((f) => (
                  <li key={f} className="flex items-start gap-3 text-sm text-foreground">
                    <div className="h-5 w-5 rounded-full bg-accent flex items-center justify-center mt-0.5 shrink-0">
                      <Check className="h-3 w-3 text-primary" />
                    </div>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className="mt-8 block text-center rounded-xl bg-primary hover:bg-primary-hover text-white font-medium py-3 px-6 text-sm transition-colors shadow-sm"
              >
                14 दिन फ्री शुरू करें
              </Link>
              <p className="text-center text-xs text-muted-foreground mt-3">कोई क्रेडिट कार्ड नहीं चाहिए</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 bg-sidebar">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
            अपनी दुकान को डिजिटल बनाएं
          </h2>
          <p className="text-sidebar-foreground mt-4 text-lg">
            हज़ारों डीलर्स पहले से अपना कारोबार AgriDesk से मैनेज कर रहे हैं।
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 mt-8 bg-card text-accent-foreground font-medium rounded-lg px-8 py-3.5 text-sm hover:bg-accent transition-colors shadow-sm"
          >
            अभी शुरू करें <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded bg-primary flex items-center justify-center">
              <Leaf className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-semibold text-foreground text-sm">AgriDesk</span>
          </div>
          <p className="text-sm text-muted-foreground">&copy; {new Date().getFullYear()} AgriDesk. Made in India.</p>
        </div>
      </footer>
    </div>
  );
}
