"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Sidebar } from "@/components/dashboard/sidebar";
import { MobileNav } from "@/components/dashboard/mobile-nav";
import { TrialBanner } from "@/components/dashboard/trial-banner";
import { getSession, type Session } from "@/lib/session";
import { api, type Dealer } from "@/lib/api";
import { DealerContext } from "@/lib/dealer-context";
import { hasStoredLang, isLang, msgs, setLang, useT } from "@/i18n";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const t = useT();
  const [session, setSession] = useState<Session | null>(null);
  const [dealer, setDealer] = useState<Dealer | null>(null);
  const [ready, setReady] = useState(false);

  const refreshDealer = useCallback(async () => {
    try {
      setDealer(await api.settings.getDealer());
    } catch {
      /* banner just stays hidden; pages show their own errors */
    }
  }, []);

  useEffect(() => {
    const s = getSession();
    if (!s) {
      router.replace("/login");
      return;
    }
    setSession(s);
    // A new device follows the shop's default language until someone picks one here.
    if (!hasStoredLang() && isLang(s.language)) setLang(s.language);
    refreshDealer().finally(() => setReady(true));
  }, [router, refreshDealer]);

  // Any write that hits 402 refreshes the plan state and points the dealer at the fix.
  useEffect(() => {
    const onExpired = () => {
      refreshDealer();
      const m = msgs().plan;
      toast.error(m.expiredToast, {
        description: m.expiredToastDesc,
        id: "subscription-expired",
      });
    };
    window.addEventListener("agridesk:subscription-expired", onExpired);
    return () => window.removeEventListener("agridesk:subscription-expired", onExpired);
  }, [refreshDealer]);

  const value = useMemo(() => {
    if (!session) return null;
    return {
      session,
      dealer,
      isOwner: session.role === "owner",
      readOnly: dealer?.subscriptionStatus === "expired",
      shopName: dealer?.shopName || session.shopName || msgs().common.myShop,
      refreshDealer,
    };
  }, [session, dealer, refreshDealer]);

  if (!ready || !value) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground" aria-busy="true">
        {t.common.loading}
      </div>
    );
  }

  return (
    <DealerContext.Provider value={value}>
      <div className="min-h-screen bg-background">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2">
          {t.common.skipToContent}
        </a>
        <Sidebar shopName={value.shopName} userName={value.session.name} role={value.session.role} />
        <MobileNav shopName={value.shopName} />
        <main id="main" className="md:pl-72">
          <div className="mx-auto max-w-[1280px] space-y-5 p-4 sm:p-5 md:p-8">
            <TrialBanner dealer={dealer} isOwner={value.isOwner} />
            {children}
          </div>
        </main>
      </div>
    </DealerContext.Provider>
  );
}
