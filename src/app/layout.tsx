import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { MALAYSIA_PATH_HEADER } from "@/lib/market";
import { getLang } from "@/lib/i18n/server";
import { getSettings } from "@/lib/settings";
import "./velura-fonts.css";
import "./globals.css";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: s.seo.title, template: `%s · ${s.storeName}` },
    description: s.seo.description,
    openGraph: { title: s.seo.title, description: s.seo.description, siteName: s.storeName, type: "website" },
  };
}

export const viewport: Viewport = {
  themeColor: "#faf7f2",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = (await headers()).get(MALAYSIA_PATH_HEADER) === "1" ? "ms" : await getLang();
  return (
    // Browser translate (e.g. Chrome → Vietnamese) rewrites lang/class on <html>; don't flag that as an error.
    <html data-scroll-behavior="smooth" lang={lang === "tl" ? "fil" : lang} suppressHydrationWarning>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
