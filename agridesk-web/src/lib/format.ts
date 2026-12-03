const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2, minimumFractionDigits: 0 });
const IST = "Asia/Kolkata";

/** ₹1,23,456 or ₹1,234.50: paise only when present. */
export function formatINR(value: number | null | undefined): string {
  const n = Number(value ?? 0);
  const abs = Math.abs(n);
  const hasPaise = Math.round(abs * 100) % 100 !== 0;
  const s = hasPaise
    ? abs.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : inr.format(Math.round(abs));
  return `${n < 0 ? "-" : ""}₹${s}`;
}

/** Plain-text variant for PDFs (built-in PDF fonts have no ₹ glyph). */
export function formatRs(value: number | null | undefined): string {
  return formatINR(value).replace("₹", "Rs ");
}

export function formatQty(value: number): string {
  return Number(value).toLocaleString("en-IN", { maximumFractionDigits: 3 });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: IST });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: IST,
  });
}

export function daysUntil(iso: string): number {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000);
}

/** Round to paise the same way the server does (HALF_UP). */
export function roundPaise(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function initials(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve",
  "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function belowThousand(n: number): string {
  const h = Math.floor(n / 100), r = n % 100;
  const rest = r < 20 ? ONES[r] : `${TENS[Math.floor(r / 10)]}${r % 10 ? " " + ONES[r % 10] : ""}`;
  return [h ? `${ONES[h]} Hundred` : "", rest].filter(Boolean).join(" ");
}

/** "Rupees One Lakh Twenty Thousand Five Hundred and Fifty Paise Only" (Indian numbering). */
export function rupeesInWords(amount: number): string {
  const paise = Math.round(Math.abs(amount) * 100) % 100;
  let n = Math.floor(Math.round(Math.abs(amount) * 100) / 100);
  if (n === 0 && paise === 0) return "Rupees Zero Only";
  const parts: string[] = [];
  for (const [size, name] of [[10_000_000, "Crore"], [100_000, "Lakh"], [1000, "Thousand"]] as const) {
    const q = Math.floor(n / size);
    if (q) { parts.push(`${q >= 1000 ? rupeesInWords(q).replace(/^Rupees |\sOnly$/g, "") : belowThousand(q)} ${name}`); n %= size; }
  }
  if (n) parts.push(belowThousand(n));
  const rupees = parts.join(" ");
  const p = paise ? `${rupees ? " and " : ""}${belowThousand(paise)} Paise` : "";
  return `${rupees ? "Rupees " + rupees : ""}${p} Only`.trim();
}

const GST_STATES: Record<string, string> = {
  "01": "Jammu & Kashmir", "02": "Himachal Pradesh", "03": "Punjab", "04": "Chandigarh", "05": "Uttarakhand",
  "06": "Haryana", "07": "Delhi", "08": "Rajasthan", "09": "Uttar Pradesh", "10": "Bihar", "11": "Sikkim",
  "12": "Arunachal Pradesh", "13": "Nagaland", "14": "Manipur", "15": "Mizoram", "16": "Tripura", "17": "Meghalaya",
  "18": "Assam", "19": "West Bengal", "20": "Jharkhand", "21": "Odisha", "22": "Chhattisgarh", "23": "Madhya Pradesh",
  "24": "Gujarat", "26": "Dadra & Nagar Haveli and Daman & Diu", "27": "Maharashtra", "29": "Karnataka", "30": "Goa",
  "31": "Lakshadweep", "32": "Kerala", "33": "Tamil Nadu", "34": "Puducherry", "35": "Andaman & Nicobar Islands",
  "36": "Telangana", "37": "Andhra Pradesh", "38": "Ladakh",
};

/** "Maharashtra (27)" from a GSTIN's first two digits. */
export function stateFromGstin(gstin: string | null | undefined): string | null {
  if (!gstin) return null;
  const code = gstin.slice(0, 2);
  return GST_STATES[code] ? `${GST_STATES[code]} (${code})` : null;
}
