"use client";

import Link from "next/link";
import { useT } from "@/i18n";
import { MapPinOff } from "lucide-react";

export default function NotFound() {
  const t = useT().notFound;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-accent">
        <MapPinOff className="h-8 w-8 text-primary" aria-hidden />
      </div>
      <div>
        <p className="tabular text-sm font-semibold text-muted-foreground">404</p>
        <h1 className="mt-1 text-2xl font-bold text-foreground">{t.title}</h1>
        <p className="mt-2 max-w-sm text-sm text-muted-foreground">{t.body}</p>
      </div>
      <Link href="/dashboard" className="inline-flex h-10 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        {t.cta}
      </Link>
    </main>
  );
}
