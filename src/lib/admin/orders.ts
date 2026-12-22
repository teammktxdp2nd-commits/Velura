import "server-only";
import { and, desc, eq, gte, ilike, inArray, isNull, lt, ne, notLike, like, or, sql, type SQL } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Order, OrderItem, OrderStatus } from "@/db/schema";
import { ORDER_STATUSES } from "@/db/schema";
import type { SessionUser } from "@/lib/auth";
import { addDays, isDateStr, manilaStart } from "./time";
import { ORDER_TABS, type OrderTab } from "./types";

import { MALAYSIA_ORDER_PATTERN } from "@/lib/malaysia";

const o = schema.orders;

export type OrderFilters = {
  tab: OrderTab;
  market: "my" | "ph";
  q: string;
  from: string;
  to: string;
  /** user id, "none" for unassigned, "" for all */
  sale: string;
  flag: string;
  page: number;
};

type SP = Record<string, string | string[] | undefined>;

export function spGet(sp: SP, k: string) {
  const v = sp[k];
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

export function parseOrderFilters(sp: SP): OrderFilters {
  const g = (k: string) => spGet(sp, k);
  const tab = (ORDER_TABS as readonly string[]).includes(g("tab")) ? (g("tab") as OrderTab) : "new";
  return {
    tab,
    market: g("market") === "my" ? "my" : "ph",
    q: g("q").trim().slice(0, 80),
    from: isDateStr(g("from")) ? g("from") : "",
    to: isDateStr(g("to")) ? g("to") : "",
    sale: /^(\d+|none)$/.test(g("sale")) ? g("sale") : "",
    flag: /^[a-z_]{1,30}$/.test(g("flag")) ? g("flag") : "",
    page: Math.max(1, Math.min(10000, parseInt(g("page")) || 1)),
  };
}

/** Sales see only their own orders plus unassigned ones. */
export function scopeFor(user: SessionUser): SQL | undefined {
  if (user.role === "sale") return or(eq(o.assignedTo, user.id), isNull(o.assignedTo));
  return undefined;
}

export function canSeeOrder(user: SessionUser, order: Pick<Order, "assignedTo">) {
  if (user.role === "sale") return order.assignedTo === null || order.assignedTo === user.id;
  return true;
}

function baseConditions(f: OrderFilters, user: SessionUser): SQL[] {
  const conds: SQL[] = [f.market === "my" ? like(o.code, MALAYSIA_ORDER_PATTERN) : notLike(o.code, MALAYSIA_ORDER_PATTERN)];
  const scope = scopeFor(user);
  if (scope) conds.push(scope);
  if (f.q) {
    const like = `%${f.q.replace(/[%_]/g, "")}%`;
    const digits = f.q.replace(/\D/g, "");
    const parts: SQL[] = [ilike(o.code, like), ilike(o.name, like)];
    if (digits.length >= 4) parts.push(ilike(o.phone, `%${digits.replace(/^63/, "").replace(/^0/, "")}%`));
    conds.push(or(...parts)!);
  }
  if (f.from) conds.push(gte(o.createdAt, manilaStart(f.from)));
  if (f.to) conds.push(lt(o.createdAt, manilaStart(addDays(f.to, 1))));
  if (f.sale === "none") conds.push(isNull(o.assignedTo));
  else if (f.sale) conds.push(eq(o.assignedTo, Number(f.sale)));
  if (f.flag) conds.push(sql`${o.flags} @> ${JSON.stringify([f.flag])}::jsonb`);
  return conds;
}

export function orderWhere(f: OrderFilters, user: SessionUser): SQL | undefined {
  const conds = baseConditions(f, user);
  if (f.tab === "all") conds.push(ne(o.status, "draft"));
  else conds.push(eq(o.status, f.tab));
  return and(...conds);
}

export async function statusCounts(f: OrderFilters, user: SessionUser) {
  const conds = baseConditions(f, user);
  const rows = await db
    .select({ status: o.status, n: sql<number>`count(*)::int` })
    .from(o)
    .where(conds.length ? and(...conds) : undefined)
    .groupBy(o.status);
  const counts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus | "all", number>;
  counts.all = 0;
  for (const r of rows) {
    counts[r.status] = r.n;
    if (r.status !== "draft") counts.all += r.n;
  }
  return counts;
}

export const PAGE_SIZE = 50;

export type OrderRow = Order & { items: OrderItem[]; assignedName: string };

export async function attachItems(rows: Order[]): Promise<OrderRow[]> {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id);
  const [items, users] = await Promise.all([
    db.select().from(schema.orderItems).where(inArray(schema.orderItems.orderId, ids)).orderBy(schema.orderItems.id),
    db.select({ id: schema.users.id, name: schema.users.name }).from(schema.users),
  ]);
  const uMap = new Map(users.map((u) => [u.id, u.name]));
  const byOrder = new Map<number, OrderItem[]>();
  for (const it of items) {
    const list = byOrder.get(it.orderId) ?? [];
    list.push(it);
    byOrder.set(it.orderId, list);
  }
  return rows.map((r) => ({ ...r, items: byOrder.get(r.id) ?? [], assignedName: r.assignedTo ? (uMap.get(r.assignedTo) ?? "") : "" }));
}

