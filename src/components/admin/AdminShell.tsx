"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  BarChart3,
  MousePointerClick,
  ClipboardList,
  Package,
  Shirt,
  Users,
  TicketPercent,
  Star,
  UserCog,
  Settings,
  LogOut,
  Menu,
  X,
  KeyRound,
} from "lucide-react";
import { useT } from "./I18nProvider";
import { LangSwitch } from "./LangSwitch";

type NavKey = "dashboard" | "analytics" | "orders" | "warehouse" | "products" | "customers" | "coupons" | "reviews" | "users" | "settings";
const NAV: { section: NavKey; href: string; short?: "shortOrders" | "shortCustomers" | "shortCoupons"; icon: typeof BarChart3 }[] = [
  { section: "dashboard", href: "/admin", icon: BarChart3 },
  { section: "analytics", href: "/admin/analytics", icon: MousePointerClick },
  { section: "orders", href: "/admin/orders", short: "shortOrders", icon: ClipboardList },
  { section: "warehouse", href: "/admin/warehouse", icon: Package },
  { section: "products", href: "/admin/products", icon: Shirt },
  { section: "customers", href: "/admin/customers", short: "shortCustomers", icon: Users },
  { section: "coupons", href: "/admin/coupons", short: "shortCoupons", icon: TicketPercent },
  { section: "reviews", href: "/admin/reviews", icon: Star },
  { section: "users", href: "/admin/users", icon: UserCog },
  { section: "settings", href: "/admin/settings", icon: Settings },
];

export function AdminShell({
  sections,
  userName,
  role,
  pending,
  logout,
  children,
}: {
  sections: string[];
  userName: string;
  role: "admin" | "sale" | "warehouse" | "cs";
  pending: number;
  logout: () => Promise<void>;
  children: React.ReactNode;
}) {
  const t = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }
  const items = NAV.filter((n) => sections.includes(n.section));
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/"));

  const navList = (
    <nav className="flex flex-col gap-0.5" aria-label={t.nav.mainNav}>
      {items.map((n) => {
        const active = isActive(n.href);
        const Icon = n.icon;
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
              active ? "bg-espresso text-cream" : "text-cocoa hover:bg-sand"
            }`}
          >
            <Icon className="size-[18px] shrink-0" aria-hidden />
            <span className="flex-1">{t.nav[n.section]}</span>
            {n.section === "orders" && pending > 0 ? (
              <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${active ? "bg-cream text-espresso" : "bg-sale text-white"}`}>
                {pending > 999 ? "999+" : pending}
              </span>
            ) : null}
          </Link>
        );
      })}
      {items.some((n) => n.section === "orders") ? (
        <Link href="/admin/orders?market=my" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-cocoa hover:bg-sand">
          <ClipboardList className="size-[18px] shrink-0" aria-hidden /> Đơn Malaysia
        </Link>
      ) : null}
    </nav>
  );

  const userBox = (
    <div className="border-t border-line pt-3">
      <div className="flex items-center justify-between gap-2 px-3">
        <div className="min-w-0 truncate text-sm font-medium text-espresso">{userName}</div>
        <LangSwitch />
      </div>
      <div className="px-3 text-xs text-mocha">{t.roles[role]}</div>
      <Link href="/admin/account" className="mt-2 flex items-center gap-3 rounded-xl px-3 py-2 text-sm text-cocoa hover:bg-sand">
        <KeyRound className="size-4" aria-hidden /> {t.nav.changePassword}
      </Link>
      <form action={logout}>
        <button type="submit" className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-cocoa hover:bg-sand">
          <LogOut className="size-4" aria-hidden /> {t.nav.logout}
        </button>
      </form>
    </div>
  );

  const brand = (
    <Link href="/admin" className="flex items-baseline gap-1.5 px-3">
      <span className="font-display text-2xl font-semibold tracking-tight text-espresso">Velura</span>
      <span className="text-xs font-semibold uppercase tracking-[0.2em] text-mocha">{t.nav.admin}</span>
    </Link>
  );

  const bottom = items.slice(0, 4);

  return (
    <div className="min-h-dvh bg-cream lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-5 border-r border-line bg-white/70 px-3 py-5 lg:flex print:hidden">
        {brand}
        <div className="flex-1 overflow-y-auto">{navList}</div>
        {userBox}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-cream/95 px-3 backdrop-blur lg:hidden print:hidden">
        <button type="button" className="rounded-lg p-2 hover:bg-sand" onClick={() => setOpen(true)} aria-label={t.nav.openMenu}>
          <Menu className="size-5" />
        </button>
        {brand}
        <LangSwitch />
      </header>

      {/* Mobile drawer */}
      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden print:hidden" role="dialog" aria-modal="true" aria-label={t.nav.more}>
          <button type="button" className="absolute inset-0 animate-fade-in bg-espresso/40" onClick={() => setOpen(false)} aria-label={t.nav.closeMenu} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] animate-slide-in-left flex-col gap-5 bg-cream px-3 py-4 shadow-lift">
            <div className="flex items-center justify-between">
              {brand}
              <button type="button" className="rounded-lg p-2 hover:bg-sand" onClick={() => setOpen(false)} aria-label={t.nav.closeMenu}>
                <X className="size-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{navList}</div>
            {userBox}
          </div>
        </div>
      ) : null}

      <main className="min-w-0 flex-1 px-3 pb-24 pt-4 sm:px-5 lg:px-8 lg:pb-10 lg:pt-6 print:p-0">{children}</main>

      {/* Mobile bottom nav */}
      {bottom.length > 1 ? (
        <nav
          className="fixed inset-x-0 bottom-0 z-30 grid border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden print:hidden"
          style={{ gridTemplateColumns: `repeat(${bottom.length + 1}, minmax(0, 1fr))` }}
          aria-label={t.nav.quickNav}
        >
          {bottom.map((n) => {
            const Icon = n.icon;
            const active = isActive(n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] ${active ? "text-espresso" : "text-mocha"}`}
              >
                <Icon className={`size-5 ${active ? "stroke-[2.4]" : ""}`} aria-hidden />
                {n.short ? t.nav[n.short] : t.nav[n.section]}
                {n.section === "orders" && pending > 0 ? (
                  <span className="absolute right-[22%] top-1 rounded-full bg-sale px-1.5 text-[10px] font-semibold text-white">{pending > 99 ? "99+" : pending}</span>
                ) : null}
              </Link>
            );
          })}
          <button type="button" onClick={() => setOpen(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-mocha">
            <Menu className="size-5" aria-hidden />
            {t.nav.more}
          </button>
        </nav>
      ) : null}
    </div>
  );
}
