"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, ShoppingBag, X, Phone, ChevronRight } from "lucide-react";
import { useCart, useShop } from "./providers";
import { LANG_LABELS, LANGS } from "@/lib/i18n/dict";

export function Logo({ className = "" }: { className?: string }) {
  const { settings } = useShop();
  if (settings.logoUrl)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={settings.logoUrl} alt={settings.storeName} className={`h-8 w-auto ${className}`} />;
  return (
    <span className={`font-display text-[26px] font-medium uppercase leading-none tracking-[0.32em] ${className}`}>
      {settings.storeName}
    </span>
  );
}

export function AnnouncementBar() {
  const { settings, pick } = useShop();
  const items = settings.announcements.map(pick).filter(Boolean);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (items.length < 2) return;
    const id = setInterval(() => setI((x) => (x + 1) % items.length), 4000);
    return () => clearInterval(id);
  }, [items.length]);
  if (!items.length) return null;
  return (
    <div className="bg-espresso text-cream">
      <div className="container-v flex h-9 items-center justify-center text-center text-[12px] tracking-wide">
        <p key={i} className="animate-fade-in truncate">
          {items[i % items.length]}
        </p>
      </div>
    </div>
  );
}

export function LangSwitch({ compact = false }: { compact?: boolean }) {
  const { lang, switchLang, t } = useShop();
  return (
    <div className="inline-flex rounded-full border border-line bg-white p-0.5 text-xs font-semibold" role="group" aria-label={t.nav.language}>
      {LANGS.map((l) => (
        <button
          key={l}
          onClick={() => switchLang(l)}
          aria-pressed={lang === l}
          aria-label={LANG_LABELS[l]}
          className={`rounded-full px-2.5 py-1 transition ${lang === l ? "bg-espresso text-cream" : "text-cocoa hover:text-espresso"}`}
        >
          {compact ? l.toUpperCase() : LANG_LABELS[l]}
        </button>
      ))}
    </div>
  );
}

export function Header({ categories }: { categories: { slug: string; label: string }[] }) {
  const { t, settings } = useShop();
  const cart = useCart();
  const pathname = usePathname();
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [q, setQ] = useState("");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMenu(false);
    setSearch(false);
  }, [pathname]);
  useEffect(() => {
    document.body.style.overflow = menu ? "hidden" : "";
  }, [menu]);

  const nav = [
    { href: "/shop", label: t.nav.allProducts },
    { href: "/shop?sort=best", label: t.nav.bestSellers },
    { href: "/shop?sort=new", label: t.nav.newArrivals },
    ...categories.map((c) => ({ href: `/shop?category=${c.slug}`, label: c.label })),
    { href: "/size-guide", label: t.nav.sizeGuide },
  ];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    router.push(`/shop?q=${encodeURIComponent(q.trim())}`);
  };

  return (
    <>
      <header
        className={`sticky top-0 z-40 border-b bg-cream/90 backdrop-blur-md transition-shadow ${scrolled ? "border-line shadow-[0_4px_20px_rgb(46_37_33/0.05)]" : "border-transparent"}`}
      >
        <div className="container-v flex h-16 items-center gap-3 lg:h-[72px]">
          <button className="-ml-2 p-2 lg:hidden" onClick={() => setMenu(true)} aria-label={t.nav.menu}>
            <Menu className="size-6" strokeWidth={1.5} />
          </button>
          <Link href="/" className="shrink-0 max-lg:absolute max-lg:left-1/2 max-lg:-translate-x-1/2" aria-label={settings.storeName}>
            <Logo />
          </Link>
          <nav className="ml-10 hidden items-center gap-7 text-[13px] font-medium uppercase tracking-[0.12em] text-cocoa lg:flex">
            {nav.slice(0, 5).map((n) => (
              <Link key={n.href} href={n.href} className="relative py-2 transition hover:text-espresso">
                {n.label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <form action="/market/my" method="post">
              <button type="submit" aria-label="Switch country to Malaysia" className="rounded-full border border-line px-2 py-1 text-xs font-semibold hover:bg-sand">MY</button>
            </form>
            <div className="hidden sm:block">
              <LangSwitch compact />
            </div>
            <button className="p-2" onClick={() => setSearch((s) => !s)} aria-label={t.nav.search}>
              <Search className="size-[22px]" strokeWidth={1.5} />
            </button>
            <button className="relative -mr-2 p-2" onClick={() => cart.setOpen(true)} aria-label={t.nav.cart}>
              <ShoppingBag className="size-[22px]" strokeWidth={1.5} />
              {cart.count > 0 && (
                <span className="absolute right-0.5 top-0.5 grid min-w-[18px] place-items-center rounded-full bg-sale px-1 text-[10px] font-bold leading-[18px] text-white">
                  {cart.count}
                </span>
              )}
            </button>
          </div>
        </div>
        {search && (
          <div className="animate-fade-in border-t border-line bg-cream">
            <form onSubmit={submit} className="container-v flex items-center gap-3 py-3">
              <Search className="size-5 text-mocha" strokeWidth={1.5} />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t.nav.searchPlaceholder}
                className="flex-1 bg-transparent py-2 text-base outline-none placeholder:text-mocha/60"
              />
              <button type="button" onClick={() => setSearch(false)} aria-label={t.nav.close} className="p-1">
                <X className="size-5" strokeWidth={1.5} />
              </button>
            </form>
          </div>
        )}
      </header>

      {menu && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-espresso/40" onClick={() => setMenu(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-[86%] max-w-sm animate-slide-in-left flex-col bg-cream">
            <div className="flex h-16 items-center justify-between border-b border-line px-5">
              <Logo />
              <button onClick={() => setMenu(false)} aria-label={t.nav.close} className="-mr-2 p-2">
                <X className="size-6" strokeWidth={1.5} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-5 py-3">
              {nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="flex items-center justify-between border-b border-line/70 py-4 text-[15px] font-medium"
                >
                  {n.label}
                  <ChevronRight className="size-4 text-mocha" />
                </Link>
              ))}
              <Link href="/track" className="flex items-center justify-between border-b border-line/70 py-4 text-[15px] font-medium">
                {t.nav.track}
                <ChevronRight className="size-4 text-mocha" />
              </Link>
            </nav>
            <div className="space-y-4 border-t border-line p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-mocha">{t.nav.language}</span>
                <LangSwitch />
              </div>
              {settings.hotlines[0] && (
                <a href={`tel:${settings.hotlines[0]}`} className="flex items-center gap-2 text-sm font-medium">
                  <Phone className="size-4" /> {settings.hotlines[0]}
                </a>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
