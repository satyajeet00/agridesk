"use client";

import { SidebarBody } from "./nav-links";

export function Sidebar({ shopName, userName, role }: { shopName: string; userName: string; role: string }) {
  return (
    <aside className="hidden md:fixed md:inset-y-0 md:flex md:w-72 md:flex-col">
      <SidebarBody shopName={shopName} userName={userName} role={role} />
    </aside>
  );
}
