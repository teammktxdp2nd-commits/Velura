import "server-only";
import { and, gte, inArray, lt, notLike, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { ORDER_STATUSES } from "@/db/schema";
import { SOLD_STATUSES } from "@/lib/orders";
import type { AdminDict } from "./i18n";
import type { SessionUser } from "@/lib/auth";
import { scopeFor } from "./orders";
import { manilaDateStr, type ResolvedRange } from "./time";

import { MALAYSIA_ORDER_PATTERN } from "@/lib/malaysia";

const CONFIRMED_OR_LATER: OrderStatus[] = ["confirmed", "packed", "shipped", "delivered", "returned"];

export type DashboardData = Awaited<ReturnType<typeof getDashboard>>;

const pct = (a: number, b: number) => (b > 0 ? a / b : null);

export async function getDashboard(range: ResolvedRange, user: SessionUser, t: AdminDict) {
  const o = schema.orders;
  const scope = scopeFor(user);
  const inRange = and(gte(o.createdAt, range.start), lt(o.createdAt, range.end), scope, notLike(o.code, MALAYSIA_ORDER_PATTERN));

  const [rows, users, newCustomers] = await Promise.all([
    db
      .select({
        id: o.id,
        status: o.status,
        total: o.total,
        createdAt: o.createdAt,
        assignedTo: o.assignedTo,
        utmSource: o.utmSource,
        province: o.province,
      })
      .from(o)
      .where(inRange),
    db.select({ id: schema.users.id, name: schema.users.name, role: schema.users.role }).from(schema.users),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(schema.customers)
      .where(and(gte(schema.customers.createdAt, range.start), lt(schema.customers.createdAt, range.end))),
  ]);

  const real = rows.filter((r) => r.status !== "draft");
  const drafts = rows.length - real.length;
  const sold = real.filter((r) => SOLD_STATUSES.includes(r.status));
  const revenue = sold.reduce((s, r) => s + r.total, 0);
  const delivered = real.filter((r) => r.status === "delivered");
  const returned = real.filter((r) => r.status === "returned").length;
  const cancelled = real.filter((r) => r.status === "cancelled").length;
  const confirmedOrLater = real.filter((r) => CONFIRMED_OR_LATER.includes(r.status)).length;
  const processed = real.filter((r) => r.status !== "new" && r.status !== "no_answer").length;

  const kpi = {
    orders: real.length,
    revenue,
    deliveredRevenue: delivered.reduce((s, r) => s + r.total, 0),
    aov: sold.length ? Math.round(revenue / sold.length) : 0,
    confirmRate: pct(confirmedOrLater, processed),
    returnRate: pct(returned, delivered.length + returned),
    cancelRate: pct(cancelled, real.length),
    drafts,
    newCustomers: newCustomers[0]?.n ?? 0,
    pending: real.filter((r) => r.status === "new" || r.status === "no_answer").length,
  };

  // By day
  const dayMap = new Map(range.days.map((d) => [d, { day: d, orders: 0, revenue: 0 }]));
  for (const r of real) {
    const d = dayMap.get(manilaDateStr(r.createdAt));
    if (!d) continue;
    d.orders++;
    if (SOLD_STATUSES.includes(r.status)) d.revenue += r.total;
  }
  const byDay = [...dayMap.values()];

  // By status
  const byStatus = ORDER_STATUSES.map((s) => ({ status: s, n: rows.filter((r) => r.status === s).length }));

  // By sale staff
  const uMap = new Map(users.map((u) => [u.id, u]));
  const saleMap = new Map<number | null, { name: string; assigned: number; confirmed: number; processed: number; returned: number; revenue: number }>();
  for (const r of real) {
    const k = r.assignedTo;
    let s = saleMap.get(k);
    if (!s) {
      s = { name: k ? (uMap.get(k)?.name ?? `#${k}`) : t.common.unassigned, assigned: 0, confirmed: 0, processed: 0, returned: 0, revenue: 0 };
      saleMap.set(k, s);
    }
    s.assigned++;
    if (CONFIRMED_OR_LATER.includes(r.status)) s.confirmed++;
    if (r.status !== "new" && r.status !== "no_answer") s.processed++;
    if (r.status === "returned") s.returned++;
    if (SOLD_STATUSES.includes(r.status)) s.revenue += r.total;
  }
  const bySale = [...saleMap.values()]
    .map((s) => ({ ...s, confirmRate: pct(s.confirmed, s.processed) }))
    .sort((a, b) => b.assigned - a.assigned);

  // By traffic source
  const srcMap = new Map<string, { source: string; orders: number; sold: number; revenue: number }>();
  for (const r of real) {
    const k = r.utmSource.trim() || t.dash.direct;
    const s = srcMap.get(k) ?? { source: k, orders: 0, sold: 0, revenue: 0 };
    s.orders++;
    if (SOLD_STATUSES.includes(r.status)) {
      s.sold++;
      s.revenue += r.total;
    }
    srcMap.set(k, s);
  }
  const bySource = [...srcMap.values()].sort((a, b) => b.orders - a.orders);

  // By province
  const provMap = new Map<string, { province: string; orders: number; delivered: number; returned: number; revenue: number }>();
  for (const r of real) {
    const k = r.province.trim() || t.dash.unknown;
    const p = provMap.get(k) ?? { province: k, orders: 0, delivered: 0, returned: 0, revenue: 0 };
    p.orders++;
    if (r.status === "delivered") p.delivered++;
    if (r.status === "returned") p.returned++;
    if (SOLD_STATUSES.includes(r.status)) p.revenue += r.total;
    provMap.set(k, p);
  }
  const byProvince = [...provMap.values()]
    .map((p) => ({ ...p, returnRate: pct(p.returned, p.delivered + p.returned) }))
    .sort((a, b) => b.orders - a.orders)
    .slice(0, 20);

  // Items of sold orders
  const soldIds = sold.map((r) => r.id);
  const items = soldIds.length
    ? await db
        .select({
          productCode: schema.orderItems.productCode,
          productName: schema.orderItems.productName,
          color: schema.orderItems.color,
          size: schema.orderItems.size,
          qty: schema.orderItems.qty,
          unitPrice: schema.orderItems.unitPrice,
        })
        .from(schema.orderItems)
        .where(inArray(schema.orderItems.orderId, soldIds))
    : [];
  const prodMap = new Map<string, { code: string; name: string; qty: number; revenue: number }>();
  const sizeMap = new Map<string, number>();
  const colorMap = new Map<string, number>();
  for (const it of items) {
    const k = it.productCode || it.productName;
    const p = prodMap.get(k) ?? { code: it.productCode, name: it.productName, qty: 0, revenue: 0 };
    p.qty += it.qty;
    p.revenue += it.qty * it.unitPrice;
    prodMap.set(k, p);
    if (it.size) sizeMap.set(it.size, (sizeMap.get(it.size) ?? 0) + it.qty);
    if (it.color) colorMap.set(it.color, (colorMap.get(it.color) ?? 0) + it.qty);
  }
  const topProducts = [...prodMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 10);
  const bySize = [...sizeMap.entries()].map(([label, qty]) => ({ label, qty })).sort((a, b) => b.qty - a.qty);
  const byColor = [...colorMap.entries()].map(([label, qty]) => ({ label, qty })).sort((a, b) => b.qty - a.qty);

  return { kpi, byDay, byStatus, bySale, bySource, byProvince, topProducts, bySize, byColor };
}