export async function listOrders(f: OrderFilters, user: SessionUser, opts: { all?: boolean; ids?: number[] } = {}) {
  let where = orderWhere(f, user);
  if (opts.ids?.length) {
    const scope = scopeFor(user);
    const market = f.market === "my" ? like(o.code, MALAYSIA_ORDER_PATTERN) : notLike(o.code, MALAYSIA_ORDER_PATTERN);
    where = and(inArray(o.id, opts.ids), scope, market);
  }
  const q = db.select().from(o).where(where).orderBy(desc(o.createdAt));
  const rows = opts.all ? await q.limit(20000) : await q.limit(PAGE_SIZE).offset((f.page - 1) * PAGE_SIZE);
  return attachItems(rows);
}

export async function countOrders(f: OrderFilters, user: SessionUser) {
  const [r] = await db.select({ n: sql<number>`count(*)::int` }).from(o).where(orderWhere(f, user));
  return r?.n ?? 0;
}

type SummaryItem = Pick<OrderItem, "productCode" | "productName" | "color" | "size" | "qty">;

/** "AL62 Black L ×2, AL23 Nude XL ×1" */
export function itemsSummary(items: SummaryItem[], colorNames?: Map<string, string>) {
  return items
    .map((it) => {
      const color = colorNames?.get(it.color) ?? it.color;
      return `${it.productCode || it.productName} ${color} ${it.size}`.replace(/\s+/g, " ").trim() + ` ×${it.qty}`;
    })
    .join(", ");
}

/** Display names for color keys (English name from the colors table). */
export async function colorNameMap() {
  const rows = await db.select().from(schema.colors);
  return new Map(rows.map((c) => [c.key, c.name.en || c.key]));
}

/** Users that can take orders (sale, cs, admin). */
export async function saleUsers() {
  return db
    .select({ id: schema.users.id, name: schema.users.name, role: schema.users.role, active: schema.users.active })
    .from(schema.users)
    .where(inArray(schema.users.role, ["sale", "admin", "cs"]))
    .orderBy(schema.users.name);
}

export async function pendingCount(user: SessionUser) {
  const scope = scopeFor(user);
  const cond = inArray(o.status, ["new", "no_answer"]);
  const [r] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(o)
    .where(scope ? and(cond, scope) : cond);
  return r?.n ?? 0;
}

/** Statuses where stock has already been taken out for the order (mirrors changeStatus). */
export const RESERVED_STATUSES: OrderStatus[] = ["confirmed", "packed", "shipped", "delivered", "returned"];

/** Adjust stock for a variant (used when editing items of an order whose stock is already reserved). */
export async function moveStock(variantId: number, delta: number) {
  if (!delta) return;
  await db
    .update(schema.variants)
    .set({ stock: sql`greatest(0, ${schema.variants.stock} + ${delta})` })
    .where(eq(schema.variants.id, variantId));
}

/** Products + variants for item pickers (manual order, order edit). */
export async function variantCatalog() {
  const [prods, vars, cols] = await Promise.all([
    db.select().from(schema.products).orderBy(schema.products.sort, schema.products.code),
    db.select().from(schema.variants).orderBy(schema.variants.sort, schema.variants.id),
    db.select().from(schema.colors),
  ]);
  const cMap = new Map(cols.map((c) => [c.key, c.name.en || c.key]));
  return prods.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name.en || p.code,
    price: p.price,
    active: p.active,
    variants: vars
      .filter((v) => v.productId === p.id)
      .map((v) => ({
        id: v.id,
        sku: v.sku,
        color: v.color,
        colorName: cMap.get(v.color) ?? v.color,
        size: v.size,
        stock: v.stock,
        active: v.active,
      })),
  }));
}
export type VariantCatalog = Awaited<ReturnType<typeof variantCatalog>>;
