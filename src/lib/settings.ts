import "server-only";
import { db, schema } from "@/db";
import type { I18nText } from "@/db/schema";
import { DEFAULT_STOREFRONT_APPEARANCE, storefrontAppearanceSchema, type StorefrontAppearance } from "./storefront-appearance";
import { DEFAULT_STOREFRONT_BANNER, storefrontBannerSchema, type StorefrontBanner } from "./storefront-banner";

export type HeroSlide = {
  image: string;
  mobileImage?: string;
  title: I18nText;
  subtitle: I18nText;
  cta: I18nText;
  link: string;
};

export type FaqItem = { q: I18nText; a: I18nText };

export type StoreSettings = {
  storeName: string;
  logoUrl: string;
  tagline: I18nText;
  hotlines: string[];
  email: string;
  messengerUrl: string;
  whatsappUrl: string;
  viberUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  announcements: I18nText[];
  /** Homepage promo block that shows a coupon code. Hidden when off or the code is not valid. */
  promo: { enabled: boolean; code: string; title: I18nText; text: I18nText };
  currencySymbol: string;
  shippingFee: number;
  /** Subtotal from which shipping is free. 0 = off. */
  freeShippingThreshold: number;
  returnDays: number;
  deliveryDays: string;
  codEnabled: boolean;
  gcashEnabled: boolean;
  gcashName: string;
  gcashNumber: string;
  bankEnabled: boolean;
  bankInfo: string;
  discreetPackagingOption: boolean;
  heroSlides: HeroSlide[];
  storefrontBanner: StorefrontBanner;
  storefrontAppearance: StorefrontAppearance;
  /** Image for the homepage "Bundle & save" block. Empty = first product photo. */
  bundleImage: string;
  faq: FaqItem[];
  policies: { returns: I18nText; shipping: I18nText; privacy: I18nText; terms: I18nText };
  about: I18nText;
  pixels: { facebook: string; tiktok: string; ga4: string };
  seo: { title: string; description: string };
  /** Flag orders from the same phone within this many hours as duplicates. */
  duplicateWindowHours: number;
  /** Auto-assign new orders round-robin among active sale users. */
  autoAssign: boolean;
  pos: { shopId: string; productCodes: string[] };
};

