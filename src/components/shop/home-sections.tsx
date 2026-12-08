"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, Gift } from "lucide-react";
import { useCart, useShop } from "./providers";
import { ProductCard, Stars } from "./product-card";
import type { ProductCard as Card } from "@/lib/catalog";
import type { HeroSlide, FaqItem } from "@/lib/settings";
import type { PromoView } from "@/lib/promo";

export function Hero({ slides, fallbackImages }: { slides: HeroSlide[]; fallbackImages: string[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (slides.length < 2) return;
    const id = setInterval(() => setI((x) => (x + 1) % slides.length), 6000);
    return () => clearInterval(id);
  }, [slides.length]);
  const s = slides[i];
  if (!s) return null;
  const hasImage = !!s.image;

  return (
    <section className="relative overflow-hidden bg-sand">
      {hasImage ? (
        <div className="relative h-[82svh] max-h-[720px] min-h-[520px] md:h-[78vh]">
          <picture>
            {s.mobileImage && <source media="(max-width: 767px)" srcSet={s.mobileImage} />}
            <img key={s.image} src={s.image} alt="" className="absolute inset-0 size-full animate-fade-in object-cover object-top md:object-center" />
          </picture>
          {/* Soft cream wash so dark text stays readable on light banners */}
          <div className="absolute inset-0 bg-gradient-to-t from-cream via-cream/40 to-transparent md:bg-gradient-to-r md:from-cream/85 md:via-cream/30 md:to-transparent" />
          <div className="container-v relative flex h-full items-end pb-14 md:items-center md:pb-0">
            <HeroText s={s} k={i} />
          </div>
        </div>
      ) : (
        <div className="container-v grid items-center gap-10 py-14 md:grid-cols-2 md:py-20">
          <HeroText s={s} k={i} />
          <div className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-3">
            {[0, 1].map((k) => (
              <div key={k} className={`aspect-[3/4] overflow-hidden rounded-[28px] bg-linen ${k === 1 ? "mt-10" : ""}`}>
                {fallbackImages[k] && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={fallbackImages[k]} alt="" className="size-full object-cover" />
                )}
              </div>
            ))}
            <div className="absolute -bottom-4 -left-4 hidden rounded-2xl bg-white px-4 py-3 shadow-[var(--shadow-soft)] sm:block">
              <p className="font-display text-3xl leading-none">L–3XL</p>
              <p className="text-xs text-mocha">45–90 kg</p>
            </div>
          </div>
        </div>
      )}
      {slides.length > 1 && (
        <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-2">
          {slides.map((_, k) => (
            <button
              key={k}
              onClick={() => setI(k)}
              aria-label={`Slide ${k + 1}`}
              className={`h-1.5 rounded-full transition-all ${k === i ? "w-8 bg-espresso" : "w-3 bg-espresso/30"}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}


function HeroText({ s, k, light = false }: { s: HeroSlide; k: number; light?: boolean }) {
  const { pick } = useShop();
  return (
    <div key={k} className={`max-w-xl animate-slide-up ${light ? "text-cream" : ""}`}>
      <p className={`eyebrow mb-4 ${light ? "text-cream/80" : ""}`}>Velura · Intimates</p>
      <h1 className={`font-display text-[44px] font-medium leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl ${light ? "text-cream" : "text-espresso"}`}>
        {pick(s.title)}
      </h1>
      <p className={`mt-5 max-w-md text-base leading-relaxed sm:text-lg ${light ? "text-cream/90" : "text-cocoa"}`}>{pick(s.subtitle)}</p>
      {pick(s.cta) && (
        <Link href={s.link || "/shop"} className={`mt-8 ${light ? "btn bg-cream text-espresso hover:bg-white" : "btn-primary"} px-8 py-4`}>
          {pick(s.cta)} <ArrowRight className="size-4" />
        </Link>
      )}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, href, linkLabel }: { eyebrow?: string; title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="mb-7 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="h-display text-3xl sm:text-4xl">{title}</h2>
      </div>
      {href && (
        <Link href={href} className="shrink-0 text-sm font-semibold text-cocoa underline-offset-4 hover:text-espresso hover:underline">
          {linkLabel} →
        </Link>
      )}
    </div>
  );
}

export function ProductRail({ products }: { products: Card[] }) {
  const [el, setEl] = useState<HTMLDivElement | null>(null);
  const scroll = (dir: number) => el?.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" });
  if (!products.length) return null;
  if (products.length <= 4)
    return (
      <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 lg:grid-cols-4">
        {products.map((p, i) => (
          <ProductCard key={p.id} p={p} priority={i < 2} />
        ))}
      </div>
    );
  return (
    <div className="relative">
      <div ref={setEl} className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 sm:gap-5">
        {products.map((p) => (
          <div key={p.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23.5%]">
            <ProductCard p={p} />
          </div>
        ))}
      </div>
      <button onClick={() => scroll(-1)} aria-label="Previous" className="absolute -left-4 top-[38%] hidden size-10 place-items-center rounded-full bg-white shadow-[var(--shadow-soft)] lg:grid">
        <ChevronLeft className="size-5" />
      </button>
      <button onClick={() => scroll(1)} aria-label="Next" className="absolute -right-4 top-[38%] hidden size-10 place-items-center rounded-full bg-white shadow-[var(--shadow-soft)] lg:grid">
        <ChevronRight className="size-5" />
      </button>
    </div>
  );
}

export function BundleBanner({ product, image }: { image?: string; product?: Card & { offers: { qty: number; price: number; comparePrice: number; gift: string }[] } }) {
  const { t, money, f } = useShop();
  if (!product || !product.offers.length) return null;
  return (
    <section className="container-v mt-20">
      <div className="grid overflow-hidden rounded-[28px] bg-espresso text-cream md:grid-cols-2">
        <div className="p-8 sm:p-12">
          <p className="eyebrow text-taupe">{t.nav.bundles}</p>
          <h2 className="mt-3 font-display text-4xl font-medium leading-tight sm:text-5xl">{t.home.bundleTitle}</h2>
          <p className="mt-4 max-w-md text-cream/80">{t.home.bundleText}</p>
          <div className="mt-8 space-y-3">
            {product.offers.map((o) => (
              <div key={o.qty} className="flex items-center justify-between gap-4 rounded-2xl border border-cream/15 px-5 py-4">
                <div>
                  <p className="font-semibold">
                    {o.qty} × {product.name}
                  </p>
                  {o.gift && <p className="text-xs text-taupe">+ {o.gift}</p>}
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl">{money(o.price)}</p>
                  <p className="text-xs text-cream/60">{f(t.product.perPiece, { price: money(Math.round(o.price / o.qty)) })}</p>
                </div>
              </div>
            ))}
          </div>
          <Link href={`/products/${product.slug}`} className="btn mt-8 bg-cream px-8 py-4 text-espresso hover:bg-white">
            {t.product.chooseOffer} <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="relative min-h-[280px] bg-cocoa">
          {(image || product.images[0]) && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image || product.images[0]} alt="" className="absolute inset-0 size-full object-cover object-right" />
          )}
        </div>
      </div>
    </section>
  );
}


/** Coupon block on the homepage. One tap puts the code into the cart. */
export function PromoBanner({ promo, inline = false }: { promo: PromoView | null; inline?: boolean }) {
  const { t } = useShop();
  const cart = useCart();
  if (!promo) return null;
  const applied = cart.coupon.toUpperCase() === promo.code;
  return (
    <section className={inline ? "mb-8" : "container-v mt-12"}>
      <div className="flex flex-col items-center gap-5 rounded-[28px] border border-dashed border-taupe bg-linen px-6 py-8 text-center md:flex-row md:justify-between md:px-10 md:text-left">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-full bg-espresso text-cream max-md:hidden">
            <Gift className="size-6" />
          </span>
          <div>
            <p className="eyebrow">{promo.title}</p>
            <p className="mt-1 font-display text-3xl font-medium leading-tight text-espresso sm:text-4xl">{promo.headline}</p>
            {promo.text && <p className="mt-1 text-sm text-cocoa">{promo.text}</p>}
            {promo.notes.length > 0 && <p className="mt-1 text-xs text-mocha">{promo.notes.join(" · ")}</p>}
          </div>
        </div>
        <div className="flex flex-col items-center gap-2 sm:flex-row">
          <span className="rounded-full border-2 border-espresso bg-white px-5 py-2.5 font-mono text-lg font-bold tracking-[0.2em] text-espresso">{promo.code}</span>
          <button
            type="button"
            onClick={() => cart.setCoupon(promo.code)}
            disabled={applied}
            className={applied ? "btn bg-sage px-6 py-3 text-white" : "btn-primary px-6 py-3"}
          >
            {applied ? (
              <>
                <Check className="size-4" /> {t.home.promoApplied}
              </>
            ) : (
              t.home.promoApply
            )}
          </button>
        </div>
      </div>
    </section>
  );
}

export function ReviewWall({ reviews }: { reviews: { id: number; name: string; rating: number; content: string; product: string }[] }) {
  const { t } = useShop();
  if (!reviews.length) return null;
  return (
    <section className="container-v mt-20">
      <SectionHeading title={t.home.reviews} />
      <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4">
        {reviews.map((r) => (
          <figure key={r.id} className="card w-[82%] shrink-0 snap-start p-6 sm:w-[46%] lg:w-[31%]">
            <Stars value={r.rating} />
            <blockquote className="mt-3 line-clamp-5 text-[15px] leading-relaxed text-cocoa">“{r.content}”</blockquote>
            <figcaption className="mt-4 text-sm">
              <span className="font-semibold">{r.name}</span>
              <span className="text-mocha"> · {r.product}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function Faq({ items }: { items: FaqItem[] }) {
  const { t, pick } = useShop();
  const [open, setOpen] = useState<number | null>(0);
  if (!items.length) return null;
  return (
    <section className="container-v mt-20 max-w-3xl">
      <h2 className="h-display mb-8 text-center text-3xl sm:text-4xl">{t.home.faq}</h2>
      <div className="divide-y divide-line border-y border-line">
        {items.map((it, i) => (
          <div key={i}>
            <button
              onClick={() => setOpen(open === i ? null : i)}
              className="flex w-full items-center justify-between gap-4 py-5 text-left text-[15px] font-semibold"
              aria-expanded={open === i}
            >
              {pick(it.q)}
              <ChevronDown className={`size-5 shrink-0 text-mocha transition ${open === i ? "rotate-180" : ""}`} />
            </button>
            {open === i && <p className="animate-fade-in pb-5 text-[15px] leading-relaxed text-cocoa">{pick(it.a)}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}
