"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus, Trash2, X, Gift, Truck, ShoppingBag } from "lucide-react";
import { useCart, useShop } from "./providers";
import { useQuote } from "./use-quote";
import type { PricedLine } from "@/lib/cart-types";

export function LineErrorText({ error }: { error?: string }) {
  const { t, lang } = useShop();
  if (!error) return null;
  const msg =
    error === "stock"
      ? lang === "tl"
        ? "Kulang ang stock para sa napili"
        : lang === "ms" ? "Stok tidak mencukupi untuk pilihan ini" : "Not enough stock for this selection"
      : error === "incomplete"
        ? t.product.selectAll
        : lang === "tl"
          ? "Hindi na available ang item na ito"
          : lang === "ms" ? "Item ini tidak lagi tersedia" : "This item is no longer available";
  return <p className="mt-1 text-xs font-medium text-sale">{msg}</p>;
}

export function CartLineView({ line, editable = true }: { line: PricedLine; editable?: boolean }) {
  const { t, money } = useShop();
  const cart = useCart();
  return (
    <div className="flex gap-3 py-4">
      <Link href={`/products/${line.productSlug}`} className="shrink-0" onClick={() => cart.setOpen(false)}>
        {line.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={line.image} alt="" className="size-20 rounded-xl bg-sand object-cover" />
        ) : (
          <div className="size-20 rounded-xl bg-sand" />
        )}
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{line.productName}</p>
            <p className="text-xs font-medium text-mocha">{line.label}</p>
          </div>
          {editable && (
            <button onClick={() => cart.remove(line.key)} className="-mr-1 -mt-1 p-1 text-mocha hover:text-sale" aria-label={t.cart.remove}>
              <Trash2 className="size-4" strokeWidth={1.6} />
            </button>
          )}
        </div>
        <ul className="mt-1 space-y-0.5 text-xs text-cocoa">
          {line.pieces.map((p, i) => (
            <li key={i}>
              {line.pieces.length > 1 ? `${i + 1}. ` : ""}
              {p.colorName} · {p.size}
            </li>
          ))}
        </ul>
        {line.gift && (
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-sage">
            <Gift className="size-3.5" /> {line.gift}
          </p>
        )}
        <LineErrorText error={line.error} />
        <div className="mt-2 flex items-center justify-between">
          {editable ? (
            <div className="inline-flex items-center rounded-full border border-line">
              <button
                className="p-1.5 disabled:opacity-30"
                disabled={line.count <= 1}
                onClick={() => cart.update(line.key, { count: line.count - 1 })}
                aria-label="-"
              >
                <Minus className="size-3.5" />
              </button>
              <span className="w-6 text-center text-sm font-semibold">{line.count}</span>
              <button className="p-1.5" onClick={() => cart.update(line.key, { count: Math.min(20, line.count + 1) })} aria-label="+">
                <Plus className="size-3.5" />
              </button>
            </div>
          ) : (
            <span className="text-xs text-mocha">× {line.count}</span>
          )}
          <div className="text-right">
            {line.compareUnit > line.unitPrice && (
              <span className="mr-1.5 text-xs text-mocha line-through">{money(line.compareUnit * line.count)}</span>
            )}
            <span className="text-sm font-bold">{money(line.lineTotal)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FreeShipBar({ remaining, reached }: { remaining: number; reached: boolean }) {
  const { t, money, f, settings } = useShop();
  if (!settings.freeShippingThreshold && !reached) return null;
  const pct = reached ? 100 : Math.min(100, 100 - (remaining / settings.freeShippingThreshold) * 100);
  return (
    <div className="rounded-xl bg-sand px-4 py-3">
      <p className="flex items-center gap-2 text-xs font-medium text-cocoa">
        <Truck className="size-4" />
        {reached ? t.cart.freeShipReached : f(t.cart.freeShipProgress, { amount: money(remaining) })}
      </p>
      {settings.freeShippingThreshold > 0 && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-linen">
          <div className="h-full rounded-full bg-taupe transition-all" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

export function CartDrawer() {
  const { t, money } = useShop();
  const cart = useCart();
  const { quote } = useQuote(cart.open);

  useEffect(() => {
    document.body.style.overflow = cart.open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && cart.setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cart, cart.open]);

  if (!cart.open) return null;
  const lines = quote?.lines ?? [];

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={t.cart.title}>
      <div className="absolute inset-0 animate-fade-in bg-espresso/40" onClick={() => cart.setOpen(false)} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md animate-slide-in-right flex-col bg-cream shadow-[var(--shadow-lift)]">
        <div className="flex h-16 items-center justify-between border-b border-line px-5">
          <h2 className="h-display text-2xl">
            {t.cart.title} <span className="font-sans text-sm text-mocha">({cart.count})</span>
          </h2>
          <button onClick={() => cart.setOpen(false)} aria-label={t.nav.close} className="-mr-2 p-2">
            <X className="size-6" strokeWidth={1.5} />
          </button>
        </div>
        {cart.lines.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
            <ShoppingBag className="size-12 text-taupe" strokeWidth={1.2} />
            <p className="text-cocoa">{t.cart.empty}</p>
            <Link href="/shop" onClick={() => cart.setOpen(false)} className="btn-primary">
              {t.cart.continue}
            </Link>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto px-5">
              {quote && (
                <div className="pt-4">
                  <FreeShipBar remaining={quote.freeShipRemaining} reached={quote.freeShipping} />
                </div>
              )}
              <div className="divide-y divide-line">
                {!quote && <p className="py-8 text-center text-sm text-mocha">{t.common.loading}</p>}
                {lines.map((l) => (
                  <CartLineView key={l.key} line={l} />
                ))}
              </div>
            </div>
            {quote && (
              <div className="space-y-3 border-t border-line bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
                <div className="flex justify-between text-sm">
                  <span className="text-cocoa">{t.cart.subtotal}</span>
                  <span className="font-semibold">{money(quote.subtotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-cocoa">{t.cart.shipping}</span>
                  <span className="font-semibold">{quote.shippingFee === 0 ? <span className="text-sage">{t.cart.free}</span> : money(quote.shippingFee)}</span>
                </div>
                <Link
                  href="/checkout"
                  onClick={() => cart.setOpen(false)}
                  className={`btn-primary w-full py-4 text-base ${!quote.valid ? "pointer-events-none opacity-50" : ""}`}
                >
                  {t.cart.checkout} · {money(quote.subtotal - quote.discount + quote.shippingFee)}
                </Link>
                <button onClick={() => cart.setOpen(false)} className="w-full text-center text-sm text-mocha underline-offset-4 hover:underline">
                  {t.cart.continue}
                </button>
              </div>
            )}
          </>
        )}
      </aside>
    </div>
  );
}
