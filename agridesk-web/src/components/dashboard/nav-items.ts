import { LayoutDashboard, Users, Package, Receipt, BookOpen, Settings } from "lucide-react";

/** `key` is the label in i18n/messages/common.ts (nav). Groups keep the menu short and scannable. */
export const navGroups = [
  {
    key: "groupShop",
    items: [
      { href: "/dashboard", key: "dashboard", icon: LayoutDashboard },
      { href: "/dashboard/billing", key: "billing", icon: Receipt },
      { href: "/dashboard/inventory", key: "inventory", icon: Package },
    ],
  },
  {
    key: "groupAccounts",
    items: [
      { href: "/dashboard/farmers", key: "farmers", icon: Users },
      { href: "/dashboard/ledger", key: "ledger", icon: BookOpen },
    ],
  },
] as const;

export const settingsItem = { href: "/dashboard/settings", key: "settings", icon: Settings } as const;

/** Every link, flat (used by tests and anything that needs the full list). */
export const navItems = [...navGroups.flatMap((g) => [...g.items] as { href: string; key: string }[]), settingsItem];

export function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
}
