import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { getAdminT } from "@/lib/admin/i18n-server";
import { PageHeader } from "@/components/admin/ui";
import { CategoriesEditor } from "./CategoriesEditor";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).categories.title };
}

export default async function CategoriesPage() {
  await requireUser("products");
  const t = await getAdminT();
  const rows = await db.select().from(schema.categories).orderBy(asc(schema.categories.sort), asc(schema.categories.id));
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.categories.title}>
        <Link href="/admin/products" className="btn-ghost px-3 py-2 text-sm">
          {t.products.backList}
        </Link>
      </PageHeader>
      <CategoriesEditor
        key={rows.map((r) => `${r.id}:${r.slug}:${r.sort}:${r.active}`).join("|")}
        initial={rows.map((c) => ({ key: `c${c.id}`, id: c.id, slug: c.slug, en: c.name.en, tl: c.name.tl, image: c.image ?? "", active: c.active }))}
      />
    </div>
  );
}
