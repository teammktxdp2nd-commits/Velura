"use server";

import { revalidatePath } from "next/cache";
import { inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { changeStatus } from "@/lib/orders";
import { CARRIERS, fail, ok, type ActionState } from "@/lib/admin/types";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";

const idsSchema = z.array(z.number().int().positive()).min(1).max(500);

/** Allowed warehouse moves: target status ← current statuses. */
const ALLOWED: Partial<Record<OrderStatus, OrderStatus[]>> = {
  packed: ["confirmed"],
  shipped: ["confirmed", "packed"],
  delivered: ["shipped"],
  returned: ["shipped", "delivered"],
  confirmed: ["packed"],
};

export async function warehouseMove(ids: number[], status: OrderStatus): Promise<ActionState> {
  const user = await requireUser("warehouse");
  const t = await getAdminT();
  const parsed = idsSchema.safeParse(ids);
  if (!parsed.success) return fail(t.orders.noneSelected);
  const from = ALLOWED[status];
  if (!from || status === "shipped") return fail(t.wh.invalidMove);
  const rows = await db.select().from(schema.orders).where(inArray(schema.orders.id, parsed.data));
  let n = 0;
  for (const o of rows) {
    if (!from.includes(o.status)) continue;
    await changeStatus(o.id, status, user, status === "confirmed" ? { note: t.wh.backLog } : {});
    n++;
  }
  revalidatePath("/admin", "layout");
  if (!n) return fail(t.wh.nothingToMove);
  return ok(fmt(t.orders.movedN, { n, s: t.status[status] }));
}

const shipSchema = z.object({
  ids: idsSchema,
  carrier: z.enum(CARRIERS),
  trackingCode: z.string().trim().max(80),
});

export async function warehouseShip(ids: number[], carrier: string, trackingCode: string): Promise<ActionState> {
  const user = await requireUser("warehouse");
  const t = await getAdminT();
  const parsed = shipSchema.safeParse({ ids, carrier, trackingCode });
  if (!parsed.success) return fail(t.wh.pickCarrier);
  const d = parsed.data;
  if (d.ids.length > 1 && d.trackingCode) return fail(t.wh.trackingSingleOnly);
  const label = d.carrier === "Other" ? t.carrierOther : d.carrier;
  const rows = await db.select().from(schema.orders).where(inArray(schema.orders.id, d.ids));
  let n = 0;
  for (const o of rows) {
    if (!ALLOWED.shipped!.includes(o.status)) continue;
    await changeStatus(o.id, "shipped", user, {
      carrier: d.carrier,
      trackingCode: d.ids.length === 1 ? d.trackingCode : o.trackingCode,
      note: `${label}${d.trackingCode ? ` · ${d.trackingCode}` : ""}`,
    });
    n++;
  }
  revalidatePath("/admin", "layout");
  if (!n) return fail(t.wh.nothingToShip);
  return ok(fmt(t.wh.shippedN, { n, c: label }));
}
