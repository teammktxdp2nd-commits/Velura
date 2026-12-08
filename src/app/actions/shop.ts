"use server";

import { cookies, headers } from "next/headers";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { LANG_COOKIE, LANGS, type Lang } from "@/lib/i18n/dict";
import { recordStorePurchase } from "@/lib/analytics/server";
import { quoteCart } from "@/lib/pricing";
import { checkoutSchema, createOrder, saveDraft } from "@/lib/orders";
import { normalizePhone } from "@/lib/format";
import type { CartLine, CartQuote } from "@/lib/cart-types";

export async function setLanguage(lang: Lang) {
  if (!(LANGS as readonly string[]).includes(lang)) return;
  (await cookies()).set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
}

export async function quote(lines: CartLine[], lang: Lang, coupon?: string | null): Promise<CartQuote> {
  return quoteCart(lines, lang, coupon);
}

export type PlaceOrderResult =
  | { ok: true; code: string; total: number }
  | { ok: false; error: string; quote?: CartQuote };

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { ok: false, error: typeof field === "string" ? field : "generic" };
  }
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "";
  try {
    const r = await createOrder(parsed.data, { ip });
    if (!r.ok) return { ok: false, error: r.error, quote: "quote" in r ? r.quote : undefined };
    const session = z.object({ analyticsSession: z.string().optional() }).safeParse(input);
    await recordStorePurchase(session.data?.analyticsSession, r.order.id).catch((error) => {
      console.error("Could not record store analytics", error);
    });
    return { ok: true, code: r.order.code, total: r.order.total };
  } catch (e) {
    console.error("placeOrder failed", e);
    return { ok: false, error: "generic" };
  }
}

const draftSchema = z.object({
  code: z.string().max(30).optional(),
  name: z.string().max(100).default(""),
  phone: z.string().max(20),
  province: z.string().max(80).optional(),
  city: z.string().max(80).optional(),
  lines: checkoutSchema.shape.lines,
  lang: z.enum(["en", "tl"]),
});

/** Saves an abandoned checkout once the customer has typed a valid phone number. */
export async function saveCheckoutDraft(input: unknown): Promise<string | null> {
  const p = draftSchema.safeParse(input);
  if (!p.success || !normalizePhone(p.data.phone)) return null;
  try {
    return await saveDraft({ ...p.data, lines: p.data.lines as CartLine[] });
  } catch (e) {
    console.error("saveDraft failed", e);
    return null;
  }
}

export async function trackOrder(code: string, phone: string) {
  const ph = normalizePhone(phone);
  const c = (code || "").trim().toUpperCase();
  if (!ph || !c) return null;
  const [o] = await db
    .select()
    .from(schema.orders)
    .where(and(eq(schema.orders.code, c), eq(schema.orders.phone, ph)))
    .limit(1);
  if (!o || o.status === "draft") return null;
  return { code: o.code };
}

const reviewSchema = z.object({
  productId: z.number().int(),
  name: z.string().trim().min(2).max(60),
  rating: z.number().int().min(1).max(5),
  content: z.string().trim().min(5).max(1000),
  phone: z.string().max(20).optional(),
});

export async function submitReview(input: unknown) {
  const p = reviewSchema.safeParse(input);
  if (!p.success) return { ok: false };
  // Light rate limit: max 3 pending reviews per product from the same name
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(schema.reviews)
    .where(and(eq(schema.reviews.productId, p.data.productId), eq(schema.reviews.name, p.data.name), eq(schema.reviews.approved, false)));
  if (n >= 3) return { ok: true };
  await db.insert(schema.reviews).values({
    productId: p.data.productId,
    name: p.data.name,
    rating: p.data.rating,
    content: p.data.content,
    phone: p.data.phone ? normalizePhone(p.data.phone) : null,
    approved: false,
  });
  return { ok: true };
}
