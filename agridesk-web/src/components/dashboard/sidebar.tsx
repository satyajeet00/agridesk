"use client";

import { BrandMark } from "./brand";
import { NavLinks, SignOutButton } from "./nav-links";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useT } from "@/i18n";

export function Sidebar({ shopName, userName, role }: { shopName: string; userName: string; role: string }) {
  const t = useT();
  return (
    <aside className="hidden bg-sidebar md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col">
      <div className="flex items-center gap-3 border-b border-sidebar-border px-6 py-5">
        <BrandMark />
        <div className="min-w-0">
          <p className="text-lg leading-tight tracking-tight text-white"><span className="font-semibold">Agri</span><span className="font-extrabold text-sidebar-primary">Desk</span></p>
          <p className="truncate text-xs text-sidebar-muted" title={shopName}>{shopName}</p>
        </div>
      </div>
      <NavLinks />
      <div className="border-t border-sidebar-border p-3">
        <div className="flex items-center justify-between gap-2 px-3 pb-2">
          <p className="truncate text-xs text-sidebar-muted">
            {userName} · {role === "owner" ? t.common.owner : t.common.staff}
          </p>
          <LanguageSwitcher tone="dark" />
        </div>
        <SignOutButton />
      </div>
    </aside>
  );
}
