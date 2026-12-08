export const STORE_EVENTS = ["page_view", "cta_click", "add_to_cart", "checkout_start"] as const;
export type StoreEvent = (typeof STORE_EVENTS)[number];

export const SESSION_SECONDS = 30 * 60;
export const VISIT_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export const CTA_TARGETS = [
  "hero_shop", "hero_offers", "bundle_2", "bundle_3", "fit_guide",
  "product_card", "sticky_shop", "buy_now", "gallery_offer",
] as const;
export type CtaTarget = (typeof CTA_TARGETS)[number];

