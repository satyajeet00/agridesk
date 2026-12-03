import { LayoutDashboard, Users, Package, Receipt, BookOpen, Settings } from "lucide-react";

export const navItems = [
  { href: "/dashboard", labelHi: "डैशबोर्ड", labelEn: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/billing", labelHi: "बिलिंग", labelEn: "Billing", icon: Receipt },
  { href: "/dashboard/farmers", labelHi: "किसान", labelEn: "Farmers", icon: Users },
  { href: "/dashboard/ledger", labelHi: "उधारी खाता", labelEn: "Credit Ledger", icon: BookOpen },
  { href: "/dashboard/inventory", labelHi: "स्टॉक", labelEn: "Inventory", icon: Package },
  { href: "/dashboard/settings", labelHi: "सेटिंग्स", labelEn: "Settings", icon: Settings },
];

export function isActive(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === "/dashboard" : pathname.startsWith(href);
}
