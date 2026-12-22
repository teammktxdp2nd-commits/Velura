"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { ORDER_STATUSES, type Order } from "@/db/schema";
import { requireUser, type SessionUser } from "@/lib/auth";
import { addLog, changeStatus, computeFlags, randomCode, upsertCustomer } from "@/lib/orders";
import { getSettings } from "@/lib/settings";
import { isMalaysiaOrder, normalizeMalaysiaPhone } from "@/lib/malaysia";
import { normalizePhone, peso } from "@/lib/format";
import { canSeeOrder, itemsSummary, moveStock, RESERVED_STATUSES } from "@/lib/admin/orders";
import { fmt, type AdminDict } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { CANCEL_REASONS, PAYMENT_METHODS, fail, ok, type ActionState } from "@/lib/admin/types";

const idSchema = z.coerce.number().int().positive();
const idsSchema = z.array(z.number().int().positive()).min(1).max(500);
const statusSchema = z.enum(ORDER_STATUSES);

function refresh() {
  revalidatePath("/admin", "layout");
}

async function loadOrder(user: SessionUser, id: number): Promise<Order | null> {
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, id)).limit(1);
  if (!o || !canSeeOrder(user, o)) return null;
  return o;
}

async function loadOrders(user: SessionUser, ids: number[]) {
  const rows = await db.select().from(schema.orders).where(inArray(schema.orders.id, ids));
  return rows.filter((o) => canSeeOrder(user, o));
}

/** A sale who works an unassigned order takes ownership of it. */
async function claimIfUnassigned(user: SessionUser, o: Order, t: AdminDict) {
  if (user.role === "sale" && o.assignedTo === null) {
    await db.update(schema.orders).set({ assignedTo: user.id }).where(eq(schema.orders.id, o.id));
    await addLog(o.id, "assign", fmt(t.orders.logClaim, { name: user.name }), user);
  }
}

function cancelText(t: AdminDict, reason: string, note: string) {
  const r = (CANCEL_REASONS as readonly string[]).includes(reason) ? t.cancelReasons[reason as (typeof CANCEL_REASONS)[number]] : reason;
  return note.trim() ? `${r}: ${note.trim().slice(0, 500)}` : r;
}

// ---------- Quick row actions ----------

export async function quickConfirm(orderId: number): Promise<ActionState> {
  const user = await requireUser("orders");
  const t = await getAdminT();
  const o = await loadOrder(user, idSchema.parse(orderId));
  if (!o) return fail(t.orders.notFoundOrNoAccess);
  await claimIfUnassigned(user, o, t);
  await changeStatus(o.id, "confirmed", user);
  refresh();
  return ok(fmt(t.orders.confirmedMsg, { code: o.code }));
}

export async function quickNoAnswer(orderId: number): Promise<ActionState> {
  const user = await requireUser("orders");
  const t = await getAdminT();
  const o = await loadOrder(user, idSchema.parse(orderId));
  if (!o) return fail(t.orders.notFoundOrNoAccess);
  await claimIfUnassigned(user, o, t);
  const n = o.callAttempts + 1;
  await changeStatus(o.id, "no_answer", user, { note: fmt(t.orders.noAnswerLog, { n }) });
  refresh();
  return ok(fmt(t.orders.noAnswerMsg, { code: o.code, n }));
}

export async function quickCancel(orderId: number, reason: string, note: string): Promise<ActionState> {
  const user = await requireUser("orders");
  const t = await getAdminT();
  const r = z.enum(CANCEL_REASONS).safeParse(reason);
  if (!r.success || (r.data === "other" && !String(note ?? "").trim())) return fail(t.orders.pickReason);
  const o = await loadOrder(user, idSchema.parse(orderId));
  if (!o) return fail(t.orders.notFoundOrNoAccess);
  await changeStatus(o.id, "cancelled", user, { cancelReason: cancelText(t, r.data, String(note ?? "")) });
  refresh();
  return ok(fmt(t.orders.cancelledMsg, { code: o.code }));
}

// ---------- Bulk actions ----------

