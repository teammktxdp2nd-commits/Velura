import type { Metadata } from "next";
import { Suspense } from "react";
import { getLang } from "@/lib/i18n/server";
import { DICTS, fmt } from "@/lib/i18n/dict";
import { getCategories, getColors, getProductCards, searchProducts, sortSizes, type ShopFilters } from "@/lib/catalog";
import { ShopSidebar, ShopToolbar } from "@/components/shop/shop-filters";
import { ProductCard } from "@/components/shop/product-card";
import { PromoBanner } from "@/components/shop/home-sections";
import { getPromo } from "@/lib/promo";

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  return { title: DICTS[lang].shop.title };
}

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

export default async function ShopPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const lang = await getLang();
  const t = DICTS[lang];
  const filters: ShopFilters = {
    q: one(sp.q),
    category: one(sp.category),
    colors: one(sp.color).split(",").filter(Boolean),
    sizes: one(sp.size).split(",").filter(Boolean),
    min: Number(one(sp.min)) || undefined,
    max: Number(one(sp.max)) || undefined,
    inStock: one(sp.stock) === "1",
    sort: (one(sp.sort) || "featured") as ShopFilters["sort"],
  };
  const [products, categories, colors, all, promo] = await Promise.all([
    searchProducts(lang, filters),
    getCategories(lang, { nonEmpty: true }),
    getColors(lang),
    getProductCards(lang),
    getPromo(lang),
  ]);
  const usedColors = new Set(all.flatMap((p) => p.colors.map((c) => c.key)));
  const opts = {
    categories: categories.map((c) => ({ slug: c.slug, label: c.label })),
    colors: colors.filter((c) => usedColors.has(c.key)),
    sizes: sortSizes([...new Set(all.flatMap((p) => p.sizes))]),
    count: products.length,
  };
  const cat = categories.find((c) => c.slug === filters.category);
  const title = filters.q ? fmt(t.shop.searchFor, { q: filters.q }) : cat?.label || t.shop.title;

  return (
    <div className="container-v pb-10 pt-8 lg:pt-12">
      <header className="velura-collection-head mb-8 lg:mb-10">
        <h1 className="h-display text-4xl sm:text-5xl">{title}</h1>
        <p className="mt-2 text-sm text-cocoa">{fmt(t.shop.results, { n: products.length })}</p>
      </header>
      <PromoBanner promo={promo} inline />
      <div className="grid gap-10 lg:grid-cols-[260px_1fr]">
        <Suspense>
          <ShopSidebar opts={opts} />
        </Suspense>
        <div>
          <Suspense>
            <ShopToolbar opts={opts} />
          </Suspense>
          {products.length === 0 ? (
            <p className="rounded-[var(--radius-card)] bg-sand px-6 py-16 text-center text-cocoa">{t.shop.empty}</p>
          ) : (
            <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:gap-x-5 md:grid-cols-3">
              {products.map((p, i) => (
                <ProductCard key={p.id} p={p} priority={i < 4} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