const t = (en: string, tl: string): I18nText => ({ en, tl });

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "Velura",
  logoUrl: "",
  tagline: t("Lingerie that lifts you up", "Lingerie na nagpapaganda sa'yo"),
  hotlines: ["09270533393", "09950471992"],
  email: "",
  messengerUrl: "",
  whatsappUrl: "",
  viberUrl: "",
  facebookUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  announcements: [
    t("FREE shipping on bundles · Cash on Delivery nationwide", "LIBRENG shipping sa bundles · Cash on Delivery sa buong bansa"),
    t("30-day exchange & return", "30 araw na palit at balik"),
    t("Discreet packaging on every order", "Discreet na packaging sa bawat order"),
  ],
  promo: {
    enabled: false,
    code: "",
    title: t("A gift for you", "Regalo para sa'yo"),
    text: t("Use this code at checkout for an extra discount.", "Gamitin ang code na ito sa checkout para sa dagdag na discount."),
  },
  currencySymbol: "₱",
  shippingFee: 50,
  freeShippingThreshold: 0,
  returnDays: 30,
  deliveryDays: "3–5",
  codEnabled: true,
  gcashEnabled: false,
  gcashName: "",
  gcashNumber: "",
  bankEnabled: false,
  bankInfo: "",
  discreetPackagingOption: true,
  storefrontBanner: DEFAULT_STOREFRONT_BANNER,
  storefrontAppearance: DEFAULT_STOREFRONT_APPEARANCE,
  heroSlides: [
    {
      image: "/banners/hero-desktop.jpg",
      mobileImage: "/banners/hero-mobile.jpg",
      title: t("Soft support, all day long", "Malambot na suporta, buong araw"),
      subtitle: t(
        "Wire-free shaping bras in sizes L–3XL. Bundle & save up to 70%.",
        "Wire-free na shaping bra, size L–3XL. Mag-bundle at makatipid hanggang 70%.",
      ),
      cta: t("Shop now", "Mamili na"),
      link: "/shop",
    },
  ],
  bundleImage: "/banners/hero-desktop.jpg",
  faq: [
    {
      q: t("How do I choose my size?", "Paano ko pipiliin ang size ko?"),
      a: t(
        "Use the size guide on each product. If you are between two sizes or have a fuller bust, choose one size up.",
        "Gamitin ang size guide sa bawat produkto. Kung nasa pagitan ka ng dalawang size o mas malaki ang dibdib, pumili ng isang size pataas.",
      ),
    },
    {
      q: t("Can I pay when the order arrives?", "Puwede ba akong magbayad pagdating ng order?"),
      a: t(
        "Yes. Cash on Delivery is available nationwide. Our team will call you to confirm before shipping.",
        "Oo. May Cash on Delivery sa buong bansa. Tatawagan ka ng aming team para kumpirmahin bago ipadala.",
      ),
    },
    {
      q: t("How long is delivery?", "Gaano katagal ang delivery?"),
      a: t("Usually 3–5 days nationwide.", "Karaniwang 3–5 araw sa buong bansa."),
    },
    {
      q: t("Can I exchange or return?", "Puwede bang magpalit o magbalik?"),
      a: t(
        "Yes, within 30 days of receipt for unused items with tags. Exchanges for defects or wrong items are free.",
        "Oo, sa loob ng 30 araw mula matanggap para sa hindi nagamit na item na may tag. Libre ang palit kung may depekto o maling item.",
      ),
    },
  ],
  policies: {
    returns: t(
      "You can exchange or return unused items with original tags within 30 days of receipt.\n\nExchanges for manufacturer defects, wrong items or shipping damage are free. For size or color changes, a ₱50 return shipping fee applies.",
      "Puwede kang magpalit o magbalik ng hindi nagamit na item na may orihinal na tag sa loob ng 30 araw mula matanggap.\n\nLibre ang palit kung may depekto, maling item o nasira sa shipping. Para sa palit ng size o kulay, may ₱50 na return shipping fee.",
    ),
    shipping: t(
      "We ship nationwide. Delivery usually takes 3–5 days. Bundles ship free. Every parcel is sealed, labeled and tracked.",
      "Nagpapadala kami sa buong bansa. Karaniwang 3–5 araw ang delivery. Libre ang shipping sa bundles. Bawat parcel ay selyado, may label at may tracking.",
    ),
    privacy: t(
      "We collect your name, phone and address only to deliver your order and provide customer care, in line with the Philippine Data Privacy Act of 2012. We never sell your data.",
      "Kinukuha namin ang iyong pangalan, numero at address para lang maipadala ang order at para sa customer care, alinsunod sa Data Privacy Act of 2012. Hindi namin ibinebenta ang iyong data.",
    ),
    terms: t("By placing an order you agree to our policies.", "Sa pag-order, sumasang-ayon ka sa aming mga patakaran."),
  },
  about: t(
    "Velura makes comfortable, confidence-boosting lingerie for every Filipina body.",
    "Gumagawa ang Velura ng komportable at nakaka-confident na lingerie para sa bawat Filipina.",
  ),
  pixels: { facebook: "", tiktok: "", ga4: "" },
  seo: {
    title: "Velura – Comfortable shaping bras & lingerie",
    description: "Wire-free shaping bras in sizes L–3XL. Cash on Delivery nationwide, free shipping on bundles, 30-day returns.",
  },
  duplicateWindowHours: 24,
  autoAssign: true,
  pos: { shopId: "1720000673", productCodes: ["AL62", "AL23"] },
};

export async function getSettings(): Promise<StoreSettings> {
  const rows = await db.select().from(schema.settings);
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value])) as Partial<StoreSettings>;
  const banner = storefrontBannerSchema.safeParse({ ...DEFAULT_STOREFRONT_BANNER, ...stored.storefrontBanner });
  const defaults = DEFAULT_STOREFRONT_APPEARANCE;
  const current = stored.storefrontAppearance;
  const updatedSideClip = defaults.motion.clips.find((clip) => clip.id === "side-fit");
  const clips = current?.motion?.clips;
  const appearance = storefrontAppearanceSchema.safeParse({
    timing: { ...defaults.timing, ...current?.timing },
    campaign: { ...defaults.campaign, ...current?.campaign },
    images: { ...defaults.images, ...current?.images },
    slides: { ...defaults.slides, ...current?.slides },
    home: { ...defaults.home, ...current?.home },
    motion: {
      ...defaults.motion,
      ...current?.motion,
      clips: Array.isArray(clips) && updatedSideClip ? clips.map((clip) => ({
        ...clip,
        src: clip?.src === updatedSideClip.src.split("?")[0] ? updatedSideClip.src : clip?.src,
        poster: clip?.poster === updatedSideClip.poster.split("?")[0] ? updatedSideClip.poster : clip?.poster,
      })) : clips ?? defaults.motion.clips,
    },
  });
  return {
    ...DEFAULT_SETTINGS, ...stored,
    storefrontBanner: banner.success ? banner.data : DEFAULT_STOREFRONT_BANNER,
    storefrontAppearance: appearance.success ? appearance.data : DEFAULT_STOREFRONT_APPEARANCE,
  };
}

export async function saveSettings(patch: Partial<StoreSettings>) {
  for (const [key, value] of Object.entries(patch)) {
    await db
      .insert(schema.settings)
      .values({ key, value: value as object, updatedAt: new Date() })
      .onConflictDoUpdate({ target: schema.settings.key, set: { value: value as object, updatedAt: new Date() } });
  }
}
