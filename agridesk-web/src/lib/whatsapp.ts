import { formatINR } from "./format";
import type { Bill } from "./api";
import { msgs } from "@/i18n";

function waNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const ten = digits.length > 10 ? digits.slice(-10) : digits;
  return `91${ten}`;
}

export function openWhatsApp(phone: string, message: string) {
  window.open(`https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
}

export function reminderMessage(farmerName: string, amount: number, shopName: string): string {
  return msgs().whatsapp.reminder(farmerName, formatINR(amount), shopName);
}

export function billMessage(bill: Bill, shopName: string): string {
  const w = msgs().whatsapp;
  const items = bill.items
    .map((i) => `• ${i.productName} × ${i.quantity} ${i.unit} = ${formatINR(i.total + i.gstAmount)}`)
    .join("\n");
  return [
    `*${shopName}*`,
    `${w.bill} ${bill.billNo} · ${new Date(bill.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}`,
    ``,
    items,
    ``,
    bill.gstAmount > 0 ? `GST: ${formatINR(bill.gstAmount)}` : "",
    `*${w.total}: ${formatINR(bill.totalAmount)}*`,
    `${w.paid}: ${formatINR(bill.paidAmount)}`,
    bill.creditAmount > 0 ? `*${w.credit}: ${formatINR(bill.creditAmount)}*` : "",
    ``,
    w.thanks,
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
}
