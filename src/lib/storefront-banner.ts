import { z } from "zod";

export const STOREFRONT_CODES = ["AL62", "AL23", "AL03", "DG01", "DG15"] as const;

const imageUrl = z.string().trim().max(1000).refine((value) => {
  if (!value) return true;
  if (/^\/(?!\/)[^\s\\]+$/.test(value)) return true;
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}, "Use a local image or an http(s) image URL.");

export const storefrontBannerSchema = z.object({
  productCode: z.enum(STOREFRONT_CODES),
  title: z.string().trim().max(110),
  offerText: z.string().trim().max(180),
  badge: z.string().trim().max(32),
  buttonText: z.string().trim().max(40),
  mainImage: imageUrl,
  alternateImage: imageUrl,
  detailImage: imageUrl,
});

export type StorefrontBanner = z.infer<typeof storefrontBannerSchema>;

export const DEFAULT_STOREFRONT_BANNER: StorefrontBanner = {
  productCode: "AL62",
  title: "",
  offerText: "",
  badge: "",
  buttonText: "",
  mainImage: "",
  alternateImage: "",
  detailImage: "",
};