export async function bulkAssign(ids: number[], saleId: number | null): Promise<ActionState> {
  const user = await requireUser("orders");
  const t = await getAdminT();
  const parsedIds = idsSchema.safeParse(ids);
  if (!parsedIds.success) return fail(t.orders.noneSelected);
  let target: { id: number; name: string } | null = null;
  if (saleId !== null) {
    const sid = idSchema.parse(saleId);
    if (user.role === "sale" && sid !== user.id) return fail(t.orders.saleSelfOnly);
    const [u] = await db.select().from(schema.users).where(eq(schema.users.id, sid)).limit(1);
    if (!u || !u.active) return fail(t.orders.badStaff);
    target = { id: u.id, name: u.name };
  } else if (user.role === "sale") {
    return fail(t.orders.saleCannotUnassign);
  }
  const rows = await loadOrders(user, parsedIds.data);
  for (const o of rows) {
    await db.update(schema.orders).set({ assignedTo: target?.id ?? null, updatedAt: new Date() }).where(eq(schema.orders.id, o.id));
    await addLog(o.id, "assign", target ? fmt(t.orders.logAssign, { name: target.name }) : t.orders.logUnassign, user);
  }
  refresh();
  return ok(fmt(t.orders.updatedN, { n: rows.length }));
}

export async function bulkStatus(ids: number[], status: string, cancel?: { reason: string; note: string }): Promise<ActionState> {
  const user = await requireUser("orders");
  const t = await getAdminT();
  const parsedIds = idsSchema.safeParse(ids);
  const st = statusSchema.safeParse(status);
  if (!parsedIds.success || !st.success) return fail(t.common.invalid);
  if (st.data === "draft") return fail(t.orders.noDraft);
  const reason = st.data === "cancelled" ? (cancel ? cancelText(t, cancel.reason, cancel.note ?? "") : t.orders.bulkCancel) : undefined;
  const rows = await loadOrders(user, parsedIds.data);
  for (const o of rows) {
    if (o.status === st.data) continue;
    await changeStatus(o.id, st.data, user, reason ? { cancelReason: reason } : {});
  }
  refresh();
  return ok(fmt(t.orders.movedN, { n: rows.length, s: t.status[st.data] }));
}

// ---------- Order detail ----------

export async function setOrderStatus(
  orderId: number,
  status: string,
  extra: { cancelReason?: string; cancelNote?: string; note?: string; carrier?: string; trackingCode?: string } = {},
): Promise<ActionState> {
  const user = await requireUser("orders");
  const t = await getAdminT();
  const st = statusSchema.safeParse(status);
  if (!st.success || st.data === "draft") return fail(t.orders.badStatus);
  const o = await loadOrder(user, idSchema.parse(orderId));
  if (!o) return fail(t.orders.notFoundOrNoAccess);
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);
  let cancelReason: string | undefined;
  if (st.data === "cancelled") {
    const r = z.enum(CANCEL_REASONS).safeParse(extra.cancelReason);
    if (!r.success || (r.data === "other" && !str(extra.cancelNote, 500))) return fail(t.orders.pickReason);
    cancelReason = cancelText(t, r.data, str(extra.cancelNote, 500) ?? "");
  }
  await claimIfUnassigned(user, o, t);
  await changeStatus(o.id, st.data, user, {
    cancelReason,
    note: str(extra.note, 500) ?? (st.data === "no_answer" ? fmt(t.orders.noAnswerLog, { n: o.callAttempts + 1 }) : undefined),
    carrier: str(extra.carrier, 60),
    trackingCode: str(extra.trackingCode, 80),
  });
  refresh();
  return ok(fmt(t.orders.moved, { s: t.status[st.data] }));
}

const customerSchema = z.object({
  id: idSchema,
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().max(120).optional().default(""),
  province: z.string().trim().max(80).optional().default(""),
  city: z.string().trim().max(80).optional().default(""),
  barangay: z.string().trim().max(80).optional().default(""),
  address: z.string().trim().max(250).optional().default(""),
  customerNote: z.string().trim().max(1000).optional().default(""),
});

