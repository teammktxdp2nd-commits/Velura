"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Gift, Minus, Plus, Ruler, Truck, X, ChevronDown, ShieldCheck, Banknote, RotateCcw } from "lucide-react";
import { ProductGallery } from "./product-gallery";
import { AURA_PRODUCT, auraColorFor, auraPhoto } from "@/lib/velvet-aura";
import { useCart, useShop } from "./providers";
import { ProductCard, Stars } from "./product-card";
import { track } from "./tracking";
import { submitReview } from "@/app/actions/shop";

import type { ProductDetail } from "@/lib/catalog";
import type { SizeRow } from "@/db/schema";

type Piece = { color: string | null; size: string | null };

export function ProductView({ d, bundle }: { d: ProductDetail; bundle?: number }) {
  const { t, money, f, settings, lang } = useShop();
  const cart = useCart();
  const router = useRouter();
  const p = d.product;

  // Options: single piece + bundle offers
  const options = useMemo(
    () => [
      { id: null as number | null, qty: 1, price: p.price, comparePrice: p.comparePrice, freeShipping: false, label: "1", gift: "", highlight: false },
      ...d.offers.map((o) => ({ ...o, id: o.id as number | null })),
    ],
    [d.offers, p.price, p.comparePrice],
  );
  const defaultOpt = Math.max(0, options.findIndex((o) => o.highlight));
  const requestedOption = bundle ? options.findIndex((o) => o.qty === bundle) : -1;
  const [optIdx, setOptIdx] = useState(requestedOption >= 0 ? requestedOption : defaultOpt);
  const opt = options[optIdx];

  const stockOf = (color: string | null, size: string | null) =>
    d.variants.find((v) => v.color === color && v.size === size)?.stock ?? 0;
  const colorHasStock = (color: string) => d.variants.some((v) => v.color === color && v.stock > 0);
  const firstColor = d.colors.find((c) => colorHasStock(c.key))?.key ?? d.colors[0]?.key ?? null;

  const [selections, setSelections] = useState<Piece[]>(() =>
    Array.from({ length: Math.max(...options.map((option) => option.qty)) }, () => ({ color: firstColor, size: null })),
  );
  const pieces = selections.slice(0, opt.qty);
  const [count, setCount] = useState(1);
  const [showErrors, setShowErrors] = useState(false);
  const [sizeOpen, setSizeOpen] = useState(false);
  const [added, setAdded] = useState(false);

  const setPiece = (i: number, patch: Partial<Piece>) =>
    setSelections((previous) => previous.map((piece, index) => index === i ? { ...piece, ...patch } : piece));

  const variantIds = pieces.map((piece) =>
    d.variants.find((variant) => variant.color === piece.color && variant.size === piece.size && variant.stock > 0)?.id,
  );
  const complete = variantIds.length === opt.qty && variantIds.every(Boolean);

  const selectedShade = d.colors.find((entry) => entry.key === pieces[0]?.color);
  const curatedShade = p.code === AURA_PRODUCT
    ? auraColorFor(selectedShade?.key) ?? auraColorFor(selectedShade?.name) ?? (!selectedShade ? "be" : undefined)
    : undefined;
  const images = useMemo(() => {
    const chosen = d.variants.find((v) => v.color === selectedShade?.key && v.image)?.image;
    const list = curatedShade
      ? [...[1, 3, 4, 2, 5, 6].map((angle) => auraPhoto(curatedShade, angle)), ...p.images.filter((src) => !src.startsWith("/products/velvet-aura/") && src.startsWith("/uploads/"))]
      : [chosen, ...p.images, ...d.variants.map((v) => v.image)].filter((src): src is string => Boolean(src));
    return [...new Set(list)];
  }, [p.images, d.variants, selectedShade?.key, curatedShade]);
  const [imgIdx, setImgIdx] = useState(0);
  const imageIndex = Math.min(imgIdx, Math.max(0, images.length - 1));
  useEffect(() => {
    track("ViewContent", { value: p.price, ids: [p.code] });
    // Recently viewed
    try {
      const key = "velura_recent";
      const arr: number[] = JSON.parse(localStorage.getItem(key) || "[]");
      localStorage.setItem(key, JSON.stringify([p.id, ...arr.filter((x) => x !== p.id)].slice(0, 12)));
    } catch {}
  }, [p.id, p.code, p.price]);

  const doAdd = (goCheckout: boolean) => {
    if (!complete) {
      setShowErrors(true);
      document.getElementById("buybox")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    cart.add({ productId: p.id, offerId: opt.id, variantIds: variantIds as number[], count });
    track("AddToCart", { value: opt.price * count, ids: [p.code] });
    if (goCheckout) router.push("/checkout");
    else {
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
      cart.setOpen(true);
    }
  };


  const avg = d.card?.rating ?? 0;
  const shippingLine = opt.freeShipping
    ? t.product.freeShipping
    : settings.freeShippingThreshold && opt.price * count >= settings.freeShippingThreshold
      ? t.product.freeShipping
      : f(t.product.plusShipping, { fee: money(settings.shippingFee) });

  return (
    <>
      <div className="container-v pt-4 lg:pt-8">
        <nav className="mb-4 text-xs text-mocha" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-espresso">{t.common.home}</Link> <span className="mx-1">/</span>
          <Link href="/shop" className="hover:text-espresso">{t.nav.shop}</Link> <span className="mx-1">/</span>
          <span className="text-cocoa">{d.name}</span>
        </nav>

        <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <ProductGallery images={images} index={imageIndex} onIndex={setImgIdx} name={d.name} code={p.code} tagalog={lang === "tl"} curated={Boolean(curatedShade)} />
          </div>
          {/* Buy box */}
          <div id="buybox" className="scroll-mt-24">
            <p className="eyebrow">{p.code}</p>
            <h1 className="h-display mt-2 text-[34px] leading-[1.08] sm:text-[42px]">{d.name}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-mocha">
              {d.reviews.length > 0 && (
                <a href="#reviews" className="inline-flex items-center gap-1.5 hover:text-espresso">
                  <Stars value={avg} /> <span>{avg.toFixed(1)}</span>
                  <span>({f(t.product.reviews, { n: d.reviews.length })})</span>
                </a>
              )}
              {d.card && d.card.sold > 0 && <span>{f(t.product.sold, { n: d.card.sold.toLocaleString("en-PH") })}</span>}
            </div>
            {d.shortDesc && <p className="mt-4 text-[15px] leading-relaxed text-cocoa">{d.shortDesc}</p>}

            <div className="mt-5 flex items-baseline gap-3">
              <span className="text-3xl font-bold">{money(opt.price)}</span>
              {opt.comparePrice > opt.price && (
                <>
                  <span className="text-lg text-mocha line-through">{money(opt.comparePrice)}</span>
                  <span className="rounded-full bg-sale/10 px-2.5 py-1 text-xs font-bold text-sale">
                    {f(t.product.save, { amount: money(opt.comparePrice - opt.price) })}
                  </span>
                </>
              )}
            </div>

            {/* Bundle options */}
            {options.length > 1 && (
              <fieldset className="mt-6">
                <legend className="mb-3 text-sm font-semibold">{t.product.chooseOffer}</legend>
                <div className="space-y-2.5">
                  {options.map((o, i) => {
                    const on = i === optIdx;
                    return (
                      <label
                        key={i}
                        className={`relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-white px-4 py-3.5 transition ${on ? "border-espresso shadow-[var(--shadow-soft)]" : "border-line hover:border-taupe"}`}
                      >
                        <input type="radio" name="offer" checked={on} onChange={() => setOptIdx(i)} className="sr-only" />
                        <span className={`grid size-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-espresso bg-espresso" : "border-taupe"}`}>
                          {on && <Check className="size-3 text-cream" strokeWidth={3} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[15px] font-semibold">
                            {o.id ? o.label || `${o.qty} pcs` : lang === "tl" ? "1 piraso" : lang === "ms" ? "1 helai" : "1 piece"}
                          </span>
                          <span className="mt-0.5 block text-xs text-mocha">
                            {o.qty > 1 && f(t.product.perPiece, { price: money(Math.round(o.price / o.qty)) })}
                            {o.qty > 1 && " · "}
                            {o.freeShipping ? <span className="font-semibold text-sage">{t.product.freeShipping}</span> : f(t.product.plusShipping, { fee: money(settings.shippingFee) })}
                          </span>
                          {o.gift && (
                            <span className="mt-1 flex items-center gap-1 text-xs font-semibold text-sale">
                              <Gift className="size-3.5" /> {o.gift}
                            </span>
                          )}
                        </span>
                        <span className="text-right">
                          <span className="block text-base font-bold">{money(o.price)}</span>
                          {o.comparePrice > o.price && <span className="block text-xs text-mocha line-through">{money(o.comparePrice)}</span>}
                        </span>
                        {o.highlight && (
                          <span className="absolute -top-2.5 right-4 rounded-full bg-sale px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                            Best value
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {/* Piece pickers */}
            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">{opt.qty > 1
                  ? (lang === "tl" ? "Piliin ang kulay at size ng bawat bra" : lang === "ms" ? "Pilih warna dan saiz setiap bra" : "Choose the colour and size of each bra")
                  : `${t.product.color} & ${t.product.size}`}</p>
                <button onClick={() => setSizeOpen(true)} className="inline-flex items-center gap-1.5 text-sm font-medium text-cocoa underline underline-offset-4">
                  <Ruler className="size-4" /> {t.product.sizeGuide}
                </button>
              </div>
              {pieces.map((pc, i) => {
                const missing = showErrors && !variantIds[i];
                return (
                  <div key={i} className={`rounded-2xl border bg-white p-4 ${missing ? "border-sale" : "border-line"}`}>
                    {opt.qty > 1 && <p className="eyebrow mb-3">{f(t.product.piece, { n: i + 1 })}</p>}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="w-14 shrink-0 text-xs text-mocha">{t.product.color}</span>
                      {d.colors.map((c) => {
                        const on = pc.color === c.key;
                        const has = colorHasStock(c.key);
                        return (
                          <button
                            key={c.key}
                            onClick={() => {
                              if (i === 0 && pc.color !== c.key) setImgIdx(0);
                              setPiece(i, { color: c.key, size: pc.size && stockOf(c.key, pc.size) > 0 ? pc.size : null });
                            }}
                            disabled={!has}
                            title={c.name}
                            aria-pressed={on}
                            className={`flex items-center gap-1.5 rounded-full border py-1 pl-1 pr-3 text-xs font-medium transition disabled:opacity-35 ${on ? "border-espresso bg-sand" : "border-line hover:border-taupe"}`}
                          >
                            <span className="size-5 rounded-full border border-black/10" style={{ background: c.hex }} />
                            {c.name}
                          </button>
                        );
                      })}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span className="w-14 shrink-0 text-xs text-mocha">{t.product.size}</span>
                      {d.sizes.map((s) => {
                        const st = stockOf(pc.color, s);
                        const on = pc.size === s;
                        return (
                          <button
                            key={s}
                            onClick={() => setPiece(i, { size: s })}
                            disabled={st <= 0}
                            aria-pressed={on}
                            className={`relative min-w-12 rounded-xl border px-3 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:text-mocha/40 disabled:line-through ${on ? "border-espresso bg-espresso text-cream" : "border-line hover:border-taupe"}`}
                          >
                            {s}
                          </button>
                        );
                      })}
                    </div>
                    {pc.color && pc.size && stockOf(pc.color, pc.size) > 0 && stockOf(pc.color, pc.size) <= 10 && (
                      <p className="mt-2 text-xs font-medium text-sale">{f(t.product.lowStock, { n: stockOf(pc.color, pc.size) })}</p>
                    )}
                    {missing && <p className="mt-2 text-xs font-medium text-sale">{t.product.selectAll}</p>}
                  </div>
                );
              })}
              <p className="text-xs text-mocha">{t.product.sizeTip}</p>
            </div>

            <div className="velura-fit-note">
              <Ruler size={18} aria-hidden />
              <p>{lang === "tl" ? "Suriin muna ang size guide at piliin ang size ng bawat bra. Basahin ang patakaran sa palit at balik bago mag-order." : lang === "ms" ? "Semak panduan saiz dan pilih saiz untuk setiap bra. Baca dasar pertukaran sebelum membuat pesanan." : "Check the size guide and choose a size for each bra. Read the exchange policy before ordering."}{" "}
                <Link href="/policy/returns" className="font-semibold underline underline-offset-2">{t.footer.returns}</Link>
              </p>
            </div>

            {/* Quantity + CTA */}
            <div className="mt-6 flex items-center gap-3">
              <div className="inline-flex h-[52px] items-center rounded-full border border-line bg-white">
                <button className="p-3.5 disabled:opacity-30" disabled={count <= 1} onClick={() => setCount((c) => c - 1)} aria-label="-">
                  <Minus className="size-4" />
                </button>
                <span className="w-6 text-center font-semibold">{count}</span>
                <button className="p-3.5" onClick={() => setCount((c) => Math.min(20, c + 1))} aria-label="+">
                  <Plus className="size-4" />
                </button>
              </div>
              <button onClick={() => doAdd(false)} className="btn-outline h-[52px] flex-1">
                {added ? <Check className="size-4" /> : null}
                {added ? t.product.added : t.product.addToCart}
              </button>
            </div>
            <button onClick={() => doAdd(true)} data-store-cta="buy_now" className="btn-primary mt-3 h-[56px] w-full text-base">
              {t.product.buyNow} · {money(opt.price * count)}
            </button>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-mocha">
              <Truck className="size-3.5" /> {shippingLine}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-sand p-4 text-center text-[11px] leading-tight text-cocoa">
              <div className="flex flex-col items-center gap-1.5">
                <Banknote className="size-5" strokeWidth={1.5} /> {t.trust.cod}
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <RotateCcw className="size-5" strokeWidth={1.5} /> {f(t.trust.returns, { days: settings.returnDays })}
              </div>
              <div className="flex flex-col items-center gap-1.5">
                <ShieldCheck className="size-5" strokeWidth={1.5} /> {t.trust.discreet}
              </div>
            </div>

            {/* Details */}
            <div className="mt-8 divide-y divide-line border-y border-line">
              {d.highlights.length > 0 && (
                <Accordion title={t.product.details} defaultOpen>
                  <ul className="space-y-2">
                    {d.highlights.map((h, i) => (
                      <li key={i} className="flex gap-2.5 text-[15px] text-cocoa">
                        <Check className="mt-1 size-4 shrink-0 text-sage" /> {h}
                      </li>
                    ))}
                  </ul>
                </Accordion>
              )}
              {d.description && (
                <Accordion title={t.product.description}>
                  <div className="prose-v text-[15px] text-cocoa">
                    {d.description.split(/\n{2,}/).map((para, i) => (
                      <p key={i} className="whitespace-pre-line">{para}</p>
                    ))}
                  </div>
                  {p.material && (
                    <p className="mt-3 text-sm">
                      <span className="font-semibold">{t.product.material}:</span> <span className="text-cocoa">{p.material}</span>
                    </p>
                  )}
                </Accordion>
              )}
              <Accordion title={t.product.sizeGuide}>
                <SizeTable rows={p.sizeChart} />
              </Accordion>
              <Accordion title={t.product.shippingReturns}>
                <ul className="space-y-1.5 text-[15px] text-cocoa">
                  <li>• {t.trust.cod} – {t.trust.codSub}</li>
                  <li>• {t.trust.shipping} – {f(t.trust.shippingSub, { days: settings.deliveryDays })}</li>
                  <li>• {f(t.trust.returns, { days: settings.returnDays })} – <Link href="/policy/returns" className="underline">{t.footer.returns}</Link></li>
                  <li>• {t.trust.discreet} – {t.trust.discreetSub}</li>
                </ul>
              </Accordion>
            </div>
          </div>
        </div>

        <Reviews d={d} />

        {d.related.length > 0 && (
          <section className="mt-20">
            <h2 className="h-display mb-7 text-3xl sm:text-4xl">{t.product.related}</h2>
            <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
              {d.related.slice(0, 4).map((r) => (
                <ProductCard key={r.id} p={r} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Sticky mobile CTA */}
      <StickyBar price={opt.price * count} onBuy={() => doAdd(true)} label={t.product.buyNow} />

      {sizeOpen && (
        <Modal title={t.product.sizeGuide} onClose={() => setSizeOpen(false)}>
          <SizeTable rows={p.sizeChart} />
          <p className="mt-4 text-sm text-cocoa">{t.product.sizeTip}</p>
          <Link href="/size-guide" className="mt-4 inline-block text-sm font-semibold underline">
            {t.nav.sizeGuide} →
          </Link>
        </Modal>
      )}
    </>
  );
}

function StickyBar({ price, onBuy, label }: { price: number; onBuy: () => void; label: string }) {
  const { money } = useShop();
  const [show, setShow] = useState(false);
  useEffect(() => {
    const el = document.getElementById("buybox");
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShow(!e.isIntersecting && e.boundingClientRect.top < 0), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div
      className={`fixed inset-x-0 bottom-0 z-30 border-t border-line bg-cream/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur transition-transform lg:hidden ${show ? "translate-y-0" : "translate-y-full"}`}
    >
      <button onClick={onBuy} data-store-cta="sticky_shop" className="btn-primary h-12 w-full text-base">
        {label} · {money(price)}
      </button>
    </div>
  );
}

function Accordion({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div>
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between py-4 text-left text-sm font-semibold uppercase tracking-[0.12em]" aria-expanded={open}>
        {title}
        <ChevronDown className={`size-4 text-mocha transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && <div className="animate-fade-in pb-5">{children}</div>}
    </div>
  );
}

export function SizeTable({ rows }: { rows: SizeRow[] }) {
  const { t } = useShop();
  if (!rows.length) return <p className="text-sm text-mocha">—</p>;
  const hasBust = rows.some((r) => r.bust);
  const hasNote = rows.some((r) => r.note);
  return (
    <div className="overflow-hidden rounded-xl border border-line">
      <table className="w-full text-sm">
        <thead className="bg-sand text-left text-xs uppercase tracking-wider text-cocoa">
          <tr>
            <th className="px-4 py-2.5">{t.product.size}</th>
            <th className="px-4 py-2.5">{t.product.weight}</th>
            {hasBust && <th className="px-4 py-2.5">{t.product.bust}</th>}
            {hasNote && <th className="px-4 py-2.5" />}
          </tr>
        </thead>
        <tbody className="divide-y divide-line bg-white">
          {rows.map((r) => (
            <tr key={r.size}>
              <td className="px-4 py-2.5 font-semibold">{r.size}</td>
              <td className="px-4 py-2.5 text-cocoa">{r.weight}</td>
              {hasBust && <td className="px-4 py-2.5 text-cocoa">{r.bust}</td>}
              {hasNote && <td className="px-4 py-2.5 text-cocoa">{r.note}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    ref.current?.focus();
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 grid place-items-end sm:place-items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 animate-fade-in bg-espresso/40" onClick={onClose} />
      <div ref={ref} tabIndex={-1} className="relative max-h-[85dvh] w-full animate-slide-up overflow-y-auto rounded-t-[24px] bg-cream p-6 outline-none sm:max-w-lg sm:rounded-[24px]">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="h-display text-2xl">{title}</h2>
          <button onClick={onClose} aria-label="Close" className="-mr-2 p-2">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Reviews({ d }: { d: ProductDetail }) {
  const { t, f } = useShop();
  const [form, setForm] = useState(false);
  const [sent, setSent] = useState(false);
  const [rating, setRating] = useState(5);
  const [busy, setBusy] = useState(false);
  const avg = d.reviews.length ? d.reviews.reduce((s, r) => s + r.rating, 0) / d.reviews.length : 0;
  const [limit, setLimit] = useState(6);

  return (
    <section id="reviews" className="mt-20 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="h-display text-3xl sm:text-4xl">{t.product.customerReviews}</h2>
          {d.reviews.length > 0 && (
            <p className="mt-2 flex items-center gap-2 text-sm text-mocha">
              <Stars value={avg} /> {avg.toFixed(1)} · {f(t.product.reviews, { n: d.reviews.length })}
            </p>
          )}
        </div>
        <button onClick={() => setForm((x) => !x)} className="btn-outline px-5 py-2.5">
          {t.product.writeReview}
        </button>
      </div>

      {form && !sent && (
        <form
          className="card mt-6 grid gap-4 p-5 sm:grid-cols-2"
          onSubmit={async (e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            setBusy(true);
            const r = await submitReview({ productId: d.product.id, name: String(fd.get("name")), content: String(fd.get("content")), rating });
            setBusy(false);
            if (r.ok) setSent(true);
          }}
        >
          <div className="sm:col-span-2">
            <span className="label">★</span>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <button type="button" key={i} onClick={() => setRating(i)} className={`text-2xl ${i <= rating ? "text-taupe" : "text-linen"}`} aria-label={`${i}`}>
                  ★
                </button>
              ))}
            </div>
          </div>
          <label className="sm:col-span-2">
            <span className="label">{t.product.reviewName}</span>
            <input name="name" required minLength={2} maxLength={60} className="input" />
          </label>
          <label className="sm:col-span-2">
            <span className="label">{t.product.reviewContent}</span>
            <textarea name="content" required minLength={5} maxLength={1000} rows={4} className="input" />
          </label>
          <button disabled={busy} className="btn-primary sm:col-span-2 sm:justify-self-start">
            {t.product.reviewSubmit}
          </button>
        </form>
      )}
      {sent && <p className="mt-6 rounded-xl bg-sage/10 px-4 py-3 text-sm font-medium text-sage">{t.product.reviewThanks}</p>}

      {d.reviews.length === 0 ? (
        <p className="mt-6 text-sm text-mocha">{t.product.noReviews}</p>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {d.reviews.slice(0, limit).map((r) => (
            <article key={r.id} className="card p-5">
              <div className="flex items-center justify-between">
                <p className="font-semibold">{r.name}</p>
                <Stars value={r.rating} size={13} />
              </div>
              {r.variantInfo && <p className="mt-1 text-xs text-mocha">{r.variantInfo}</p>}
              <p className="mt-3 text-[15px] leading-relaxed text-cocoa">{r.content}</p>
              {r.images.length > 0 && (
                <div className="mt-3 flex gap-2">
                  {r.images.slice(0, 4).map((src) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={src} src={src} alt="" className="size-20 rounded-lg object-cover" />
                  ))}
                </div>
              )}
              <p className="mt-3 text-xs text-mocha">{new Date(r.createdAt).toLocaleDateString("en-PH")}</p>
            </article>
          ))}
        </div>
      )}
      {d.reviews.length > limit && (
        <div className="mt-6 text-center">
          <button onClick={() => setLimit((l) => l + 6)} className="btn-outline">
            +{d.reviews.length - limit}
          </button>
        </div>
      )}
    </section>
  );
}
