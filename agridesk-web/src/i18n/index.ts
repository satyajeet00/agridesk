"use client";

import { useSyncExternalStore } from "react";
import { DICTS, type Messages } from "./dict";

export type Lang = "hi" | "en" | "mr";
export type { Messages };

export const LANGS: { value: Lang; label: string; short: string }[] = [
  { value: "hi", label: "हिंदी", short: "हि" },
  { value: "mr", label: "मराठी", short: "म" },
  { value: "en", label: "English", short: "EN" },
];

const KEY = "agridesk.lang";
const listeners = new Set<() => void>();

export function isLang(v: unknown): v is Lang {
  return v === "hi" || v === "en" || v === "mr";
}

function stored(): Lang | null {
  try {
    const v = localStorage.getItem(KEY);
    return isLang(v) ? v : null;
  } catch {
    return null;
  }
}

/** True once this device has a language choice (from the switcher or a past login). */
export function hasStoredLang(): boolean {
  return stored() !== null;
}

export function setLang(lang: Lang) {
  try { localStorage.setItem(KEY, lang); } catch { /* private mode: still switch for this tab */ }
  if (typeof document !== "undefined") document.documentElement.lang = lang;
  listeners.forEach((f) => f());
}

function subscribe(f: () => void) {
  listeners.add(f);
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) f(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(f); window.removeEventListener("storage", onStorage); };
}

/** Current language; re-renders on change. Server render and first paint use Hindi. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, () => stored() ?? "hi", () => "hi" as Lang);
}

/** The message dictionary for the current language (hook). */
export function useT(): Messages {
  return DICTS[useLang()];
}

/** Same dictionary for plain functions (toasts, WhatsApp text, error mapping). */
export function msgs(): Messages {
  return DICTS[currentLang()];
}

export function currentLang(): Lang {
  return typeof window === "undefined" ? "hi" : (stored() ?? "hi");
}
