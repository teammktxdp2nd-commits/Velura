import "server-only";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Lang } from "./i18n/dict";
import { pick } from "./i18n/dict";
import { SOLD_STATUSES } from "./orders";

export type ProductCard = {
  id: number;
  slug: string;
  code: string;
  name: string;
  price: number;
  comparePrice: number;
  /** Lowest per-piece price among offers (for "from ₱X/pc") */
  bestPerPiece: number;
  images: string[];
  colors: { key: string; name: string; hex: string }[];
  sizes: string[];
  inStock: boolean;
  sold: number;
  rating: number;
  reviewCount: number;
  isNew: boolean;
  featured: boolean;
  categoryId: number | null;
  createdAt: Date;
  sort: number;
  hasFreeShipOffer: boolean;
};

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "2XL", "XXL", "3XL", "XXXL", "4XL", "5XL", "FREE"];
export function sortSizes(sizes: string[]) {
  return [...sizes].sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a);
    const ib = SIZE_ORDER.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b, undefined, { numeric: true });
  });
}

/** Active categories. With nonEmpty, only those that have at least one active product (for the storefront). */
export async function getCategories(lang: Lang, { nonEmpty = false }: { nonEmpty?: boolean } = {}) {
  const rows = await db.select().from(schema.categories).where(eq(schema.categories.active, true)).orderBy(asc(schema.categories.sort));
  let list = rows;
  if (nonEmpty) {
    const used = await db
      .selectDistinct({ id: schema.products.categoryId })
      .from(schema.products)
      .where(eq(schema.products.active, true));
    const ids = new Set(used.map((u) => u.id));
    list = rows.filter((c) => ids.has(c.id));
  }
  return list.map((c) => ({ ...c, label: pick(c.name, lang) }));
}

export async function getColors(lang: Lang) {
  const rows = await db.select().from(schema.colors).orderBy(asc(schema.colors.sort), asc(schema.colors.key));
  return rows.map((c) => ({ key: c.key, name: pick(c.name, lang), hex: c.hex }));
}

/** All active products as cards, with variants, offers, sales and ratings merged in. */
export async function getProductCards(lang: Lang): Promise<ProductCard[]> {
  const prods = await db.select().from(schema.products).where(eq(schema.products.active, true));
  if (!prods.length) return [];
  const ids = prods.map((p) => p.id);
  const [vars, offs, cols, sold, rates] = await Promise.all([
    db.select().from(schema.variants).where(and(inArray(schema.variants.productId, ids), eq(schema.variants.active, true))),
    db.select().from(schema.offers).where(and(inArray(schema.offers.productId, ids), eq(schema.offers.active, true))),
    db.select().from(schema.colors),
    db
      .select({ pid: schema.orderItems.productId, n: sql<number>`coalesce(sum(${schema.orderItems.qty}),0)::int` })
      .from(schema.orderItems)
      .innerJoin(schema.orders, eq(schema.orders.id, schema.orderItems.orderId))
      .where(and(inArray(schema.orderItems.productId, ids), inArray(schema.orders.status, SOLD_STATUSES)))
      .groupBy(schema.orderItems.productId),
    db
      .select({
        pid: schema.reviews.productId,
        avg: sql<number>`coalesce(avg(${schema.reviews.rating}),0)::float`,
        n: sql<number>`count(*)::int`,
      })
      .from(schema.reviews)
      .where(and(inArray(schema.reviews.productId, ids), eq(schema.reviews.approved, true)))
      .groupBy(schema.reviews.productId),
  ]);
  const cMap = new Map(cols.map((c) => [c.key, c]));
  const soldMap = new Map(sold.map((s) => [s.pid, s.n]));
  const rateMap = new Map(rates.map((r) => [r.pid, r]));

  return prods.map((p) => {
    const pv = vars.filter((v) => v.productId === p.id);
    const po = offs.filter((o) => o.productId === p.id);
    const colorKeys = [...new Set(pv.sort((a, b) => a.sort - b.sort).map((v) => v.color))];
    const perPiece = po.map((o) => Math.round(o.price / o.qty));
    const variantImages = [...new Set(pv.map((v) => v.image).filter((x): x is string => !!x))];
    return {
      id: p.id,
      slug: p.slug,
      code: p.code,
      name: pick(p.name, lang),
      price: p.price,
      comparePrice: p.comparePrice,
      bestPerPiece: Math.min(p.price || Infinity, ...perPiece),
      images: p.images.length ? p.images : variantImages,
      colors: colorKeys.map((k) => ({ key: k, name: pick(cMap.get(k)?.name, lang) || k, hex: cMap.get(k)?.hex ?? "#ccc" })),
      sizes: sortSizes([...new Set(pv.map((v) => v.size))]),
      inStock: pv.some((v) => v.stock > 0),
      sold: p.soldBase + (soldMap.get(p.id) ?? 0),
      rating: rateMap.get(p.id)?.avg ?? 0,
      reviewCount: rateMap.get(p.id)?.n ?? 0,
      isNew: p.isNew,
      featured: p.featured,
      categoryId: p.categoryId,
      createdAt: p.createdAt,
      sort: p.sort,
      hasFreeShipOffer: po.some((o) => o.freeShipping),
    };
  });
}

