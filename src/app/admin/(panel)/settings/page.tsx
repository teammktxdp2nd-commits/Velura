import { requireUser } from "@/lib/auth";
import { getSettings, type StoreSettings } from "@/lib/settings";
import { getAdminT } from "@/lib/admin/i18n-server";
import { PageHeader } from "@/components/admin/ui";
import { getLiveCoupon } from "@/lib/pricing";
import { SettingsEditor } from "./SettingsEditor";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).nav.settings };
}

export default async function SettingsPage() {
  await requireUser("settings");
  const t = await getAdminT();
  const settings: Omit<StoreSettings, "currencySymbol"> & { currencySymbol?: string } = { ...(await getSettings()) };
  delete settings.currencySymbol;
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t.settings.title} description={t.settings.desc} />
      <div className="card mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <h2 className="font-semibold">Banner trang bán hàng</h2>
          <p className="text-sm text-mocha">Ảnh, tiêu đề và ưu đãi trên trang Velura Intimates.</p>
        </div>
        <a className="btn-outline" href="/admin/settings/storefront">Chỉnh giao diện trang bán hàng</a>
      </div>
      <SettingsEditor initial={settings} promoLive={!!(await getLiveCoupon(settings.promo.code))} />
    </div>
  );
}
