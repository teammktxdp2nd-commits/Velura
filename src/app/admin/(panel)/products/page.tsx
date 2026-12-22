import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { Palette, Tags } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { peso } from "@/lib/format";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { Empty, PageHeader, Section, Thumb } from "@/components/admin/ui";
import { AddPanel, ProductToggle, SyncPanel } from "./ProductsClient";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).nav.products };
}

export default async function ProductsPage() {
  await requireUser("products");
  const t = await getAdminT();
  const [products, stock] = await Promise.all([
    db.select().from(schema.products).orderBy(asc(schema.products.sort), asc(schema.products.code)),
    db
      .select({ productId: schema.variants.productId, stock: sql<number>`coalesce(sum(${schema.variants.stock}), 0)::int`, n: sql<number>`count(*)::int` })
      .from(schema.variants)
      .groupBy(schema.variants.productId),
  ]);
  const sMap = new Map(stock.map((s) => [s.productId, s]));

  return (
    <div>
      <PageHeader title={t.products.title}>
        <Link href="/admin/products/malaysia" className="btn-outline px-3 py-2 text-sm">Malaysia · RM</Link>
        <Link href="/admin/products/colors" className="btn-ghost px-3 py-2 text-sm">
          <Palette className="size-4" /> {t.products.colors}
        </Link>
        <Link href="/admin/products/categories" className="btn-ghost px-3 py-2 text-sm">
          <Tags className="size-4" /> {t.products.categories}
        </Link>
      </PageHeader>

      <div className="mb-4 grid gap-4 lg:grid-cols-[auto_1fr]">
        <Section>
          <SyncPanel />
        </Section>
        <Section title={t.products.add}>
          <AddPanel />
        </Section>
      </div>

      {!products.length ? (
        <Empty>{t.products.empty}</Empty>
      ) : (
        <div className="card divide-y divide-line">
          <div className="hidden grid-cols-[3.5rem_1fr_7rem_7rem_5rem_5rem] items-center gap-3 px-4 py-2.5 text-xs text-mocha md:grid">
            <span />
            <span>{t.products.colProduct}</span>
            <span className="text-right">{t.products.colPrice}</span>
            <span className="text-right">{t.products.colStock}</span>
            <span className="text-center">{t.products.colActive}</span>
            <span className="text-center">{t.products.colFeatured}</span>
          </div>
          {products.map((p) => {
            const s = sMap.get(p.id);
            return (
              <div key={p.id} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 px-4 py-3 md:grid-cols-[3.5rem_1fr_7rem_7rem_5rem_5rem]">
                <Thumb src={p.images[0]} className="size-14" />
                <div className="min-w-0">
                  <Link href={`/admin/products/${p.id}`} className="font-medium hover:underline">
                    <span className="text-mocha">{p.code}</span> · {p.name.en}
                  </Link>
                  <div className="text-xs text-mocha">
                    {fmt(t.products.colVariants, { n: s?.n ?? 0 })}
                    <span className="md:hidden">
                      {" "}
                      · {peso(p.price)} · {t.products.colStock} {s?.stock ?? 0}
                    </span>
                  </div>
                </div>
                <div className="hidden text-right tabular-nums md:block">
                  {peso(p.price)}
                  {p.comparePrice > p.price ? <div className="text-xs text-mocha line-through">{peso(p.comparePrice)}</div> : null}
                </div>
                <div className={`hidden text-right tabular-nums md:block ${(s?.stock ?? 0) === 0 ? "text-sale" : ""}`}>{s?.stock ?? 0}</div>
                <div className="flex items-center justify-center gap-3 md:contents">
                  <span className="flex justify-center">
                    <ProductToggle id={p.id} field="active" value={p.active} />
                  </span>
                  <span className="hidden justify-center md:flex">
                    <ProductToggle id={p.id} field="featured" value={p.featured} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
