import type { StoreSettings } from "./settings";

/** The subset of settings that is safe to send to the browser. */
export type PublicSettings = Pick<
  StoreSettings,
  | "storeName"
  | "logoUrl"
  | "tagline"
  | "hotlines"
  | "email"
  | "messengerUrl"
  | "whatsappUrl"
  | "viberUrl"
  | "facebookUrl"
  | "instagramUrl"
  | "tiktokUrl"
  | "announcements"
  | "promo"
  | "currencySymbol"
  | "shippingFee"
  | "freeShippingThreshold"
  | "returnDays"
  | "deliveryDays"
  | "codEnabled"
  | "gcashEnabled"
  | "gcashName"
  | "gcashNumber"
  | "bankEnabled"
  | "bankInfo"
  | "discreetPackagingOption"
  | "pixels"
>;

export function toPublicSettings(s: StoreSettings): PublicSettings {
  return {
    storeName: s.storeName,
    logoUrl: s.logoUrl,
    tagline: s.tagline,
    hotlines: s.hotlines,
    email: s.email,
    messengerUrl: s.messengerUrl,
    whatsappUrl: s.whatsappUrl,
    viberUrl: s.viberUrl,
    facebookUrl: s.facebookUrl,
    instagramUrl: s.instagramUrl,
    tiktokUrl: s.tiktokUrl,
    announcements: s.announcements,
    promo: s.promo,
    currencySymbol: s.currencySymbol,
    shippingFee: s.shippingFee,
    freeShippingThreshold: s.freeShippingThreshold,
    returnDays: s.returnDays,
    deliveryDays: s.deliveryDays,
    codEnabled: s.codEnabled,
    gcashEnabled: s.gcashEnabled,
    gcashName: s.gcashName,
    gcashNumber: s.gcashNumber,
    bankEnabled: s.bankEnabled,
    bankInfo: s.bankInfo,
    discreetPackagingOption: s.discreetPackagingOption,
    pixels: s.pixels,
  };
}
