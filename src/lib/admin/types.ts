/** Result returned by admin server actions to client forms. */
export type ActionState = { ok: boolean; message: string; ts: number; data?: unknown } | null;

export function ok(message: string, data?: unknown): ActionState {
  return { ok: true, message, ts: Date.now(), data };
}

export function fail(message: string): ActionState {
  return { ok: false, message, ts: Date.now() };
}

/** Stored carrier values; "Other" is shown translated (dict.carrierOther). */
export const CARRIERS = ["J&T", "Ninja Van", "Flash", "LBC", "Shopee Xpress", "Other"] as const;

/** Cancel reason keys; labels in dict.cancelReasons. */
export const CANCEL_REASONS = ["not_ordered", "changed_mind", "duplicate", "wrong_info", "other"] as const;
export type CancelReason = (typeof CANCEL_REASONS)[number];

export const PAYMENT_METHODS = ["cod", "gcash", "bank"] as const;
export const COUPON_TYPES = ["percent", "fixed", "freeship"] as const;

/** Order tabs in the sale workspace (in display order). */
export const ORDER_TABS = [
  "new",
  "no_answer",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
  "draft",
  "all",
] as const;
export type OrderTab = (typeof ORDER_TABS)[number];
