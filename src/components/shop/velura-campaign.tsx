"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowDown, ArrowRight, ArrowUpRight, Banknote, Gift, RotateCcw, Ruler, ShieldCheck, Truck } from "lucide-react";
import { AURA_COLORS, auraPhoto } from "@/lib/velvet-aura";
import { useShop } from "./providers";

type Offer = { qty: number; price: number; comparePrice: number; gift: string; highlight: boolean; freeShipping: boolean };
type Props = { productHref: string; offers: Offer[]; discount: number; bundleImage?: string };

export function VeluraCampaign({ productHref, offers, discount, bundleImage }: Props) {
  const { lang, money, settings } = useShop();
  const tr = (en: string, tl: string) => lang === "tl" ? tl : en;
  const [color, setColor] = useState(0);

  return (
    <>
      <section className="velura-hero" aria-labelledby="velura-campaign-title">
        <div className="velura-hero-copy">
          <p className="velura-kicker"><span /> Velvet Aura</p>
          <h1 id="velura-campaign-title">{tr("Soft on skin.", "Malambot sa balat.")}<br /><em>{tr("Made to support.", "Kumportable ang suporta.")}</em></h1>
          <p className="velura-hero-description">{tr("A wire-free shaping bra with floral lace, wide straps and a smooth back.", "Wire-free na shaping bra na may floral lace, malalapad na strap at makinis na likod.")}</p>
          {discount > 0 && <div className="velura-hero-sale"><strong>{discount}%</strong><span>{tr("Up to", "Hanggang")}<br />{tr("off bundles", "discount sa bundles")}</span></div>}
          {offers.length > 0 && <div className="velura-hero-gifts">
            {offers.filter((offer) => offer.gift).map((offer) => (
              <Link key={offer.qty} href={`${productHref}?bundle=${offer.qty}#buybox`} data-store-cta={offer.qty === 2 ? "bundle_2" : "bundle_3"}>
                <Gift size={13} aria-hidden />{tr(`${offer.qty} bras`, `${offer.qty} bra`)} · {offer.gift}
              </Link>
            ))}
          </div>}
          <div className="velura-hero-actions">
            <Link className="velura-button velura-button-dark" href={productHref} data-store-cta="hero_shop">{tr("Shop Velvet Aura", "Mamili ng Velvet Aura")}<ArrowRight size={17} /></Link>
            {offers.length > 0 && <a className="velura-text-link" href="#velura-offers" data-store-cta="hero_offers">{tr("See bundle offers", "Tingnan ang mga bundle")}<ArrowDown size={14} /></a>}
          </div>
        </div>
        <div className="velura-hero-visual">
          <div className="velura-hero-frames">
            {AURA_COLORS.map((shade, i) => (
              <Image key={shade.id} src={auraPhoto(shade.id, 3)} alt={tr(`Velvet Aura bra in ${shade.name}, on-model view`, `Velvet Aura na kulay ${shade.tl}, suot ng modelo`)} fill
                className={`velura-hero-frame ${i === color ? "is-current" : ""}`} aria-hidden={i !== color}
                sizes="(max-width: 650px) 100vw, (max-width: 1150px) 54vw, 740px" preload={i === 0} loading={i === 0 ? undefined : "lazy"} />
            ))}
          </div>
          <div className="velura-hero-detail">
            <div className="velura-hero-mini">
              {AURA_COLORS.map((shade, i) => <Image key={shade.id} src={auraPhoto(shade.id, 1)} fill alt="" aria-hidden sizes="116px" className={`velura-mini-frame ${i === color ? "is-current" : ""}`} />)}
            </div>
            <div className="velura-shades">
              <p aria-live="polite">{tr(AURA_COLORS[color].name, AURA_COLORS[color].tl)}</p>
              <div role="group" aria-label={tr("Preview colours", "Tingnan ang mga kulay")}>
                {AURA_COLORS.map((shade, i) => <button key={shade.id} type="button" title={tr(shade.name, shade.tl)} aria-label={tr(shade.name, shade.tl)} aria-pressed={i === color} onClick={() => setColor(i)}><span style={{ background: shade.hex }} /></button>)}
              </div>
            </div>
          </div>
          <p className="velura-model-caption">{tr("On-model illustration", "Ilustrasyon ng fit sa modelo")}</p>
        </div>
      </section>

      <div className="velura-trustbar">
        <div>
          {settings.codEnabled && <span><Banknote size={18} strokeWidth={1.5} />Cash on Delivery</span>}
          <span><Truck size={19} strokeWidth={1.5} />{tr("Nationwide delivery", "Delivery sa buong bansa")}</span>
          {settings.discreetPackagingOption && <span><ShieldCheck size={18} strokeWidth={1.5} />{tr("Discreet packaging", "Discreet na packaging")}</span>}
          <Link href="/policy/returns"><RotateCcw size={17} strokeWidth={1.5} />{tr("Exchange & return policy", "Patakaran sa palit at balik")}</Link>
        </div>
      </div>

      {offers.length > 0 && <section id="velura-offers" className="velura-editorial-wrap velura-offer-section" aria-labelledby="velura-offer-title">
        <div className="velura-section-intro">
          <div><p className="velura-kicker"><span />{tr("Velura bundles", "Mga Velura bundle")}</p>
            <h2 id="velura-offer-title">{tr("Pair up.", "Pumili ng set.")} <em>{tr("Save more.", "Mas tipid.")}</em></h2></div>
          <p>{tr("Pick the colours and sizes for each bra in your set.", "Piliin ang kulay at size ng bawat bra sa set mo.")}</p>
        </div>
        <div className="velura-offer-grid">
          {offers.map((offer) => (
            <article key={offer.qty} className={`velura-offer ${offer.highlight ? "velura-offer-highlight" : ""}`}>
              <div className="velura-offer-copy">
                {offer.highlight && <span className="velura-offer-flag">{tr("Best value", "Pinakasulit")}</span>}
                <h3>{tr(`Buy ${offer.qty} bras`, `Bumili ng ${offer.qty} bra`)}</h3>
                {offer.gift && <p className="velura-offer-gift"><Gift size={17} />{offer.gift}</p>}
                <p className="velura-offer-price"><strong>{money(offer.price)}</strong>{offer.comparePrice > offer.price && <s>{money(offer.comparePrice)}</s>}</p>
                <Link href={`${productHref}?bundle=${offer.qty}#buybox`} className="velura-text-link" data-store-cta={offer.qty === 2 ? "bundle_2" : "bundle_3"}>{tr("Choose this set", "Piliin ang set na ito")} <ArrowUpRight size={16} /></Link>
              </div>
              <div className="velura-offer-photo"><Image src={offer.qty === 3 ? (bundleImage || auraPhoto("den", 1)) : auraPhoto("be", 1)} alt={tr("Velvet Aura bra detail", "Detalye ng Velvet Aura na bra")} fill sizes="(max-width: 650px) 36vw, 280px" unoptimized={offer.qty === 3 && Boolean(bundleImage && !bundleImage.startsWith("/"))} /></div>
            </article>
          ))}
        </div>
      </section>}

      <section className="velura-editorial-wrap velura-detail-section" aria-labelledby="velura-fit-title">
        <div className="velura-section-intro">
          <div><p className="velura-kicker"><span />{tr("A closer look", "Tingnan nang mas malapitan")}</p>
            <h2 id="velura-fit-title">{tr("See the fit.", "Tingnan ang fit.")} <em>{tr("Know the details.", "Kilalanin ang detalye.")}</em></h2></div>
          <Link className="velura-text-link" href="/size-guide" data-store-cta="fit_guide"><Ruler size={17} />{tr("Check the size guide", "Tingnan ang gabay sa size")}<ArrowRight size={15} /></Link>
        </div>
        <div className="velura-detail-grid">
          {[
            { image: auraPhoto("nau-xam", 5), title: tr("Floral lace front", "Floral lace sa harap"), text: tr("A close-up of the lace and the wide lower band.", "Malapitang tingin sa lace at malapad na band.") },
            { image: auraPhoto("be", 2), title: tr("Smooth inner cups", "Makinis na loob ng cup"), text: tr("Plain lining with molded, fan-shaped padding.", "Plain na lining na may hinulmang pad na hugis pamaypay.") },
            { image: auraPhoto("nau-xam", 6), title: tr("Adjustable back fit", "Naa-adjust ang fit sa likod"), text: tr("See the adjustable straps and hook closure.", "Tingnan ang naa-adjust na straps at mga kawit sa likod.") },
          ].map((item) => <article key={item.title} className="velura-detail">
            <div><Image src={item.image} alt={item.title} fill sizes="(max-width: 650px) 76vw, 30vw" /></div>
            <h3>{item.title}</h3><p>{item.text}</p>
          </article>)}
        </div>
      </section>
    </>
  );
}

