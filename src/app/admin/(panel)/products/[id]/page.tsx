import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { ExternalLink } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { sortSizes } from "@/lib/catalog";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { PageHeader } from "@/components/admin/ui";
import { SyncOneButton } from "../ProductsClient";
import { ProductEditor, type ProductForm } from "./ProductEditor";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).nav.products };
}

export default async function ProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser("products");
  const t = await getAdminT();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [p] = await db.select().from(schema.products).where(eq(schema.products.id, id)).limit(1);
  if (!p) notFound();
  const [vars, offs, cats, cols] = await Promise.all([
    db.select().from(schema.variants).where(eq(schema.variants.productId, p.id)).orderBy(asc(schema.variants.sort), asc(schema.variants.id)),
    db.select().from(schema.offers).where(eq(schema.offers.productId, p.id)).orderBy(asc(schema.offers.sort), asc(schema.offers.qty)),
    db.select().from(schema.categories).orderBy(asc(schema.categories.sort)),
    db.select().from(schema.colors).orderBy(asc(schema.colors.sort), asc(schema.colors.key)),
  ]);
  // Group variants by color, sizes in natural order.
  const sizeOrder = sortSizes([...new Set(vars.map((v) => v.size))]);
  const colorOrder = [...new Set(vars.map((v) => v.color))];
  const sortedVars = [...vars].sort((a, b) => a.sort - b.sort || colorOrder.indexOf(a.color) - colorOrder.indexOf(b.color) || sizeOrder.indexOf(a.size) - sizeOrder.indexOf(b.size));

  const initial: ProductForm = {
    id: p.id,
    slug: p.slug,
    code: p.code,
    categoryId: p.categoryId,
    name: p.name,
    shortDesc: p.shortDesc,
    description: p.description,
    highlights: p.highlights,
    material: p.material,
    price: p.price,
    comparePrice: p.comparePrice,
    images: p.images,
    sizeChart: p.sizeChart.map((r, i) => ({ ...r, key: `s${i}` })),
    tags: p.tags.join(", "),
    active: p.active,
    featured: p.featured,
    isNew: p.isNew,
    soldBase: p.soldBase,
    sort: p.sort,
    variants: sortedVars.map((v) => ({ key: `v${v.id}`, id: v.id, color: v.color, size: v.size, sku: v.sku, stock: v.stock, image: v.image, active: v.active, sort: v.sort })),
    offers: offs.map((o) => ({
      key: `o${o.id}`,
      id: o.id,
      qty: o.qty,
      price: o.price,
      comparePrice: o.comparePrice,
      freeShipping: o.freeShipping,
      label: o.label,
      gift: o.gift,
      highlight: o.highlight,
      active: o.active,
      sort: o.sort,
    })),
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title={fmt(t.products.editTitle, { code: p.code })} description={p.posProductId ? t.products.posLinked : undefined}>
        {p.posProductId ? <SyncOneButton code={p.code} /> : null}
        <a href={`/products/${p.slug}`} target="_blank" rel="noreferrer" className="btn-ghost px-3 py-2 text-sm">
          <ExternalLink className="size-4" /> {t.products.viewOnSite}
        </a>
        <Link href="/admin/products" className="btn-ghost px-3 py-2 text-sm">
          {t.products.backList}
        </Link>
      </PageHeader>
      <ProductEditor
        key={p.updatedAt.getTime()}
        initial={initial}
        categories={cats.map((c) => ({ id: c.id, name: c.name.en || c.slug }))}
        colors={cols.map((c) => ({ key: c.key, name: c.name.en || c.key, hex: c.hex }))}
      />
    </div>
  );
}
