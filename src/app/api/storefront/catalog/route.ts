import { and, asc, eq, inArray } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { LANG_COOKIE } from "@/lib/i18n/dict";
import { fetchPosProduct } from "@/lib/pos";
import { db, schema } from "@/db";
import { getSettings } from "@/lib/settings";

import { STOREFRONT_CODES } from "@/lib/storefront-banner";
const headers = { "Cache-Control": "no-store" };

async function malaysiaProducts() {
  const shopId = process.env.POS_MY_SHOP_ID?.trim();
  const key = process.env.POS_MY_API_KEY || process.env.POS_API_KEY;
  if (!shopId || !key) return [];

  const signal = AbortSignal.timeout(3000);
  const requested = await Promise.allSettled(STOREFRONT_CODES.map(async (code) => {
    const product = await fetchPosProduct(shopId, code, { key, signal });
    if (!product) return null;
    const prices = product.variations
      .filter((variant) => !variant.is_removed && !variant.is_hidden)
      .map((variant) => variant.retail_price)
      .filter((price) => Number.isFinite(price) && price > 0);
    return prices.length ? { code, name: product.name, price: Math.min(...prices) } : null;
  }));
  return requested.flatMap((result) => result.status === "fulfilled" && result.value ? [result.value] : []);
}

export async function GET(request: NextRequest) {
  if (request.cookies.get(LANG_COOKIE)?.value === "ms") {
    const [products, settings] = await Promise.all([
      malaysiaProducts(),
      getSettings().catch(() => null),
    ]);
    return Response.json({ products, appearance: { images: settings?.storefrontAppearance?.images } }, { headers });
  }

  try {
    const { hotlines, storefrontBanner: banner, storefrontAppearance: appearance } = await getSettings();
    const products = await db
      .select({
        id: schema.products.id,
        code: schema.products.code,
        slug: schema.products.slug,
        price: schema.products.price,
        comparePrice: schema.products.comparePrice,
      })
      .from(schema.products)
      .where(and(inArray(schema.products.code, [...STOREFRONT_CODES]), eq(schema.products.active, true)));
    if (!products.length) return Response.json({ products: [], hotlines, banner, appearance }, { headers });

    const ids = products.map(({ id }) => id);
    const [variants, offers, colors] = await Promise.all([
      db.select({
        productId: schema.variants.productId,
        id: schema.variants.id,
        color: schema.variants.color,
        size: schema.variants.size,
        stock: schema.variants.stock,
      }).from(schema.variants)
        .where(and(inArray(schema.variants.productId, ids), eq(schema.variants.active, true)))
        .orderBy(asc(schema.variants.sort)),
      db.select({
        productId: schema.offers.productId,
        id: schema.offers.id,
        qty: schema.offers.qty,
        price: schema.offers.price,
        comparePrice: schema.offers.comparePrice,
        freeShipping: schema.offers.freeShipping,
        label: schema.offers.label,
        gift: schema.offers.gift,
      }).from(schema.offers)
        .where(and(inArray(schema.offers.productId, ids), eq(schema.offers.active, true)))
        .orderBy(asc(schema.offers.sort), asc(schema.offers.qty)),
      db.select({ key: schema.colors.key, name: schema.colors.name, hex: schema.colors.hex }).from(schema.colors),
    ]);
    const colorsByKey = new Map(colors.map(({ key, name, hex }) => [key, { name: name.en || key, hex }]));

    return Response.json({
      hotlines,
      banner,
      appearance,
      products: products.map((product) => ({
        ...product,
        variants: variants.filter((variant) => variant.productId === product.id).map(({ id, color, size, stock }) => ({
          id, color, size, stock,
          colorName: colorsByKey.get(color)?.name ?? color,
          hex: colorsByKey.get(color)?.hex ?? "#e6d9d0",
        })),
        offers: offers.filter((offer) => offer.productId === product.id).map(({ id, qty, price, comparePrice, freeShipping, label, gift }) => ({
          id, qty, price, comparePrice, freeShipping, label: label.en, gift: gift.en,
        })),
      })),
    }, { headers });
  } catch (error) {
    console.error("Could not load storefront availability", error);
    return Response.json({ error: "catalog_unavailable" }, { status: 503, headers });
  }
}