export async function updateOrderCustomer(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser("orders");
  const t = await getAdminT();
  const parsed = customerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail(parsed.error.issues[0]?.path[0] === "name" ? t.order.enterName : t.common.invalid);
  const d = parsed.data;
  const o = await loadOrder(user, d.id);
  if (!o) return fail(t.orders.notFoundOrNoAccess);
  const malaysia = isMalaysiaOrder(o.code);
  const phone = malaysia ? normalizeMalaysiaPhone(d.phone) : normalizePhone(d.phone);
  if (!phone) return fail(t.common.phoneInvalid);
  const customer = malaysia ? null : await upsertCustomer({
    phone,
    name: d.name,
    email: d.email || null,
    province: d.province,
    city: d.city,
    barangay: d.barangay,
    address: d.address,
  });
  const changes: string[] = [];
  const cmp: [string, string, string][] = [
    [t.order.fName, o.name, d.name],
    [t.order.fPhone, o.phone, phone],
    [t.order.fEmail, o.email ?? "", d.email],
    [t.order.fProvince, o.province, d.province],
    [t.order.fCity, o.city, d.city],
    [t.order.fBarangay, o.barangay, d.barangay],
    [t.order.fAddress, o.address, d.address],
    [t.order.fCustomerNote, o.customerNote, d.customerNote],
  ];
  for (const [label, a, b] of cmp) if (a !== b) changes.push(`${label}: "${a}" → "${b}"`);
  await db
    .update(schema.orders)
    .set({
      name: d.name,
      phone,
      email: d.email || null,
      province: d.province,
      city: d.city,
      barangay: d.barangay,
      address: d.address,
      customerNote: d.customerNote,
      customerId: customer?.id ?? o.customerId,
      updatedAt: new Date(),
    })
    .where(eq(schema.orders.id, o.id));
  if (changes.length) await addLog(o.id, "edit", fmt(t.order.logEditCustomer, { v: changes.join("; ") }), user);
  refresh();
  return ok(changes.length ? t.order.savedCustomer : t.common.noChanges);
}

const metaSchema = z.object({
  id: idSchema,
  paymentMethod: z.enum(PAYMENT_METHODS),
  paid: z.string().optional(),
  discreet: z.string().optional(),
  saleNote: z.string().trim().max(2000).optional().default(""),
  assignedTo: z.string().optional().default(""),
  carrier: z.string().trim().max(60).optional().default(""),
  trackingCode: z.string().trim().max(80).optional().default(""),
});

export async function updateOrderMeta(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser("orders");
  const t = await getAdminT();
  const parsed = metaSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail(t.common.invalid);
  const d = parsed.data;
  const o = await loadOrder(user, d.id);
  if (!o) return fail(t.orders.notFoundOrNoAccess);
  let assignedTo: number | null = d.assignedTo ? Number(d.assignedTo) : null;
  if (assignedTo !== null && !Number.isInteger(assignedTo)) assignedTo = null;
  if (user.role === "sale" && assignedTo !== o.assignedTo && assignedTo !== user.id) return fail(t.orders.saleSelfOnly);
  const paid = d.paid === "on";
  const discreet = d.discreet === "on";
  const changes: string[] = [];
  if (o.paymentMethod !== d.paymentMethod)
    changes.push(fmt(t.order.logPayment, { a: t.payment[o.paymentMethod] ?? o.paymentMethod, b: t.payment[d.paymentMethod] }));
  if (o.paid !== paid) changes.push(paid ? t.order.logPaidOn : t.order.logPaidOff);
  if (o.discreetPackaging !== discreet) changes.push(discreet ? t.order.logDiscreetOn : t.order.logDiscreetOff);
  if (o.saleNote !== d.saleNote) changes.push(fmt(t.order.logSaleNote, { v: d.saleNote }));
  if (o.carrier !== d.carrier) changes.push(fmt(t.order.logCarrier, { v: d.carrier || t.order.empty }));
  if (o.trackingCode !== d.trackingCode) changes.push(fmt(t.order.logTracking, { v: d.trackingCode || t.order.empty }));
  if (o.assignedTo !== assignedTo) {
    const [u] = assignedTo ? await db.select().from(schema.users).where(eq(schema.users.id, assignedTo)).limit(1) : [];
    if (assignedTo && !u) return fail(t.orders.badStaff);
    changes.push(u ? fmt(t.orders.logAssign, { name: u.name }) : t.orders.logUnassign);
  }
  await db
    .update(schema.orders)
    .set({
      paymentMethod: d.paymentMethod,
      paid,
      discreetPackaging: discreet,
      saleNote: d.saleNote,
      assignedTo,
      carrier: d.carrier,
      trackingCode: d.trackingCode,
      updatedAt: new Date(),
    })
    .where(eq(schema.orders.id, o.id));
  if (changes.length) await addLog(o.id, "edit", changes.join("; "), user);
  refresh();
  return ok(changes.length ? t.common.saved : t.common.noChanges);
}

const itemsPayload = z.object({
  orderId: idSchema,
  shippingFee: z.number().int().min(0).max(100000),
  discount: z.number().int().min(0).max(1000000),
  items: z
    .array(
      z.object({
        id: z.number().int().optional(),
        variantId: z.number().int().positive().nullable(),
        qty: z.number().int().min(1).max(999),
        unitPrice: z.number().int().min(0).max(1000000),
      }),
    )
    .min(1)
    .max(100),
});

