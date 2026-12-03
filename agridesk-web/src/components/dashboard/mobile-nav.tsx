"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { BrandMark } from "./brand";
import { NavLinks, SignOutButton } from "./nav-links";

export function MobileNav({ shopName }: { shopName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <header data-app-chrome className="sticky top-0 z-40 flex items-center justify-between border-b bg-card/95 px-4 py-3 shadow-sm backdrop-blur md:hidden">
      <div className="flex min-w-0 items-center gap-2">
        <BrandMark size="sm" />
        <div className="min-w-0">
          <p className="font-semibold leading-tight text-foreground">AgriDesk</p>
          <p className="truncate text-xs text-muted-foreground">{shopName}</p>
        </div>
      </div>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetTrigger aria-label="मेनू खोलें" className="rounded-md p-2.5 text-muted-foreground hover:bg-accent hover:text-foreground">
          <Menu className="h-5 w-5" />
        </SheetTrigger>
        <SheetContent side="left" className="flex w-72 flex-col border-none bg-sidebar p-0">
          <div className="border-b border-sidebar-border px-6 py-5">
            <SheetTitle className="text-lg font-semibold text-sidebar-foreground">AgriDesk</SheetTitle>
            <p className="truncate text-xs text-sidebar-muted">{shopName}</p>
          </div>
          <NavLinks onNavigate={() => setOpen(false)} />
          <div className="border-t border-sidebar-border p-3">
            <SignOutButton />
          </div>
        </SheetContent>
      </Sheet>
    </header>
  );
}
