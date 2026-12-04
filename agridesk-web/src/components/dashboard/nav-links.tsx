"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IndianRupee, LogOut, Receipt } from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { clearSession } from "@/lib/session";
import { initials } from "@/lib/format";
import { useDealer } from "@/lib/dealer-context";
import { LanguageSwitcher } from "@/components/language-switcher";
import { FieldRows } from "@/components/auth/auth-shell";
import { useT } from "@/i18n";
import { Logo } from "./brand";
import { navGroups, settingsItem, isActive } from "./nav-items";

export function signOut() {
  clearSession();
  window.location.replace("/login"); // full reload drops all in-memory data
}

/** Low + expiring stock count for the menu badge. Re-checked at most once a minute as the user moves around. */
function useStockAlerts() {
  const pathname = usePathname();
  const [count, setCount] = useState(0);
  const last = useRef(0);
  useEffect(() => {
    if (Date.now() - last.current < 60_000) return;
    last.current = Date.now();
    let alive = true;
    api.dashboard.overview()
      .then((d) => { if (alive) setCount(d.lowStock + d.expiringStock); })
      .catch(() => { /* badge is a hint; pages show their own errors */ });
    return () => { alive = false; };
  }, [pathname]);
  return count;
}

const itemCls = (active: boolean) => cn(
  "relative flex min-h-12 items-center gap-3 rounded-xl px-3 text-[15px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring",
  active
    ? "bg-sidebar-active text-sidebar-active-foreground shadow-sm before:absolute before:inset-y-2.5 before:left-0 before:w-1 before:rounded-r-full before:bg-wheat"
    : "text-sidebar-foreground/85 hover:bg-white/8 hover:text-white",
);

/** Shop name and plan status, so the owner always knows where the subscription stands. */
function ShopCard({ shopName }: { shopName: string }) {
  const t = useT();
  const { dealer } = useDealer();
  let chip: { text: string; cls: string } | null = null;
  if (dealer) {
    if (dealer.subscriptionStatus === "expired") chip = { text: t.nav.planEnded, cls: "bg-destructive text-white" };
    else if (dealer.subscriptionStatus === "trial") chip = { text: t.nav.trialDays(dealer.daysLeft), cls: "bg-wheat text-wheat-foreground" };
    else if (dealer.daysLeft <= 5) chip = { text: t.nav.planDays(dealer.daysLeft), cls: "bg-wheat text-wheat-foreground" };
    else chip = { text: t.nav.planActive, cls: "bg-sidebar-primary/20 text-sidebar-foreground" };
  }
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sidebar-active text-base font-bold text-sidebar-active-foreground" aria-hidden>
        {initials(shopName)}
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white" title={shopName}>{shopName}</p>
        {chip && <span className={cn("mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold", chip.cls)}>{chip.text}</span>}
      </div>
    </div>
  );
}

/** Everything inside the green menu: used by the desktop sidebar and the phone slide-out. */
export function SidebarBody({ shopName, userName, role, onNavigate, showLogo = true }: {
  shopName: string; userName: string; role: string; onNavigate?: () => void; showLogo?: boolean;
}) {
  const pathname = usePathname();
  const t = useT();
  const stockAlerts = useStockAlerts();

  return (
    <div className="relative flex h-full flex-col overflow-y-auto overflow-x-hidden bg-sidebar">
      <FieldRows className="text-sidebar-primary/10" />
      <div className="pointer-events-none absolute -left-20 -top-24 h-64 w-64 rounded-full bg-sidebar-primary/15 blur-3xl" aria-hidden />

      <div className="relative space-y-4 px-4 pb-3 pt-5">
        {showLogo && (
          <Link href="/dashboard" onClick={onNavigate} className="block w-fit rounded-lg px-1 outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring">
            <Logo tone="dark" size="lg" />
          </Link>
        )}
        <ShopCard shopName={shopName} />
        <div className="grid gap-2">
          <Link href="/dashboard/billing?new=1" onClick={onNavigate}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-wheat px-4 text-[15px] font-bold text-wheat-foreground shadow-md shadow-black/25 outline-none transition hover:brightness-105 focus-visible:ring-2 focus-visible:ring-white">
            <Receipt className="h-5 w-5" aria-hidden /> {t.nav.newBill}
          </Link>
          <Link href="/dashboard/ledger?action=payment" onClick={onNavigate}
            className="flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-4 text-[15px] font-semibold text-white outline-none transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sidebar-ring">
            <IndianRupee className="h-5 w-5" aria-hidden /> {t.nav.moneyIn}
          </Link>
        </div>
      </div>

      <nav aria-label={t.nav.mainMenu} className="relative space-y-4 px-4 py-3">
        {navGroups.map((group) => (
          <div key={group.key}>
            <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wider text-sidebar-muted">{t.nav[group.key]}</p>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                const badge = item.key === "inventory" && stockAlerts > 0 ? stockAlerts : 0;
                return (
                  <li key={item.href}>
                    <Link href={item.href} onClick={onNavigate} aria-current={active ? "page" : undefined} className={itemCls(active)}>
                      <item.icon className="h-5 w-5 shrink-0" aria-hidden strokeWidth={active ? 2.4 : 2} />
                      <span className="flex-1">{t.nav[item.key]}</span>
                      {badge > 0 && (
                        <span className="tabular min-w-6 rounded-full bg-wheat px-1.5 py-0.5 text-center text-xs font-bold text-wheat-foreground">
                          {badge}
                          <span className="sr-only"> · {t.nav.stockAlert(badge)}</span>
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="relative mt-auto space-y-2 border-t border-white/10 px-4 pb-4 pt-3">
        <Link href={settingsItem.href} onClick={onNavigate}
          aria-current={isActive(pathname, settingsItem.href) ? "page" : undefined}
          className={itemCls(isActive(pathname, settingsItem.href))}>
          <settingsItem.icon className="h-5 w-5 shrink-0" aria-hidden /> {t.nav.settings}
        </Link>
        <div className="space-y-3 rounded-2xl bg-black/20 p-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sidebar-accent text-sm font-bold text-white" aria-hidden>
              {initials(userName)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white" title={userName}>{userName}</p>
              <p className="text-xs text-sidebar-muted">{role === "owner" ? t.common.owner : t.common.staff}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher tone="dark" className="flex-1 justify-between [&>button]:flex-1" />
            <button onClick={signOut}
              className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium text-sidebar-muted outline-none transition hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-sidebar-ring">
              <LogOut className="h-4 w-4" aria-hidden /> {t.nav.signOut}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
