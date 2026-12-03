import { currentLang, msgs } from "@/i18n";
import { DICTS } from "@/i18n/dict";

/** Product categories and units accepted by the API (ProductRequest). Labels come from i18n. */
export const CATEGORY_VALUES = ["fertilizer", "pesticide", "seed", "other"] as const;
export const UNIT_VALUES = ["kg", "litre", "packet", "bottle", "bag", "piece", "roll"] as const;

/** "खाद / Fertilizer" in Hindi and Marathi (dealers know both words), plain "Fertilizer" in English. */
export function categoryLabels(): Record<string, string> {
  const local = msgs().categories as Record<string, string>;
  const en = DICTS.en.categories as Record<string, string>;
  return Object.fromEntries(CATEGORY_VALUES.map((v) => [v, currentLang() === "en" ? en[v] : `${local[v]} / ${en[v]}`]));
}

/** Short local name for badges ("खाद", "खत", "Fertilizer"). */
export function categoryName(value: string): string {
  return (msgs().categories as Record<string, string>)[value] ?? value;
}

export function unitLabels(): Record<string, string> {
  return msgs().units;
}

/** GST slabs used for agri inputs (most fertilisers 5%, pesticides 18%, seeds 0%). */
export const GST_SLABS = [0, 5, 12, 18, 28];
