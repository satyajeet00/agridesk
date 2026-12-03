/** Product categories and units accepted by the API (ProductRequest). */
export const CATEGORIES = [
  { value: "fertilizer", hi: "खाद", en: "Fertilizer" },
  { value: "pesticide", hi: "कीटनाशक", en: "Pesticide" },
  { value: "seed", hi: "बीज", en: "Seed" },
  { value: "other", hi: "अन्य", en: "Other" },
] as const;

export const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.value, `${c.hi} / ${c.en}`])
);

export function categoryHi(value: string): string {
  return CATEGORIES.find((c) => c.value === value)?.hi ?? value;
}

export const UNITS: Record<string, string> = {
  kg: "kg",
  litre: "litre",
  packet: "packet",
  bottle: "bottle",
  bag: "bag / बोरी",
  piece: "piece",
};

/** GST slabs used for agri inputs (most fertilisers 5%, pesticides 18%, seeds 0%). */
export const GST_SLABS = [0, 5, 12, 18, 28];
