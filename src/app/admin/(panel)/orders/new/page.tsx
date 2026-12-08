import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { variantCatalog } from "@/lib/admin/orders";
import { PH_PROVINCES } from "@/lib/ph-provinces";
import { PageHeader } from "@/components/admin/ui";
import { getAdminT } from "@/lib/admin/i18n-server";
import { ManualOrderForm } from "./ManualOrderForm";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getAdminT()).manual.title };
}

export default async function NewOrderPage() {
  await requireUser("orders");
  const [catalog, settings, t] = await Promise.all([variantCatalog(), getSettings(), getAdminT()]);
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={t.manual.title} description={t.manual.desc}>
        <Link href="/admin/orders" className="btn-ghost px-4 py-2 text-sm">
          {t.manual.backList}
        </Link>
      </PageHeader>
      <ManualOrderForm catalog={catalog} provinces={[...PH_PROVINCES]} defaultShipping={settings.shippingFee} />
    </div>
  );
}
