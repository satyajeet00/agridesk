"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BrandMark } from "./brand";
import { SidebarBody } from "./nav-links";
import { useDealer } from "@/lib/dealer-context";
import { LanguageSwitcher } from "@/components/language-switcher";
import { useT } from "@/i18n";

export function MobileNav({ shopName }: { shopName: string }) {
  const [open, setOpen] = useState(false);
  const t = useT();
  const { session } = useDealer();
  return (
    <header data-app-chrome className="sticky top-0 z-40 flex items-center justify-between border-b bg-card/95 px-4 py-3 shadow-sm backdrop-blur md:hidden">
      <div className="flex min-w-0 items-center gap-2">
        <BrandMark size="sm" />
        <div className="min-w-0">
          <p className="leading-tight tracking-tight text-foreground"><span className="font-semibold">Beej</span><span className="font-extrabold text-primary">aank</span></p>
          <p className="truncate text-xs text-muted-foreground">{shopName}</p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
      <LanguageSwitcher />
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger aria-label={t.nav.openMenu} className="rounded-md p-2.5 text-muted-foreground hover:bg-accent hover:text-foreground">
          <Menu className="h-5 w-5" />
        </SheetTrigger>
        <SheetContent side="left" className="w-80 max-w-[88vw] border-none bg-sidebar p-0">
          <SheetTitle className="sr-only">Beejaank · बीजांक</SheetTitle>
          <SidebarBody shopName={shopName} userName={session.name} role={session.role} onNavigate={() => setOpen(false)} />
        </SheetContent>
      </Sheet>
      </div>
    </header>
  );
}
