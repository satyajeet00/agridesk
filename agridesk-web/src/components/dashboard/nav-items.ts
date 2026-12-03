import { LayoutDashboard, Users, Package, Receipt, BookOpen, Settings } from "lucide-react";

/** `key` is the label in i18n/messages/common.ts (nav). */
export const navItems = [
  { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { href: "/dashboard/billing", key: "billing", icon: Receipt },
  { href: "/dashboard/farmers", key: "farmers", icon: Users },
  { href: "/dashboard/ledger", key: "ledger", icon: BookOpen },
  { href: "/dashboard/inventory", key: "inventory", icon: Package },
  { href: "/dashboard/settings", key: "settings", icon: Settings },
] as const;

export function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
}
