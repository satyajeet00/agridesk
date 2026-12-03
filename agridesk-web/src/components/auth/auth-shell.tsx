"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff } from "lucide-react";
import { BrandMark } from "@/components/dashboard/brand";
import { Input } from "@/components/ui/input";
import { getSession } from "@/lib/session";

/** Two-column auth layout: brand panel on large screens, form column everywhere. */
export function AuthShell({
  headline, points, children,
}: { headline: React.ReactNode; points: string[]; children: React.ReactNode }) {
  const router = useRouter();

  // Already signed in: skip the form.
  useEffect(() => {
    if (getSession()?.token) router.replace("/dashboard");
  }, [router]);

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-sidebar p-12 text-sidebar-foreground lg:flex lg:w-1/2">
        <div className="flex items-center gap-2.5">
          <BrandMark />
          <span className="text-xl font-bold">AgriDesk</span>
        </div>
        <div>
          <h2 className="text-3xl font-bold leading-tight">{headline}</h2>
          <ul className="mt-6 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-3 text-sidebar-muted">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sidebar-accent">
                  <Check className="h-3 w-3 text-sidebar-accent-foreground" aria-hidden />
                </span>
                <span className="text-sm">{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-sidebar-muted">खाद, बीज और दवाई विक्रेताओं के लिए</p>
      </aside>

      <main className="flex flex-1 items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <BrandMark />
            <span className="text-xl font-bold text-foreground">AgriDesk</span>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}

export function PasswordInput(props: React.ComponentProps<typeof Input>) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input {...props} type={show ? "text" : "password"} className="pr-11" />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "पासवर्ड छुपाएं" : "पासवर्ड दिखाएं"}
        aria-pressed={show}
        className="absolute right-0.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
