"use client";

import Link from "next/link";
import { Logo } from "@/components/dashboard/brand";

/** Fill these in before going live. Shown on the privacy and terms pages. */
export const LEGAL = {
  operator: "Beejaank (operated by [YOUR FULL NAME / BUSINESS NAME])",
  email: "[SUPPORT EMAIL]",
  city: "[CITY], Maharashtra, India",
  updated: "4 December 2026",
};

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-4 sm:px-6">
          <Link href="/" className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"><Logo size="sm" /></Link>
          <Link href="/" className="text-sm font-medium text-primary hover:underline">← Home</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">Last updated: {LEGAL.updated}</p>
        <p className="mt-1 text-sm text-muted-foreground">यह पेज अंग्रेज़ी में है। सवाल हो तो हमें लिखें: {LEGAL.email}</p>
        <div className="mt-8 space-y-6 text-[15px] leading-relaxed [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
          {children}
        </div>
      </main>
    </div>
  );
}
