import { existsSync } from "node:fs";
import { join } from "node:path";
import { and, asc, eq, inArray } from "drizzle-orm";
import type { NextRequest } from "next/server";
import { LANG_COOKIE } from "@/lib/i18n/dict";
import { MALAYSIA_BRA_CODES } from "@/lib/malaysia";
import { listPosProducts, malaysiaVariantDetails } from "@/lib/pos";
import { db, schema } from "@/db";
import { getSettings } from "@/lib/settings";

import { STOREFRONT_CODES } from "@/lib/storefront-banner";
const headers = { "Cache-Control": "no-store" };

async function malaysiaProducts() {
  const shopId = process.env.POS_MY_SHOP_ID?.trim();
  const key = process.env.POS_MY_API_KEY;
  if (!shopId || !key) return [];

  const products = await listPosProducts(shopId, key, AbortSignal.timeout(12000));
  return products.flatMap((product) => {
    const code = product.custom_id?.trim().toUpperCase() ?? "";
    if (!MALAYSIA_BRA_CODES.has(code)) return [];
    const publicVariants = product.variations.filter((variant) => !variant.is_removed && !variant.is_hidden);
    const available = publicVariants.filter(({ remain_quantity }) => remain_quantity > 0);
    if (!available.length) return [];
    const assetFolder = `assets/malaysia/${code.toLowerCase()}`;
    function localImage(image: string) {
      const file = new URL(image).pathname.split("/").at(-1)?.match(/^([a-z0-9]+)[.][a-z0-9]+$/i)?.[1];
      const local = file && `${assetFolder}/pos-${file}.jpg`;
      return local && existsSync(join(process.cwd(), "public", "storefront", local)) ? local : image;
    }
    const validImage = (image: unknown): image is string =>
      typeof image === "string" && image.startsWith("https://content.pancake.vn/") && !/[<>"\s]/.test(image);
    const variants = available.map((variant) => {
      const { color, size, stock, sen } = malaysiaVariantDetails(variant, shopId);
      return {
        id: variant.id, color, size, stock, price: sen > 0 ? sen / 100 : null,
        images: (variant.images ?? []).filter(validImage).map(localImage),
      };
    });
    const colors = [...new Set(variants.map(({ color }) => color).filter(Boolean))];
    const galleries = Object.fromEntries(colors.map((color) => {
      const colorKey = color.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const knownStudioColor = { AL04: "GREEN", DG31: "BLACK", BR88: "BLUE", DG03: "BLACK" }[code];
      const generated = Array.from({ length: 6 }, (_, index) => {
        const image = `${assetFolder}/${colorKey}/studio-${index + 1}.jpg`;
        if (existsSync(join(process.cwd(), "public", "storefront", image))) return { src: image, index, layout: "reference" };
        const fallback = `${assetFolder}/studio-${index + 1}.jpg`;
        return color === knownStudioColor && existsSync(join(process.cwd(), "public", "storefront", fallback))
          ? { src: fallback, index, layout: "studio" } : null;
      }).filter((entry) => entry !== null);
      const matchingPhotos = variants.filter((variant) => variant.color === color).flatMap(({ images }) => images);
      // POS reuses the green AL04 photo across colors and assigns a green photo to BR01 BIRU.
      const mismatchedPhoto = (code === "AL04" && color !== "GREEN") || (code === "BR01" && color === "BIRU");
      const photos = mismatchedPhoto ? [] : [...new Set(matchingPhotos)];
      return [color, { generated, photos }];
    }));
    const prices = variants.flatMap(({ price }) => price === null ? [] : [price]);
    return [{
      code, name: product.name, price: prices.length ? Math.min(...prices) : null,
      colors, sizes: [...new Set(variants.map(({ size }) => size).filter(Boolean))],
      galleries, variants: variants.map(({ id, color, size, stock, price }) => ({ id, color, size, stock, price })),
      images: [...new Set([product.image, ...available.flatMap((variant) => variant.images ?? [])].filter(validImage).map(localImage))],
    }];
  });
}

export async function GET(request: NextRequest) {
  if (request.cookies.get(LANG_COOKIE)?.value === "ms") {
    const [products, settings] = await Promise.all([
      malaysiaProducts().catch(() => null),
      getSettings().catch(() => null),
    ]);
    if (!products) return Response.json({ error: "catalog_unavailable" }, { status: 503, headers });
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
