import "server-only";
import { and, eq, gte, inArray, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { quoteCart } from "./pricing";
import { getSettings } from "./settings";
import { normalizePhone } from "./format";
import type { Lang } from "./i18n/dict";
import type { CartLine } from "./cart-types";

export const STATUS_LABELS_VI: Record<OrderStatus, string> = {
  draft: "Đơn bỏ dở",
  new: "Mới",
  no_answer: "Không nghe máy",
  confirmed: "Đã xác nhận",
  packed: "Đã đóng gói",
  shipped: "Đang giao",
  delivered: "Giao thành công",
  returned: "Hoàn hàng",
  cancelled: "Đã hủy",
};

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

/** Statuses that count as a real sale (revenue). */
export const SOLD_STATUSES: OrderStatus[] = ["confirmed", "packed", "shipped", "delivered"];

export const checkoutSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(10).max(20),
  email: z.string().trim().max(120).optional().or(z.literal("")),
  province: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  barangay: z.string().trim().min(1).max(80),
  address: z.string().trim().min(3).max(250),
  note: z.string().trim().max(500).optional().or(z.literal("")),
  paymentMethod: z.enum(["cod", "gcash", "bank"]),
  discreet: z.boolean().optional(),
  coupon: z.string().trim().max(40).optional().or(z.literal("")),
  lang: z.enum(["en", "tl"]),
  lines: z
    .array(
      z.object({
        key: z.string().max(60),
        productId: z.number().int(),
        offerId: z.number().int().nullable(),
        variantIds: z.array(z.number().int()).min(1).max(50),
        count: z.number().int().min(1).max(20),
      }),
    )
    .min(1)
    .max(30),
  utm: z
    .object({
      source: z.string().max(100).optional(),
      medium: z.string().max(100).optional(),
      campaign: z.string().max(150).optional(),
      referrer: z.string().max(300).optional(),
    })
    .optional(),
  draftCode: z.string().max(30).optional(),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;

export function randomCode() {
  const now = new Date(Date.now() + 8 * 3600_000); // Manila date
  const ymd = now.toISOString().slice(2, 10).replace(/-/g, "");
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `VL${ymd}${rand}`;
}

export async function addLog(orderId: number, action: string, note = "", user?: { id: number; name: string } | null) {
  await db.insert(schema.orderLogs).values({
    orderId,
    action,
    note,
    userId: user?.id ?? null,
    userName: user?.name ?? "Hệ thống",
  });
}

async function pickSaleUser(): Promise<number | null> {
  const sales = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(and(eq(schema.users.role, "sale"), eq(schema.users.active, true)))
    .orderBy(schema.users.id);
  if (!sales.length) return null;
  // Fewest open orders gets the next one
  const counts = await db
    .select({ uid: schema.orders.assignedTo, n: sql<number>`count(*)::int` })
    .from(schema.orders)
    .where(and(inArray(schema.orders.status, ["new", "no_answer"]), inArray(schema.orders.assignedTo, sales.map((s) => s.id))))
    .groupBy(schema.orders.assignedTo);
  const m = new Map(counts.map((c) => [c.uid, c.n]));
  return sales.map((s) => s.id).sort((a, b) => (m.get(a) ?? 0) - (m.get(b) ?? 0))[0];
}

export async function upsertCustomer(data: {
  phone: string;
  name: string;
  email?: string | null;
  province?: string;
  city?: string;
  barangay?: string;
  address?: string;
}) {
  const [existing] = await db.select().from(schema.customers).where(eq(schema.customers.phone, data.phone)).limit(1);
  if (existing) {
    await db
      .update(schema.customers)
      .set({
        name: data.name || existing.name,
        email: data.email || existing.email,
        province: data.province || existing.province,
        city: data.city || existing.city,
        barangay: data.barangay || existing.barangay,
        address: data.address || existing.address,
        updatedAt: new Date(),
      })
      .where(eq(schema.customers.id, existing.id));
    return existing;
  }
  const [c] = await db
    .insert(schema.customers)
    .values({
      phone: data.phone,
      name: data.name,
      email: data.email || null,
      province: data.province,
      city: data.city,
      barangay: data.barangay,
      address: data.address,
    })
    .returning();
  return c;
}

/** Risk flags shown to the sale team. */
export async function computeFlags(phone: string, customerId: number, windowHours: number) {
  const flags: string[] = [];
  const since = new Date(Date.now() - windowHours * 3600_000);
  const recent = await db
    .select({ id: schema.orders.id })
    .from(schema.orders)
    .where(and(eq(schema.orders.phone, phone), gte(schema.orders.createdAt, since), ne(schema.orders.status, "draft")))
    .limit(1);
  if (recent.length) flags.push("duplicate");
  const [c] = await db.select().from(schema.customers).where(eq(schema.customers.id, customerId)).limit(1);
  if (c?.blacklisted) flags.push("blacklist");
  const hist = await db
    .select({ status: schema.orders.status, n: sql<number>`count(*)::int` })
    .from(schema.orders)
    .where(eq(schema.orders.customerId, customerId))
    .groupBy(schema.orders.status);
  const returned = hist.find((h) => h.status === "returned")?.n ?? 0;
  const delivered = hist.find((h) => h.status === "delivered")?.n ?? 0;
  if (returned > 0 && returned >= delivered) flags.push("high_return");
  if (delivered > 0) flags.push("returning_customer");
  return flags;
}

export const FLAG_LABELS: Record<string, string> = {
  duplicate: "Đơn trùng SĐT",
  blacklist: "Khách bị chặn",
  high_return: "Hay hoàn hàng",
  returning_customer: "Khách cũ",
};

export async function createOrder(input: CheckoutInput, meta: { ip: string }) {
  const phone = normalizePhone(input.phone);
  if (!phone) return { ok: false as const, error: "phone" };
  const settings = await getSettings();
  const lang = input.lang as Lang;
  const quote = await quoteCart(input.lines as CartLine[], lang, input.coupon || null);
  if (!quote.valid) return { ok: false as const, error: "cart", quote };
  if (!settings.codEnabled && input.paymentMethod === "cod") return { ok: false as const, error: "payment" };

  const customer = await upsertCustomer({
    phone,
    name: input.name,
    email: input.email || null,
    province: input.province,
    city: input.city,
    barangay: input.barangay,
    address: input.address,
  });
  const flags = await computeFlags(phone, customer.id, settings.duplicateWindowHours);
  const assignedTo = settings.autoAssign ? await pickSaleUser() : null;

  // Remove a matching abandoned-checkout draft
  if (input.draftCode) {
    await db.delete(schema.orders).where(and(eq(schema.orders.code, input.draftCode), eq(schema.orders.status, "draft")));
  }

  let order: typeof schema.orders.$inferSelect | undefined;
  for (let attempt = 0; attempt < 5 && !order; attempt++) {
    try {
      [order] = await db
        .insert(schema.orders)
        .values({
          code: randomCode(),
          customerId: customer.id,
          status: "new",
          name: input.name,
          phone,
          email: input.email || null,
          province: input.province,
          city: input.city,
          barangay: input.barangay,
          address: input.address,
          customerNote: input.note || "",
          subtotal: quote.subtotal,
          discount: quote.discount,
          shippingFee: quote.shippingFee,
          total: quote.total,
          paymentMethod: input.paymentMethod,
          couponCode: quote.coupon?.valid ? quote.coupon.code : null,
          discreetPackaging: !!input.discreet,
          lang,
          assignedTo,
          flags,
          utmSource: input.utm?.source || "",
          utmMedium: input.utm?.medium || "",
          utmCampaign: input.utm?.campaign || "",
          referrer: input.utm?.referrer || "",
          ip: meta.ip,
        })
        .returning();
    } catch (e) {
      if (attempt === 4) throw e;
    }
  }
  if (!order) throw new Error("Could not create order");

  const items: (typeof schema.orderItems.$inferInsert)[] = [];
  for (const line of quote.lines) {
    const n = line.pieces.length;
    const base = Math.floor(line.unitPrice / n);
    const rest = line.unitPrice - base * n;
    for (let c = 0; c < line.count; c++) {
      line.pieces.forEach((p, i) =>
        items.push({
          orderId: order!.id,
          productId: line.productId,
          variantId: p.variantId,
          productName: line.productName,
          productCode: line.productCode,
          sku: p.sku,
          color: p.color,
          size: p.size,
          qty: 1,
          unitPrice: base + (i === 0 ? rest : 0),
          bundle: line.offerId ? line.label : "",
          gift: line.gift,
        }),
      );
    }
  }
  await mergeAndInsertItems(items);
  if (quote.coupon?.valid) {
    await db
      .update(schema.coupons)
      .set({ used: sql`${schema.coupons.used} + 1` })
      .where(eq(schema.coupons.code, quote.coupon.code));
  }
  await addLog(order.id, "created", `Khách đặt hàng qua website (${input.paymentMethod.toUpperCase()})`);
  return { ok: true as const, order };
}

/** Merge identical pieces (same variant, same price, same bundle) into one row with qty. */
async function mergeAndInsertItems(items: (typeof schema.orderItems.$inferInsert)[]) {
  const merged = new Map<string, typeof schema.orderItems.$inferInsert>();
  for (const it of items) {
    const k = `${it.variantId}|${it.unitPrice}|${it.bundle}`;
    const prev = merged.get(k);
    if (prev) prev.qty = (prev.qty ?? 1) + (it.qty ?? 1);
    else merged.set(k, { ...it });
  }
  if (merged.size) await db.insert(schema.orderItems).values([...merged.values()]);
}

/** Save/refresh an abandoned checkout so sales can follow up. */
export async function saveDraft(data: { code?: string; name: string; phone: string; province?: string; city?: string; lines: CartLine[]; lang: Lang }) {
  const phone = normalizePhone(data.phone);
  if (!phone) return null;
  const quote = await quoteCart(data.lines, data.lang, null);
  if (data.code) {
    const [d] = await db.select().from(schema.orders).where(and(eq(schema.orders.code, data.code), eq(schema.orders.status, "draft"))).limit(1);
    if (d) {
      await db
        .update(schema.orders)
        .set({ name: data.name || d.name, phone, province: data.province || "", city: data.city || "", total: quote.total, subtotal: quote.subtotal, updatedAt: new Date() })
        .where(eq(schema.orders.id, d.id));
      await db.delete(schema.orderItems).where(eq(schema.orderItems.orderId, d.id));
      await insertQuoteItems(d.id, quote);
      return d.code;
    }
  }
  const [o] = await db
    .insert(schema.orders)
    .values({
      code: randomCode(),
      status: "draft",
      name: data.name || "(chưa nhập tên)",
      phone,
      province: data.province || "",
      city: data.city || "",
      subtotal: quote.subtotal,
      shippingFee: quote.shippingFee,
      total: quote.total,
      lang: data.lang,
    })
    .returning();
  await insertQuoteItems(o.id, quote);
  return o.code;
}

async function insertQuoteItems(orderId: number, quote: Awaited<ReturnType<typeof quoteCart>>) {
  const items: (typeof schema.orderItems.$inferInsert)[] = [];
  for (const line of quote.lines)
    for (const p of line.pieces)
      items.push({
        orderId,
        productId: line.productId,
        variantId: p.variantId,
        productName: line.productName,
        productCode: line.productCode,
        sku: p.sku,
        color: p.color,
        size: p.size,
        qty: line.count,
        unitPrice: Math.floor(line.unitPrice / line.pieces.length),
        bundle: line.offerId ? line.label : "",
        gift: line.gift,
      });
  await mergeAndInsertItems(items);
}

/** Apply a status change with timestamps, stock movement and a log entry. */
export async function changeStatus(
  orderId: number,
  status: OrderStatus,
  user: { id: number; name: string },
  extra: { note?: string; cancelReason?: string; carrier?: string; trackingCode?: string } = {},
) {
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId)).limit(1);
  if (!o) return;
  const now = new Date();
  const set: Partial<typeof schema.orders.$inferInsert> = { status, updatedAt: now };
  if (status === "confirmed" && !o.confirmedAt) set.confirmedAt = now;
  if (status === "shipped") set.shippedAt = now;
  if (status === "delivered") set.deliveredAt = now;
  if (status === "returned") set.returnedAt = now;
  if (status === "cancelled") {
    set.cancelledAt = now;
    if (extra.cancelReason) set.cancelReason = extra.cancelReason;
  }
  if (status === "no_answer") set.callAttempts = o.callAttempts + 1;
  if (extra.carrier !== undefined) set.carrier = extra.carrier;
  if (extra.trackingCode !== undefined) set.trackingCode = extra.trackingCode;

  // Stock: reserve when first confirmed, release when cancelled after confirmation
  const wasReserved = ["confirmed", "packed", "shipped", "delivered", "returned"].includes(o.status);
  const willReserve = ["confirmed", "packed", "shipped", "delivered", "returned"].includes(status);
  if (wasReserved !== willReserve) {
    const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, orderId));
    for (const it of items) {
      if (!it.variantId) continue;
      const delta = willReserve ? -it.qty : it.qty;
      await db
        .update(schema.variants)
        .set({ stock: sql`greatest(0, ${schema.variants.stock} + ${delta})` })
        .where(eq(schema.variants.id, it.variantId));
    }
  }

  await db.update(schema.orders).set(set).where(eq(schema.orders.id, orderId));
  await addLog(orderId, `status:${status}`, extra.note || extra.cancelReason || (extra.trackingCode ? `Mã vận đơn: ${extra.trackingCode}` : ""), user);
}
