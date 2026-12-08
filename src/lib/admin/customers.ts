import "server-only";
import { and, desc, eq, ilike, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import { spGet } from "./orders";

export type CustomerFilters = { q: string; tag: string; bl: "" | "yes" | "no"; page: number };

export function parseCustomerFilters(sp: Record<string, string | string[] | undefined>): CustomerFilters {
  const bl = spGet(sp, "bl");
  return {
    q: spGet(sp, "q").trim().slice(0, 80),
    tag: spGet(sp, "tag").trim().slice(0, 40),
    bl: bl === "yes" || bl === "no" ? bl : "",
    page: Math.max(1, Math.min(10000, parseInt(spGet(sp, "page")) || 1)),
  };
}

export const CUSTOMER_PAGE_SIZE = 50;

const o = schema.orders;
const c = schema.customers;

/** Per-customer order stats (non-draft orders). */
const stats = db
  .select({
    customerId: o.customerId,
    orders: sql<number>`count(*) filter (where ${o.status} <> 'draft')::int`.as("orders_n"),
    delivered: sql<number>`count(*) filter (where ${o.status} = 'delivered')::int`.as("delivered_n"),
    returned: sql<number>`count(*) filter (where ${o.status} = 'returned')::int`.as("returned_n"),
    spent: sql<number>`coalesce(sum(${o.total}) filter (where ${o.status} in ('confirmed','packed','shipped','delivered')), 0)::int`.as("spent_n"),
    lastOrder: sql<Date | null>`max(${o.createdAt}) filter (where ${o.status} <> 'draft')`.as("last_order"),
  })
  .from(o)
  .groupBy(o.customerId)
  .as("s");

function where(f: CustomerFilters): SQL | undefined {
  const conds: SQL[] = [];
  if (f.q) {
    const like = `%${f.q.replace(/[%_]/g, "")}%`;
    const digits = f.q.replace(/\D/g, "").replace(/^63/, "").replace(/^0/, "");
    const parts: SQL[] = [ilike(c.name, like), ilike(c.email, like)];
    if (digits.length >= 4) parts.push(ilike(c.phone, `%${digits}%`));
    conds.push(or(...parts)!);
  }
  if (f.tag) conds.push(sql`${c.tags} @> ${JSON.stringify([f.tag])}::jsonb`);
  if (f.bl === "yes") conds.push(eq(c.blacklisted, true));
  if (f.bl === "no") conds.push(eq(c.blacklisted, false));
  return conds.length ? and(...conds) : undefined;
}

export async function listCustomers(f: CustomerFilters, opts: { all?: boolean } = {}) {
  const q = db
    .select({
      customer: c,
      orders: sql<number>`coalesce(${stats.orders}, 0)`,
      delivered: sql<number>`coalesce(${stats.delivered}, 0)`,
      returned: sql<number>`coalesce(${stats.returned}, 0)`,
      spent: sql<number>`coalesce(${stats.spent}, 0)`,
      lastOrder: stats.lastOrder,
    })
    .from(c)
    .leftJoin(stats, eq(stats.customerId, c.id))
    .where(where(f))
    .orderBy(sql`${stats.lastOrder} desc nulls last`, desc(c.createdAt));
  const rows = opts.all ? await q.limit(50000) : await q.limit(CUSTOMER_PAGE_SIZE).offset((f.page - 1) * CUSTOMER_PAGE_SIZE);
  return rows.map((r) => ({
    ...r.customer,
    orders: Number(r.orders),
    delivered: Number(r.delivered),
    returned: Number(r.returned),
    spent: Number(r.spent),
    lastOrder: r.lastOrder ? new Date(r.lastOrder) : null,
  }));
}

export async function countCustomers(f: CustomerFilters) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(c).where(where(f));
  return r?.n ?? 0;
}

export async function allCustomerTags() {
  const rows = await db.execute<{ tag: string }>(sql`select distinct jsonb_array_elements_text(${c.tags}) as tag from ${c} order by 1`);
  const list = Array.isArray(rows) ? rows : ((rows as unknown as { rows: { tag: string }[] }).rows ?? []);
  return list.map((r) => r.tag).filter(Boolean);
}
