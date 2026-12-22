"use client";

import { ShoppingBag } from "lucide-react";
import { CartLineView, FreeShipBar } from "./cart-drawer";
import { useCart, useShop } from "./providers";
import { useQuote } from "./use-quote";

export function CartPageContent() {
  const { t, money, lang } = useShop();
  const cart = useCart();
  const { quote, loading, failed } = useQuote();
  const byKey = new Map(quote?.lines.map((line) => [line.key, line]));
  const back = lang === "ms" ? "/shop" : "/storefront/index.html#collection";
  return (
    <div className="container-v mx-auto max-w-6xl py-9 lg:py-14">
      <h1 className="h-display mb-6 text-4xl sm:text-5xl">{t.cart.title} <span className="text-base text-mocha">({cart.count})</span></h1>
      {!cart.ready ? <p role="status">{t.common.loading}</p> : !cart.lines.length ? (
        <div className="card flex flex-col items-center gap-4 p-10 text-center">
          <ShoppingBag aria-hidden="true" className="size-11 text-taupe" />
          <p>{t.cart.empty}</p>
          <a className="btn-primary" href={back}>{t.cart.continue}</a>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
          <div className="card divide-y divide-line px-5">
            {quote ? cart.lines.map((saved) => {
              const line = byKey.get(saved.key);
              return line ? <CartLineView key={saved.key} line={line} /> : (
                <div key={saved.key} className="flex items-center justify-between gap-2 py-4">
                  <p>{lang === "tl" ? "Hindi na available ang item na ito." : lang === "ms" ? "Item ini tidak lagi tersedia." : "This item is no longer available."}</p>
                  <button className="btn-outline" type="button" onClick={() => cart.remove(saved.key)}>{t.cart.remove}</button>
                </div>
              );
            }) : <p className="py-5 text-sm" role="status">{failed
              ? (lang === "tl" ? "Hindi na-update ang bag. I-reload ang page." : lang === "ms" ? "Troli anda tidak dapat dikemas kini. Muat semula halaman untuk mencuba lagi." : "Could not refresh your bag. Reload the page to try again.")
              : t.common.loading}</p>}
          </div>
          <aside className="card self-start p-5">
            <h2 className="h-display mb-3 text-2xl">{t.checkout.summary}</h2>
            {quote && (
              <>
                <FreeShipBar remaining={quote.freeShipRemaining} reached={quote.freeShipping} />
                <dl className="my-4 grid grid-cols-[1fr_auto] gap-y-2 text-sm">
                  <dt>{t.cart.subtotal}</dt><dd>{money(quote.subtotal)}</dd>
                  {quote.discount > 0 && <><dt>{t.cart.discount}</dt><dd>−{money(quote.discount)}</dd></>}
                  <dt>{t.cart.shipping}</dt><dd>{quote.shippingFee ? money(quote.shippingFee) : t.cart.free}</dd>
                  <dt className="font-semibold">{t.cart.total}</dt><dd className="font-semibold">{money(quote.total)}</dd>
                </dl>
              </>
            )}
            {quote?.valid && !loading && !failed
              ? <a className="btn-primary w-full" href="/checkout">{t.cart.checkout}</a>
              : <button className="btn-primary w-full opacity-60" disabled>{t.cart.checkout}</button>}
            <a className="mt-4 block text-center text-sm underline underline-offset-2" href={back}>{t.cart.continue}</a>
          </aside>
        </div>
      )}
    </div>
  );
}