export type ShopFilters = {
  q?: string;
  category?: string;
  colors?: string[];
  sizes?: string[];
  min?: number;
  max?: number;
  inStock?: boolean;
  sort?: "featured" | "best" | "new" | "price_asc" | "price_desc";
};

export async function searchProducts(lang: Lang, f: ShopFilters) {
  let cards = await getProductCards(lang);
  const cats = await getCategories(lang);
  if (f.q) {
    const q = f.q.toLowerCase().trim();
    // Search both languages + code + color names
    const prods = await db.select().from(schema.products).where(eq(schema.products.active, true));
    const text = new Map(
      prods.map((p) => [p.id, `${p.code} ${p.name.en} ${p.name.tl} ${p.shortDesc.en} ${p.tags.join(" ")}`.toLowerCase()]),
    );
    cards = cards.filter(
      (c) => text.get(c.id)?.includes(q) || c.colors.some((col) => col.name.toLowerCase().includes(q) || col.key.toLowerCase() === q),
    );
  }
  if (f.category) {
    const cat = cats.find((c) => c.slug === f.category);
    if (cat) cards = cards.filter((c) => c.categoryId === cat.id);
  }
  if (f.colors?.length) cards = cards.filter((c) => c.colors.some((col) => f.colors!.includes(col.key)));
  if (f.sizes?.length) cards = cards.filter((c) => c.sizes.some((s) => f.sizes!.includes(s)));
  if (f.min) cards = cards.filter((c) => c.price >= f.min!);
  if (f.max) cards = cards.filter((c) => c.price <= f.max!);
  if (f.inStock) cards = cards.filter((c) => c.inStock);
  const sorters: Record<string, (a: ProductCard, b: ProductCard) => number> = {
    featured: (a, b) => Number(b.featured) - Number(a.featured) || a.sort - b.sort || b.sold - a.sold,
    best: (a, b) => b.sold - a.sold,
    new: (a, b) => +b.createdAt - +a.createdAt,
    price_asc: (a, b) => a.price - b.price,
    price_desc: (a, b) => b.price - a.price,
  };
  cards.sort(sorters[f.sort || "featured"] ?? sorters.featured);
  return cards;
}

export async function getProductBySlug(slug: string, lang: Lang) {
  const [p] = await db
    .select()
    .from(schema.products)
    .where(and(eq(schema.products.slug, slug), eq(schema.products.active, true)))
    .limit(1);
  if (!p) return null;
  const [vars, offs, cols, revs, cards] = await Promise.all([
    db
      .select()
      .from(schema.variants)
      .where(and(eq(schema.variants.productId, p.id), eq(schema.variants.active, true)))
      .orderBy(asc(schema.variants.sort)),
    db
      .select()
      .from(schema.offers)
      .where(and(eq(schema.offers.productId, p.id), eq(schema.offers.active, true)))
      .orderBy(asc(schema.offers.sort), asc(schema.offers.qty)),
    db.select().from(schema.colors),
    db
      .select()
      .from(schema.reviews)
      .where(and(eq(schema.reviews.productId, p.id), eq(schema.reviews.approved, true)))
      .orderBy(desc(schema.reviews.createdAt))
      .limit(50),
    getProductCards(lang),
  ]);
  const card = cards.find((c) => c.id === p.id)!;
  const cMap = new Map(cols.map((c) => [c.key, c]));
  const colorKeys = [...new Set(vars.map((v) => v.color))];
  return {
    product: p,
    card,
    name: pick(p.name, lang),
    shortDesc: pick(p.shortDesc, lang),
    description: pick(p.description, lang),
    highlights: pick(p.highlights, lang)
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean),
    variants: vars.map((v) => ({ id: v.id, color: v.color, size: v.size, stock: v.stock, image: v.image, sku: v.sku })),
    colors: colorKeys.map((k) => ({ key: k, name: pick(cMap.get(k)?.name, lang) || k, hex: cMap.get(k)?.hex ?? "#ccc" })),
    sizes: sortSizes([...new Set(vars.map((v) => v.size))]),
    offers: offs.map((o) => ({
      id: o.id,
      qty: o.qty,
      price: o.price,
      comparePrice: o.comparePrice,
      freeShipping: o.freeShipping,
      label: pick(o.label, lang),
      gift: pick(o.gift, lang),
      highlight: o.highlight,
    })),
    reviews: revs.map((r) => ({
      id: r.id,
      name: r.name,
      rating: r.rating,
      content: r.content,
      images: r.images,
      variantInfo: r.variantInfo,
      createdAt: r.createdAt.toISOString(),
    })),
    related: cards.filter((c) => c.id !== p.id).slice(0, 8),
  };
}

export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProductBySlug>>>;
