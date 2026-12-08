import type { Metadata } from "next";
import { getAdminLang } from "@/lib/admin/i18n-server";
import { AdminI18nProvider } from "@/components/admin/I18nProvider";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Velura Admin", template: "%s · Velura Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminRootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getAdminLang();
  return (
    <div lang={lang}>
      <AdminI18nProvider lang={lang}>{children}</AdminI18nProvider>
    </div>
  );
}
