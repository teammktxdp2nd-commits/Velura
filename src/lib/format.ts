import { isMalaysiaOrder } from "./malaysia";

export function peso(n: number, symbol = "₱") {
  return `${symbol}${Math.round(n).toLocaleString("en-PH")}`;
}

export function discountPercent(price: number, compare: number) {
  if (!compare || compare <= price) return 0;
  return Math.round((1 - price / compare) * 100);
}

/** Normalize a PH mobile number to 09XXXXXXXXX. Returns null if invalid. */
export function normalizePhone(input: string): string | null {
  let d = (input || "").replace(/\D/g, "");
  if (d.startsWith("63")) d = "0" + d.slice(2);
  if (d.length === 10 && d.startsWith("9")) d = "0" + d;
  return /^09\d{9}$/.test(d) ? d : null;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function formatDateTime(d: Date | string | null | undefined) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-GB", {
    timeZone: "Asia/Manila",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function orderMoney(amount: number, code: string) {
  return isMalaysiaOrder(code) ? new Intl.NumberFormat("ms-MY", { style: "currency", currency: "MYR" }).format(amount / 100) : peso(amount);
}
