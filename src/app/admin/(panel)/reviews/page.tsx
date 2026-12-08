import Link from "next/link";
import { and, asc, desc, eq, type SQL } from "drizzle-orm";
import { Star } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { getAdminT } from "@/lib/admin/i18n-server";
import { Empty, PageHeader, Section, Thumb, selectCls } from "@/components/admin/ui";
import { ReviewActions, ReviewForm } from "./ReviewsClient";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).nav.reviews };
}

const TABS = ["pending", "approved", "all"] as const;

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<{ tab?: string; product?: string }> }) {
  await requireUser("reviews");
  const t = await getAdminT();
  const sp = await searchParams;
  const tab = (TABS as readonly string[]).includes(sp.tab ?? "") ? (sp.tab as (typeof TABS)[number]) : "pending";
  const productId = Number(sp.product) || 0;
  const conds: SQL[] = [];
  if (tab !== "all") conds.push(eq(schema.reviews.approved, tab === "approved"));
  if (productId) conds.push(eq(schema.reviews.productId, productId));
  const [rows, products] = await Promise.all([
    db
      .select({ r: schema.reviews, code: schema.products.code, pname: schema.products.name })
      .from(schema.reviews)
      .innerJoin(schema.products, eq(schema.reviews.productId, schema.products.id))
      .where(conds.length ? and(...conds) : undefined)
      .orderBy(desc(schema.reviews.createdAt))
      .limit(300),
    db.select({ id: schema.products.id, code: schema.products.code, name: schema.products.name }).from(schema.products).orderBy(asc(schema.products.code)),
  ]);
  const productOptions = products.map((p) => ({ id: p.id, label: `${p.code} · ${p.name.en}` }));
  const tabLabel = { pending: t.reviews.pending, approved: t.reviews.approved, all: t.reviews.all };

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
      <div className="min-w-0">
        <PageHeader title={t.reviews.title} />
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {TABS.map((x) => (
            <Link key={x} href={`/admin/reviews?tab=${x}${productId ? `&product=${productId}` : ""}`} className={`chip px-3 py-1.5 text-xs ${tab === x ? "chip-active" : ""}`}>
              {tabLabel[x]}
            </Link>
          ))}
          <form action="/admin/reviews" className="ml-auto flex gap-2">
            <input type="hidden" name="tab" value={tab} />
            <select name="product" defaultValue={productId || ""} className={`${selectCls} w-auto`} aria-label={t.reviews.product}>
              <option value="">{t.reviews.allProducts}</option>
              {productOptions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
            <button className="btn-outline px-3 py-2 text-xs">{t.common.filter}</button>
          </form>
        </div>
        {!rows.length ? (
          <Empty>{t.reviews.empty}</Empty>
        ) : (
          <ul className="space-y-3">
            {rows.map(({ r, code, pname }) => (
              <li key={r.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <b>{r.name}</b>
                      <span className="flex" aria-label={`${r.rating}/5`}>
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} className={`size-4 ${n <= r.rating ? "fill-amber-400 text-amber-400" : "text-linen"}`} aria-hidden />
                        ))}
                      </span>
                      {!r.approved ? <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] text-amber-900">{t.reviews.pending}</span> : null}
                    </div>
                    <div className="text-xs text-mocha">
                      {code} · {pname.en}
                      {r.variantInfo ? ` · ${r.variantInfo}` : ""} · {formatDateTime(r.createdAt)}
                      {r.phone ? ` · ${r.phone}` : ""}
                    </div>
                  </div>
                  <ReviewActions id={r.id} approved={r.approved} />
                </div>
                {r.content ? <p className="mt-2 whitespace-pre-line text-sm text-cocoa">{r.content}</p> : null}
                {r.images.length ? (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {r.images.map((src) => (
                      <a key={src} href={src} target="_blank" rel="noreferrer">
                        <Thumb src={src} className="size-16" />
                      </a>
                    ))}
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Section title={t.reviews.add} className="h-fit xl:sticky xl:top-6">
        <ReviewForm products={productOptions} />
      </Section>
    </div>
  );
}
