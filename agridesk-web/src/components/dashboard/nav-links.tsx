"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { clearSession } from "@/lib/session";
import { useDealer } from "@/lib/dealer-context";
import { navItems, isActive } from "./nav-items";

export function signOut() {
  clearSession();
  window.location.replace("/login"); // full reload drops all in-memory data
}

export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { dealer, session } = useDealer();
  const en = (dealer?.language ?? session.language) === "en";
  return (
    <nav aria-label="मुख्य मेनू" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
      {navItems.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-sidebar-ring",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-muted hover:bg-white/5 hover:text-sidebar-foreground"
            )}
          >
            <item.icon className="h-[18px] w-[18px]" aria-hidden />
            <span lang={en ? "en" : "hi"}>{en ? item.labelEn : item.labelHi}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function SignOutButton() {
  return (
    <button
      onClick={signOut}
      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-sidebar-muted outline-none transition-colors hover:bg-white/5 hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring"
    >
      <LogOut className="h-[18px] w-[18px]" aria-hidden />
      लॉग आउट
    </button>
  );
}