/** Variant + product rows needed to build order items. */
async function variantRows(ids: number[]) {
  if (!ids.length) return new Map<number, { v: typeof schema.variants.$inferSelect; p: typeof schema.products.$inferSelect }>();
  const rows = await db
    .select({ v: schema.variants, p: schema.products })
    .from(schema.variants)
    .innerJoin(schema.products, eq(schema.variants.productId, schema.products.id))
    .where(inArray(schema.variants.id, ids));
  return new Map(rows.map((r) => [r.v.id, r]));
}

export async function saveOrderItems(payload: unknown): Promise<ActionState> {
  const user = await requireUser("orders");
  const t = await getAdminT();
  const parsed = itemsPayload.safeParse(payload);
  if (!parsed.success) return fail(parsed.error.issues[0]?.path[0] === "items" ? t.order.needItem : t.common.invalid);
  const d = parsed.data;
  const o = await loadOrder(user, d.orderId);
  if (o && isMalaysiaOrder(o.code)) return fail("Đơn Malaysia dùng giá và biến thể từ danh mục Malaysia.");
  if (!o) return fail(t.orders.notFoundOrNoAccess);
  const old = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id));
  const oldById = new Map(old.map((it) => [it.id, it]));
  const vMap = await variantRows(d.items.map((i) => i.variantId).filter((x): x is number => !!x));

  const next: (typeof schema.orderItems.$inferInsert)[] = [];
  for (const it of d.items) {
    const prev = it.id ? oldById.get(it.id) : undefined;
    if (it.variantId) {
      const r = vMap.get(it.variantId);
      if (!r) return fail(t.order.badVariant);
      next.push({
        orderId: o.id,
        productId: r.p.id,
        variantId: r.v.id,
        productName: r.p.name.en || r.p.code,
        productCode: r.p.code,
        sku: r.v.sku,
        color: r.v.color,
        size: r.v.size,
        qty: it.qty,
        unitPrice: it.unitPrice,
        bundle: prev?.bundle ?? "",
        gift: prev?.gift ?? "",
      });
    } else if (prev) {
      // Variant was removed from the catalog: keep the stored description.
      next.push({ ...prev, id: undefined, qty: it.qty, unitPrice: it.unitPrice });
    } else {
      return fail(t.order.pickVariant);
    }
  }

  // Stock already taken for this order → move the difference.
  if (RESERVED_STATUSES.includes(o.status)) {
    const delta = new Map<number, number>();
    for (const it of old) if (it.variantId) delta.set(it.variantId, (delta.get(it.variantId) ?? 0) + it.qty);
    for (const it of next) if (it.variantId) delta.set(it.variantId, (delta.get(it.variantId) ?? 0) - (it.qty ?? 0));
    for (const [vid, diff] of delta) await moveStock(vid, diff);
  }

  const subtotal = next.reduce((s, it) => s + (it.qty ?? 1) * (it.unitPrice ?? 0), 0);
  const discount = Math.min(d.discount, subtotal);
  const total = Math.max(0, subtotal - discount + d.shippingFee);
  await db.delete(schema.orderItems).where(eq(schema.orderItems.orderId, o.id));
  await db.insert(schema.orderItems).values(next);
  await db.update(schema.orders).set({ subtotal, discount, shippingFee: d.shippingFee, total, updatedAt: new Date() }).where(eq(schema.orders.id, o.id));

  const summary = (list: { productCode?: string | null; productName: string; color?: string | null; size?: string | null; qty?: number | null }[]) =>
    itemsSummary(list.map((n) => ({ productCode: n.productCode ?? "", productName: n.productName, color: n.color ?? "", size: n.size ?? "", qty: n.qty ?? 1 })));
  const before = `${summary(old)} (${fmt(t.order.totalOf, { v: peso(o.total) })})`;
  const after = `${summary(next)} (${fmt(t.order.totalOf, { v: peso(total) })})`;
  if (before !== after || o.shippingFee !== d.shippingFee || o.discount !== discount) {
    await addLog(o.id, "edit_items", fmt(t.order.logItems, { before, after, ship: peso(d.shippingFee), discount: peso(discount) }), user);
  }
  refresh();
  return ok(t.order.savedItems);
}

