import Link from "next/link";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { getAdminT } from "@/lib/admin/i18n-server";
import { PageHeader } from "@/components/admin/ui";
import { ColorsEditor } from "./ColorsEditor";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).colors.title };
}

export default async function ColorsPage() {
  await requireUser("products");
  const t = await getAdminT();
  const rows = await db.select().from(schema.colors).orderBy(asc(schema.colors.sort), asc(schema.colors.key));
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.colors.title} description={t.colors.desc}>
        <Link href="/admin/products" className="btn-ghost px-3 py-2 text-sm">
          {t.products.backList}
        </Link>
      </PageHeader>
      <ColorsEditor
        key={rows.map((r) => `${r.id}:${r.key}:${r.hex}:${r.sort}`).join("|")}
        initial={rows.map((c) => ({ key: `c${c.id}`, id: c.id, code: c.key, en: c.name.en, tl: c.name.tl, hex: /^#[0-9a-f]{6}$/i.test(c.hex) ? c.hex : "#cccccc" }))}
      />
    </div>
  );
}
