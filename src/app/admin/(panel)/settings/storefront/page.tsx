import { and, eq, inArray } from "drizzle-orm";
import { PageHeader } from "@/components/admin/ui";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { STOREFRONT_CODES } from "@/lib/storefront-banner";
import { StorefrontBannerEditor } from "./StorefrontBannerEditor";

export const metadata = { title: "Banner trang bán hàng" };

export default async function StorefrontSettingsPage() {
  await requireUser("settings");
  const [settings, products] = await Promise.all([
    getSettings(),
    db.select({ id: schema.products.id, code: schema.products.code, name: schema.products.name })
      .from(schema.products)
      .where(and(inArray(schema.products.code, [...STOREFRONT_CODES]), eq(schema.products.active, true))),
  ]);
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Banner trang bán hàng" description="Chỉnh slide mở đầu của trang Velura Intimates." />
      <StorefrontBannerEditor initial={settings.storefrontBanner} products={products} />
    </div>
  );
}
