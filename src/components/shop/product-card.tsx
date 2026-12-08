"use client";

import Link from "next/link";
import { AURA_PRODUCT, auraPhoto } from "@/lib/velvet-aura";
import { Star } from "lucide-react";
import { useShop } from "./providers";
import type { ProductCard as Card } from "@/lib/catalog";
import { discountPercent } from "@/lib/format";

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value.toFixed(1)} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          style={{ width: size, height: size }}
          className={i <= Math.round(value) ? "fill-taupe text-taupe" : "fill-linen text-linen"}
        />
      ))}
    </span>
  );
}

export function ImagePlaceholder({ label, className = "" }: { label?: string; className?: string }) {
  const { settings } = useShop();
  return (
    <div className={`grid place-items-center bg-gradient-to-br from-sand to-linen ${className}`}>
      <span className="font-display text-xl uppercase tracking-[0.3em] text-taupe">{label || settings.storeName}</span>
    </div>
  );
}

export function ProductCard({ p, priority = false }: { p: Card; priority?: boolean }) {
  const { t, money, f } = useShop();
  const off = discountPercent(p.price, p.comparePrice);
  const [img1, img2] = p.code === AURA_PRODUCT ? [auraPhoto("be", 3), auraPhoto("nau-xam", 1)] : p.images;
  return (
    <Link href={`/products/${p.slug}`} className="group block" data-store-cta="product_card">
      <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-sand">
        {img1 ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={img1}
              alt={p.name}
              loading={priority ? "eager" : "lazy"}
              className={`size-full object-cover transition duration-700 group-hover:scale-[1.03] ${img2 ? "group-hover:opacity-0" : ""}`}
            />
            {img2 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img2} alt="" loading="lazy" className="absolute inset-0 size-full object-cover opacity-0 transition duration-700 group-hover:opacity-100" />
            )}
          </>
        ) : (
          <ImagePlaceholder label={p.code} className="size-full" />
        )}
        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {off > 0 && <span className="rounded-full bg-sale px-2.5 py-1 text-[11px] font-bold text-white">{f(t.product.off, { n: off })}</span>}
          {p.isNew && <span className="rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider">New</span>}
        </div>
        {!p.inStock && (
          <div className="absolute inset-x-0 bottom-0 bg-espresso/70 py-2 text-center text-xs font-semibold uppercase tracking-wider text-cream">
            {t.product.outOfStock}
          </div>
        )}
        {p.hasFreeShipOffer && p.inStock && (
          <div className="absolute bottom-2.5 left-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-cocoa backdrop-blur">
            {t.product.freeShipping}*
          </div>
        )}
      </div>
      <div className="mt-3 space-y-1.5 px-0.5">
        <div className="flex items-center gap-1.5">
          {p.colors.slice(0, 5).map((c) => (
            <span key={c.key} title={c.name} className="size-3.5 rounded-full border border-black/10" style={{ background: c.hex }} />
          ))}
          {p.colors.length > 5 && <span className="text-[11px] text-mocha">+{p.colors.length - 5}</span>}
          <span className="ml-auto text-[11px] text-mocha">{p.sizes.length > 1 ? `${p.sizes[0]}–${p.sizes[p.sizes.length - 1]}` : p.sizes[0]}</span>
        </div>
        <h3 className="line-clamp-2 text-[14px] font-medium leading-snug text-espresso sm:text-[15px]">{p.name}</h3>
        <div className="flex items-baseline gap-2">
          <span className="text-[15px] font-bold">{money(p.price)}</span>
          {p.comparePrice > p.price && <span className="text-xs text-mocha line-through">{money(p.comparePrice)}</span>}
        </div>
        {p.bestPerPiece < p.price && (
          <p className="text-xs font-medium text-sale">{f(t.product.perPiece, { price: money(p.bestPerPiece) })} · Bundle</p>
        )}
        <div className="flex items-center gap-2 text-[11px] text-mocha">
          {p.reviewCount > 0 && (
            <>
              <Stars value={p.rating} size={11} />
              <span>({p.reviewCount})</span>
            </>
          )}
          {p.sold > 0 && <span>{f(t.product.sold, { n: p.sold.toLocaleString("en-PH") })}</span>}
        </div>
      </div>
    </Link>
  );
}
