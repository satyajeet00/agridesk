import { formatINR } from "./format";
import type { Bill } from "./api";

function waNumber(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const ten = digits.length > 10 ? digits.slice(-10) : digits;
  return `91${ten}`;
}

export function openWhatsApp(phone: string, message: string) {
  window.open(`https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
}

export function reminderMessage(farmerName: string, amount: number, shopName: string): string {
  return [
    `नमस्ते ${farmerName} जी,`,
    ``,
    `${shopName} में आपके खाते में ${formatINR(amount)} बाकी हैं।`,
    `सुविधा अनुसार जल्द भुगतान कर दें।`,
    ``,
    `धन्यवाद,`,
    shopName,
  ].join("\n");
}

export function billMessage(bill: Bill, shopName: string): string {
  const items = bill.items
    .map((i) => `• ${i.productName} × ${i.quantity} ${i.unit} = ${formatINR(i.total + i.gstAmount)}`)
    .join("\n");
  return [
    `*${shopName}*`,
    `बिल ${bill.billNo} · ${new Date(bill.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}`,
    ``,
    items,
    ``,
    bill.gstAmount > 0 ? `GST: ${formatINR(bill.gstAmount)}` : "",
    `*कुल: ${formatINR(bill.totalAmount)}*`,
    `भुगतान: ${formatINR(bill.paidAmount)}`,
    bill.creditAmount > 0 ? `*उधारी: ${formatINR(bill.creditAmount)}*` : "",
    ``,
    `धन्यवाद 🙏`,
  ].filter((l, i, a) => l !== "" || a[i - 1] !== "").join("\n");
}
