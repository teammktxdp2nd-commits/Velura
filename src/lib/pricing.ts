import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "./settings";
import { fmt, pick, DICTS, type Lang } from "./i18n/dict";
import { peso } from "./format";
import type { CartLine, CartQuote, PricedLine } from "./cart-types";

/**
 * Prices a cart on the server from database values only (never trusts client prices).
 */
/** A coupon that can be used right now (active, in its dates, not used up), or null. */
export async function getLiveCoupon(code: string) {
  const c0 = code.trim().toUpperCase();
  if (!c0) return null;
  const [c] = await db.select().from(schema.coupons).where(eq(schema.coupons.code, c0)).limit(1);
  const now = new Date();
  if (!c || !c.active) return null;
  if ((c.startsAt && c.startsAt > now) || (c.endsAt && c.endsAt < now)) return null;
  if (c.usageLimit > 0 && c.used >= c.usageLimit) return null;
  return c;
}

export async function quoteCart(lines: CartLine[], lang: Lang, couponCode?: string | null): Promise<CartQuote> {
  const settings = await getSettings();
  const cleanLines = (lines || [])
    .filter((l) => l && Number.isInteger(l.productId) && Array.isArray(l.variantIds) && l.variantIds.length > 0)
    .map((l) => ({ ...l, count: Math.max(1, Math.min(20, Math.floor(l.count || 1))) }))
    .slice(0, 30);

  const productIds = [...new Set(cleanLines.map((l) => l.productId))];
  const variantIds = [...new Set(cleanLines.flatMap((l) => l.variantIds))];
  const offerIds = [...new Set(cleanLines.map((l) => l.offerId).filter((x): x is number => !!x))];

  const [prods, vars, offs, cols] = await Promise.all([
    productIds.length
      ? db.select().from(schema.products).where(and(inArray(schema.products.id, productIds), eq(schema.products.active, true)))
      : [],
    variantIds.length ? db.select().from(schema.variants).where(inArray(schema.variants.id, variantIds)) : [],
    offerIds.length ? db.select().from(schema.offers).where(inArray(schema.offers.id, offerIds)) : [],
    db.select().from(schema.colors),
  ]);
  const pMap = new Map(prods.map((p) => [p.id, p]));
  const vMap = new Map(vars.map((v) => [v.id, v]));
  const oMap = new Map(offs.map((o) => [o.id, o]));
  const cMap = new Map(cols.map((c) => [c.key, c]));

  // Units requested per variant across the whole cart (for stock checks)
  const demand = new Map<number, number>();
  for (const l of cleanLines) for (const v of l.variantIds) demand.set(v, (demand.get(v) ?? 0) + l.count);

  const priced: PricedLine[] = [];
  for (const l of cleanLines) {
    const p = pMap.get(l.productId);
    if (!p) continue;
    const offer = l.offerId ? oMap.get(l.offerId) : undefined;
    const validOffer = offer && offer.active && offer.productId === p.id ? offer : undefined;
    const qty = validOffer ? validOffer.qty : 1;
    const ids = l.variantIds.slice(0, qty);
    let error: string | undefined;
    if (l.offerId !== null && !validOffer) error = "offer";
    if (l.variantIds.length !== qty) error = "incomplete";
    const pieces = ids.map((id) => {
      const v = vMap.get(id);
      if (!v || v.productId !== p.id || !v.active) {
        error = "variant";
        return { variantId: id, sku: "", color: "", colorName: "", size: "", stock: 0 };
      }
      if (v.stock < (demand.get(v.id) ?? 1)) error = "stock";
      return {
        variantId: v.id,
        sku: v.sku,
        color: v.color,
        colorName: pick(cMap.get(v.color)?.name, lang) || v.color,
        size: v.size,
        stock: v.stock,
      };
    });
    const unitPrice = validOffer ? validOffer.price : p.price;
    const compareUnit = validOffer ? validOffer.comparePrice || p.comparePrice * qty : p.comparePrice;
    const firstImg = ids.map((id) => vMap.get(id)?.image).find(Boolean) || p.images[0] || "";
    priced.push({
      ...l,
      offerId: validOffer ? validOffer.id : null,
      variantIds: ids,
      productName: pick(p.name, lang),
      productSlug: p.slug,
      productCode: p.code,
      image: firstImg,
      label: validOffer
        ? pick(validOffer.label, lang) || `${qty} pcs – ${peso(validOffer.price)}`
        : `1 pc`,
      gift: validOffer ? pick(validOffer.gift, lang) : "",
      unitPrice,
      compareUnit,
      lineTotal: unitPrice * l.count,
      freeShipping: !!validOffer?.freeShipping,
      pieces,
      error,
    });
  }

  const subtotal = priced.reduce((s, l) => s + l.lineTotal, 0);
  const compareSubtotal = priced.reduce((s, l) => s + Math.max(l.compareUnit, l.unitPrice) * l.count, 0);

  // Coupon
  let discount = 0;
  let couponFreeShip = false;
  let coupon: CartQuote["coupon"] = null;
  const code = (couponCode || "").trim().toUpperCase();
  if (code) {
    const d = DICTS[lang];
    const [c] = await db.select().from(schema.coupons).where(eq(schema.coupons.code, code)).limit(1);
    const now = new Date();
    let message = "";
    if (!c || !c.active) message = lang === "tl" ? "Hindi valid ang code" : lang === "ms" ? "Kod tidak sah" : "Invalid code";
    else if (c.startsAt && c.startsAt > now) message = lang === "tl" ? "Hindi pa puwedeng gamitin ang code" : lang === "ms" ? "Kod belum aktif" : "Code is not active yet";
    else if (c.endsAt && c.endsAt < now) message = lang === "tl" ? "Expired na ang code" : lang === "ms" ? "Kod telah tamat tempoh" : "Code has expired";
    else if (c.usageLimit > 0 && c.used >= c.usageLimit) message = lang === "tl" ? "Naubos na ang code" : lang === "ms" ? "Had penggunaan kod telah dicapai" : "Code is fully used";
    else if (subtotal < c.minSubtotal)
      message = lang === "tl" ? `Minimum na ${peso(c.minSubtotal)}` : lang === "ms" ? `Pesanan minimum ${peso(c.minSubtotal)}` : `Minimum order ${peso(c.minSubtotal)}`;
    if (c && !message) {
      if (c.type === "percent") {
        discount = Math.floor((subtotal * c.value) / 100);
        if (c.maxDiscount > 0) discount = Math.min(discount, c.maxDiscount);
      } else if (c.type === "fixed") discount = Math.min(subtotal, c.value);
      else if (c.type === "freeship") couponFreeShip = true;
      coupon = { code, valid: true, message: d.checkout.couponApplied };
    } else coupon = { code, valid: false, message };
  }

  const threshold = settings.freeShippingThreshold;
  const thresholdFree = threshold > 0 && subtotal >= threshold;
  const freeShipping = priced.length > 0 && (priced.some((l) => l.freeShipping) || thresholdFree || couponFreeShip);
  const shippingFee = priced.length === 0 || freeShipping ? 0 : settings.shippingFee;
  const freeShipRemaining = threshold > 0 && !freeShipping ? Math.max(0, threshold - subtotal) : 0;
  const total = Math.max(0, subtotal - discount + shippingFee);

  return {
    lines: priced,
    subtotal,
    compareSubtotal,
    discount,
    shippingFee,
    total,
    freeShipping,
    freeShipRemaining,
    coupon,
    valid: priced.length > 0 && priced.every((l) => !l.error),
  };
}

export function describeLineError(err: string | undefined, lang: Lang) {
  if (!err) return "";
  const tl = lang === "tl";
  if (err === "stock") return tl ? "Kulang ang stock para sa napili" : lang === "ms" ? "Stok tidak mencukupi untuk pilihan ini" : "Not enough stock for this selection";
  if (err === "incomplete") return DICTS[lang].product.selectAll;
  return tl ? "Hindi na available ang item na ito" : lang === "ms" ? "Item ini tidak lagi tersedia" : "This item is no longer available";
}

export { fmt };
