"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { saveSettings, type StoreSettings } from "@/lib/settings";
import { getAdminT } from "@/lib/admin/i18n-server";
import { fail, ok, type ActionState } from "@/lib/admin/types";

const str = (max = 500) => z.string().trim().max(max);
const i18n = (max = 500) => z.object({ en: str(max), tl: str(max) });
const int = z.number().int().min(0).max(10_000_000);

const settingsSchema = z.object({
  storeName: str(100).min(1),
  logoUrl: str(1000),
  tagline: i18n(200),
  hotlines: z.array(str(40).min(1)).max(10),
  email: str(200),
  messengerUrl: str(500),
  whatsappUrl: str(500),
  viberUrl: str(500),
  facebookUrl: str(500),
  instagramUrl: str(500),
  tiktokUrl: str(500),
  announcements: z.array(i18n(300)).max(10),
  promo: z.object({ enabled: z.boolean(), code: str(40).transform((v) => v.toUpperCase()), title: i18n(120), text: i18n(300) }),
  shippingFee: int,
  freeShippingThreshold: int,
  returnDays: z.number().int().min(0).max(365),
  deliveryDays: str(40),
  codEnabled: z.boolean(),
  gcashEnabled: z.boolean(),
  gcashName: str(100),
  gcashNumber: str(40),
  bankEnabled: z.boolean(),
  bankInfo: str(2000),
  discreetPackagingOption: z.boolean(),
  heroSlides: z
    .array(
      z.object({
        image: str(1000),
        mobileImage: str(1000).optional(),
        title: i18n(200),
        subtitle: i18n(400),
        cta: i18n(60),
        link: str(500),
      }),
    )
    .max(10),
  bundleImage: str(1000),
  faq: z.array(z.object({ q: i18n(300), a: i18n(3000) })).max(50),
  policies: z.object({ returns: i18n(20000), shipping: i18n(20000), privacy: i18n(20000), terms: i18n(20000) }),
  about: i18n(20000),
  pixels: z.object({ facebook: str(60), tiktok: str(60), ga4: str(60) }),
  seo: z.object({ title: str(200), description: str(500) }),
  duplicateWindowHours: z.number().int().min(0).max(24 * 60),
  autoAssign: z.boolean(),
  pos: z.object({ shopId: str(40), productCodes: z.array(str(40).min(1)).max(500) }),
});

export async function saveSettingsAction(payload: unknown): Promise<ActionState> {
  await requireUser("settings");
  const t = await getAdminT();
  const parsed = settingsSchema.safeParse(payload);
  if (!parsed.success) return fail(`${t.common.invalid} (${parsed.error.issues[0]?.path.join(".")})`);
  const d = parsed.data;
  const patch: Partial<StoreSettings> = {
    ...d,
    heroSlides: d.heroSlides.map((s) => ({ ...s, mobileImage: s.mobileImage || undefined })),
    pos: { shopId: d.pos.shopId, productCodes: [...new Set(d.pos.productCodes.map((c) => c.toUpperCase()))] },
  };
  await saveSettings(patch);
  revalidatePath("/", "layout");
  return ok(t.settings.savedMsg);
}
