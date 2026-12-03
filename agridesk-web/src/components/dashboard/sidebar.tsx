"use client";

import { BrandMark } from "./brand";
import { NavLinks, SignOutButton } from "./nav-links";

export function Sidebar({ shopName, userName, role }: { shopName: string; userName: string; role: string }) {
  return (
    <aside className="hidden bg-sidebar md:fixed md:inset-y-0 md:flex md:w-64 md:flex-col">
      <div className="flex items-center gap-3 border-b border-sidebar-border px-6 py-5">
        <BrandMark />
        <div className="min-w-0">
          <p className="text-base font-semibold tracking-tight text-sidebar-foreground">AgriDesk</p>
          <p className="truncate text-xs text-sidebar-muted" title={shopName}>{shopName}</p>
        </div>
      </div>
      <NavLinks />
      <div className="border-t border-sidebar-border p-3">
        <p className="truncate px-3 pb-2 text-xs text-sidebar-muted">
          {userName} · {role === "owner" ? "मालिक" : "स्टाफ"}
        </p>
        <SignOutButton />
      </div>
    </aside>
  );
}
