/**
 * Client-safe order styling constants (src/lib/orders.ts is server-only).
 * Text labels live in the admin dictionary (./i18n.ts).
 */
import type { OrderStatus } from "@/db/schema";

export const STATUS_COLORS: Record<OrderStatus, string> = {
  draft: "bg-stone-100 text-stone-600",
  new: "bg-sky-100 text-sky-800",
  no_answer: "bg-amber-100 text-amber-800",
  confirmed: "bg-emerald-100 text-emerald-800",
  packed: "bg-indigo-100 text-indigo-800",
  shipped: "bg-violet-100 text-violet-800",
  delivered: "bg-green-200 text-green-900",
  returned: "bg-rose-100 text-rose-800",
  cancelled: "bg-stone-200 text-stone-700",
};

export const SOLD_STATUSES: OrderStatus[] = ["confirmed", "packed", "shipped", "delivered"];

/** Bar color used for each status in charts (hex, matches the badge hue). */
export const STATUS_BAR: Record<OrderStatus, string> = {
  draft: "#a8a29e",
  new: "#0284c7",
  no_answer: "#d97706",
  confirmed: "#059669",
  packed: "#4f46e5",
  shipped: "#7c3aed",
  delivered: "#15803d",
  returned: "#e11d48",
  cancelled: "#57534e",
};
