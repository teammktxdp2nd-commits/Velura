"use client";

import Link from "next/link";
import { Phone, Mail, Truck, RotateCcw, Banknote, Package } from "lucide-react";
import { useShop } from "./providers";
import { Logo, LangSwitch } from "./header";

export function TrustStrip({ tone = "light" }: { tone?: "light" | "plain" }) {
  const { t, settings, f } = useShop();
  const items = [
    { icon: Banknote, title: t.trust.cod, sub: t.trust.codSub },
    { icon: Truck, title: t.trust.shipping, sub: f(t.trust.shippingSub, { days: settings.deliveryDays }) },
    { icon: RotateCcw, title: f(t.trust.returns, { days: settings.returnDays }), sub: t.trust.returnsSub },
    { icon: Package, title: t.trust.discreet, sub: t.trust.discreetSub },
  ];
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-4 ${tone === "light" ? "" : ""}`}>
      {items.map(({ icon: Icon, title, sub }) => (
        <div key={title} className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-sand text-cocoa">
            <Icon className="size-[18px]" strokeWidth={1.6} />
          </span>
          <div>
            <p className="text-sm font-semibold leading-tight">{title}</p>
            <p className="mt-0.5 text-xs text-mocha">{sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Footer() {
  const { t, settings, pick } = useShop();
  const social = [
    { href: settings.facebookUrl, label: "Facebook" },
    { href: settings.instagramUrl, label: "Instagram" },
    { href: settings.tiktokUrl, label: "TikTok" },
    { href: settings.messengerUrl, label: "Messenger" },
  ].filter((s) => s.href);
  return (
    <footer className="mt-20 border-t border-line bg-sand/60">
      <div className="container-v py-10">
        <TrustStrip />
      </div>
      <div className="border-t border-line">
        <div className="container-v grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-4">
            <Logo />
            <p className="max-w-xs text-sm leading-relaxed text-cocoa">{pick(settings.tagline)}</p>
            <LangSwitch />
          </div>
          <div>
            <h3 className="eyebrow mb-4">{t.nav.shop}</h3>
            <ul className="space-y-2.5 text-sm text-cocoa">
              <li><Link href="/shop" className="hover:text-espresso">{t.nav.allProducts}</Link></li>
              <li><Link href="/shop?sort=best" className="hover:text-espresso">{t.nav.bestSellers}</Link></li>
              <li><Link href="/shop?sort=new" className="hover:text-espresso">{t.nav.newArrivals}</Link></li>
              <li><Link href="/size-guide" className="hover:text-espresso">{t.nav.sizeGuide}</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="eyebrow mb-4">{t.footer.help}</h3>
            <ul className="space-y-2.5 text-sm text-cocoa">
              <li><Link href="/track" className="hover:text-espresso">{t.nav.track}</Link></li>
              <li><Link href="/policy/returns" className="hover:text-espresso">{t.footer.returns}</Link></li>
              <li><Link href="/policy/shipping" className="hover:text-espresso">{t.footer.shipping}</Link></li>
              <li><Link href="/policy/privacy" className="hover:text-espresso">{t.footer.privacy}</Link></li>
              <li><Link href="/policy/terms" className="hover:text-espresso">{t.footer.terms}</Link></li>
              <li><Link href="/about" className="hover:text-espresso">{t.footer.about}</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="eyebrow mb-4">{t.nav.contact}</h3>
            <ul className="space-y-2.5 text-sm text-cocoa">
              {settings.hotlines.map((h) => (
                <li key={h}>
                  <a href={`tel:${h}`} className="inline-flex items-center gap-2 hover:text-espresso">
                    <Phone className="size-4" /> {h}
                  </a>
                </li>
              ))}
              {settings.email && (
                <li>
                  <a href={`mailto:${settings.email}`} className="inline-flex items-center gap-2 hover:text-espresso">
                    <Mail className="size-4" /> {settings.email}
                  </a>
                </li>
              )}
            </ul>
            {social.length > 0 && (
              <>
                <h3 className="eyebrow mb-3 mt-6">{t.footer.follow}</h3>
                <div className="flex flex-wrap gap-2">
                  {social.map((s) => (
                    <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="chip">
                      {s.label}
                    </a>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="container-v py-5 text-xs text-mocha">
          © {new Date().getFullYear()} {settings.storeName}. {t.footer.rights}
        </div>
      </div>
    </footer>
  );
}