export async function deleteOrder(orderId: number): Promise<ActionState> {
  const user = await requireUser("orders");
  const t = await getAdminT();
  if (user.role !== "admin") return fail(t.order.adminOnlyDelete);
  const o = await loadOrder(user, idSchema.parse(orderId));
  if (!o) return fail(t.orders.notFoundOrNoAccess);
  // Give back reserved stock (not for delivered orders: those pieces are gone).
  if (RESERVED_STATUSES.includes(o.status) && o.status !== "delivered") {
    const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id));
    for (const it of items) if (it.variantId) await moveStock(it.variantId, it.qty);
  }
  await db.delete(schema.orders).where(eq(schema.orders.id, o.id));
  refresh();
  redirect("/admin/orders?deleted=" + encodeURIComponent(o.code));
}

// ---------- Manual order ----------

const manualSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().max(120).optional().default(""),
  province: z.string().trim().max(80).default(""),
  city: z.string().trim().max(80).default(""),
  barangay: z.string().trim().max(80).default(""),
  address: z.string().trim().max(250).default(""),
  note: z.string().trim().max(1000).default(""),
  saleNote: z.string().trim().max(1000).default(""),
  source: z.string().trim().max(60).default(""),
  paymentMethod: z.enum(PAYMENT_METHODS),
  status: z.enum(["new", "confirmed"]),
  discreet: z.boolean().default(false),
  shippingFee: z.number().int().min(0).max(100000),
  discount: z.number().int().min(0).max(1000000),
  items: z
    .array(z.object({ variantId: z.number().int().positive(), qty: z.number().int().min(1).max(999), unitPrice: z.number().int().min(0).max(1000000) }))
    .min(1)
    .max(100),
});

export async function createManualOrder(payload: unknown): Promise<ActionState> {
  const user = await requireUser("orders");
  const t = await getAdminT();
  const parsed = manualSchema.safeParse(payload);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return fail(field === "name" ? t.order.enterName : field === "phone" ? t.manual.enterPhone : field === "items" ? t.manual.needItem : t.common.invalid);
  }
  const d = parsed.data;
  const phone = normalizePhone(d.phone);
  if (!phone) return fail(t.common.phoneInvalid);
  const settings = await getSettings();
  const vMap = await variantRows(d.items.map((i) => i.variantId));
  const items = d.items.map((it) => ({ ...it, r: vMap.get(it.variantId) }));
  if (items.some((x) => !x.r)) return fail(t.order.badVariant);

  const customer = await upsertCustomer({
    phone,
    name: d.name,
    email: d.email || null,
    province: d.province,
    city: d.city,
    barangay: d.barangay,
    address: d.address,
  });
  const flags = await computeFlags(phone, customer.id, settings.duplicateWindowHours);
  const subtotal = d.items.reduce((s, it) => s + it.qty * it.unitPrice, 0);
  const discount = Math.min(d.discount, subtotal);
  const total = subtotal - discount + d.shippingFee;

  let order: Order | undefined;
  for (let attempt = 0; attempt < 5 && !order; attempt++) {
    try {
      [order] = await db
        .insert(schema.orders)
        .values({
          code: randomCode(),
          customerId: customer.id,
          status: "new",
          name: d.name,
          phone,
          email: d.email || null,
          province: d.province,
          city: d.city,
          barangay: d.barangay,
          address: d.address,
          customerNote: d.note,
          saleNote: d.saleNote,
          subtotal,
          discount,
          shippingFee: d.shippingFee,
          total,
          paymentMethod: d.paymentMethod,
          discreetPackaging: d.discreet,
          lang: "tl",
          assignedTo: user.id,
          flags,
          utmSource: d.source || "manual",
          utmMedium: "manual",
        })
        .returning();
    } catch (e) {
      if (attempt === 4) throw e;
    }
  }
  if (!order) return fail(t.manual.failed);
  const orderId = order.id;
  await db.insert(schema.orderItems).values(
    items.map(({ r, qty, unitPrice }) => ({
      orderId,
      productId: r!.p.id,
      variantId: r!.v.id,
      productName: r!.p.name.en || r!.p.code,
      productCode: r!.p.code,
      sku: r!.v.sku,
      color: r!.v.color,
      size: r!.v.size,
      qty,
      unitPrice,
    })),
  );
  await addLog(orderId, "created", t.manual.logCreated + (d.source ? fmt(t.manual.logSource, { v: d.source }) : ""), user);
  if (d.status === "confirmed") await changeStatus(orderId, "confirmed", user);
  refresh();
  return ok(fmt(t.manual.createdMsg, { code: order.code }), { id: orderId, code: order.code });
}
