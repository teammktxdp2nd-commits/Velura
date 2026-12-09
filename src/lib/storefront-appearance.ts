import { z } from "zod";
import { STOREFRONT_CODES, storefrontBannerSchema } from "./storefront-banner";
import motionDefaults from "../../public/storefront/assets/motion-v5/clips.json";

const code = z.enum(STOREFRONT_CODES);
const text = (max: number) => z.string().trim().max(max);
const url = text(1000).refine((value) => {
  if (!value) return true;
  if (/^(?:\/(?!\/)|#)[^\s\\]*$/.test(value)) return true;
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
});
const image = url.refine((value) => !value.startsWith("#"));

export const MAX_MOTION_VIDEOS = 12;
export const VIDEO_UPLOAD_LIMIT = 32 * 1024 * 1024;
export const motionClipSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,64}$/),
  src: image.refine(Boolean),
  poster: image,
  caption: text(120).min(1),
  start: z.number().min(0).max(3600),
  end: z.number().min(0).max(3600).nullable(),
}).refine(({ start, end }) => end === null || end > start, { path: ["end"] });

const productSlide = storefrontBannerSchema.omit({ productCode: true }).extend({
  backImage: image.optional(),
  colourPaletteImage: image.optional(),
});

export const storefrontAppearanceSchema = z.object({
  timing: z.object({
    firstSeconds: z.number().min(1).max(60),
    intervalSeconds: z.number().min(1).max(60),
    firstSlide: z.union([z.literal("campaign"), code]),
    autoplay: z.boolean(),
  }),
  campaign: z.object({
    image: image,
    mobileImage: image,
    brand: text(50),
    title: text(85),
    buttonText: text(40),
    buttonLink: url,
  }),
  images: z.object({
    productFirst: z.boolean(),
    fit: z.enum(["contain", "cover"]),
  }),
  slides: z.partialRecord(code, productSlide),
  home: z.object({
    shippingNote: text(100),
    paymentNote: text(100),
    giftsTitle: text(95),
    flashTitle: text(95),
    flashNote: text(150),
    collectionTitle: text(95),
    packsTitle: text(95),
    packsNote: text(150),
    featuredTitle: text(95),
    aboutTitle: text(120),
    aboutText: text(500),
    aboutImage: image,
    journalTitle: text(95),
  }),
  motion: z.object({
    enabled: z.boolean(),
    label: text(70),
    eyebrow: text(70),
    title: text(100),
    description: text(240),
    buttonText: text(50),
    buttonLink: url,
    clips: z.array(motionClipSchema).max(MAX_MOTION_VIDEOS).refine(
      (clips) => new Set(clips.map((clip) => clip.id)).size === clips.length,
    ),
  }),
});

export type StorefrontAppearance = z.infer<typeof storefrontAppearanceSchema>;
export type MotionClip = z.infer<typeof motionClipSchema>;

export const DEFAULT_STOREFRONT_APPEARANCE: StorefrontAppearance = {
  timing: { firstSeconds: 2, intervalSeconds: 2, firstSlide: "campaign", autoplay: true },
  campaign: { image: "", mobileImage: "", brand: "", title: "", buttonText: "", buttonLink: "" },
  images: { productFirst: true, fit: "contain" },
  slides: {},
  home: {
    shippingNote: "", paymentNote: "", giftsTitle: "", flashTitle: "", flashNote: "",
    collectionTitle: "", packsTitle: "", packsNote: "", featuredTitle: "",
    aboutTitle: "", aboutText: "", aboutImage: "", journalTitle: "",
  },
  motion: {
    enabled: true, label: "", eyebrow: "", title: "", description: "", buttonText: "", buttonLink: "",
    clips: motionDefaults,
  },
};
