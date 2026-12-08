import "../velura-store.css";
import { ShopProviders } from "@/components/shop/providers";
import { AnnouncementBar, Header } from "@/components/shop/header";
import { Footer } from "@/components/shop/footer";
import { StoreAnalytics } from "@/components/shop/store-analytics";
import { CartDrawer } from "@/components/shop/cart-drawer";
import { FloatingContact, Pixels, UtmCapture } from "@/components/shop/tracking";
import { getLang } from "@/lib/i18n/server";
import { getSettings } from "@/lib/settings";
import { toPublicSettings } from "@/lib/public-settings";
import { getCategories } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [lang, settings] = await Promise.all([getLang(), getSettings()]);
  const categories = await getCategories(lang, { nonEmpty: true });
  return (
    <ShopProviders lang={lang} settings={toPublicSettings(settings)}>
      <AnnouncementBar />
      <Header categories={categories.map((c) => ({ slug: c.slug, label: c.label }))} />
      <main>{children}</main>
      <Footer />
      <CartDrawer />
      <FloatingContact />
      <UtmCapture />
      <StoreAnalytics />
      <Pixels />
    </ShopProviders>
  );
}
