import "server-only";
import { and, asc, eq, ilike, inArray, or, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { attachItems, colorNameMap } from "./orders";

export const WAREHOUSE_TABS = ["confirmed", "packed", "shipped"] as const;
export type WarehouseTab = (typeof WAREHOUSE_TABS)[number];

/** Orders for the warehouse, with items and resolved color names. */
export async function warehouseOrders(opts: { status?: WarehouseTab; ids?: number[]; q?: string }) {
  const conds: SQL[] = [];
  if (opts.ids?.length) conds.push(inArray(schema.orders.id, opts.ids), inArray(schema.orders.status, [...WAREHOUSE_TABS, "delivered", "returned"]));
  else conds.push(eq(schema.orders.status, opts.status ?? "confirmed"));
  if (opts.q) {
    const like = `%${opts.q.replace(/[%_]/g, "")}%`;
    conds.push(or(ilike(schema.orders.code, like), ilike(schema.orders.name, like), ilike(schema.orders.phone, like), ilike(schema.orders.trackingCode, like))!);
  }
  const order = opts.status === "shipped" ? asc(schema.orders.shippedAt) : asc(schema.orders.confirmedAt);
  const rows = await db
    .select()
    .from(schema.orders)
    .where(and(...conds))
    .orderBy(order, asc(schema.orders.id))
    .limit(2000);
  const [withItems, colors] = await Promise.all([attachItems(rows), colorNameMap()]);
  return withItems.map((o) => ({
    ...o,
    fullAddress: [o.address, o.barangay, o.city, o.province].filter(Boolean).join(", "),
    codAmount: o.paymentMethod === "cod" && !o.paid ? o.total : 0,
    gifts: [...new Set(o.items.map((i) => i.gift).filter(Boolean))],
    lines: o.items.map((i) => ({ ...i, colorName: colors.get(i.color) ?? i.color })),
  }));
}

export function parseIds(s: string | undefined | null) {
  return [
    ...new Set(
      (s ?? "")
        .split(",")
        .map((x) => Number(x))
        .filter((n) => Number.isInteger(n) && n > 0),
    ),
  ].slice(0, 1000);
}
