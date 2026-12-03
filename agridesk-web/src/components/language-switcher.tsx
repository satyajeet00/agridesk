"use client";

import { cn } from "@/lib/utils";
import { LANGS, setLang, useLang, type Lang } from "@/i18n";

/** हि · म · EN segmented switch. `onChange` lets the dashboard also save the choice to the shop profile. */
export function LanguageSwitcher({
  tone = "light", onChange, className,
}: { tone?: "light" | "dark"; onChange?: (lang: Lang) => void; className?: string }) {
  const lang = useLang();
  return (
    <div role="group" aria-label="भाषा / Language" className={cn(
      "inline-flex shrink-0 rounded-lg p-0.5",
      tone === "dark" ? "bg-white/10" : "bg-muted",
      className
    )}>
      {LANGS.map((l) => {
        const active = l.value === lang;
        return (
          <button
            key={l.value}
            type="button"
            lang={l.value}
            aria-pressed={active}
            title={l.label}
            onClick={() => { if (!active) { setLang(l.value); onChange?.(l.value); } }}
            className={cn(
              "h-8 min-w-9 rounded-md px-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2",
              tone === "dark"
                ? active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-muted hover:text-sidebar-foreground focus-visible:ring-sidebar-ring"
                : active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground focus-visible:ring-ring/50"
            )}
          >
            <span className="sr-only">{l.label}</span>
            <span aria-hidden>{l.short}</span>
          </button>
        );
      })}
    </div>
  );
}
