import "server-only";
import { DICTS, fmt, pick, type Lang } from "@/lib/i18n/dict";
import { getSettings } from "@/lib/settings";
import { getLiveCoupon } from "@/lib/pricing";
import { peso } from "@/lib/format";

export type PromoView = { code: string; title: string; text: string; headline: string; notes: string[] };

/** The promo coupon block, only when switched on in admin and the code can be used right now. */
export async function getPromo(lang: Lang): Promise<PromoView | null> {
  const settings = await getSettings();
  if (!settings.promo?.enabled) return null;
  const live = await getLiveCoupon(settings.promo.code);
  if (!live) return null;
  const t = DICTS[lang];
  const headline =
    live.type === "freeship" ? t.home.promoFreeShip : fmt(t.home.promoOff, { v: live.type === "percent" ? `${live.value}%` : peso(live.value) });
  const notes: string[] = [];
  if (live.minSubtotal > 0) notes.push(fmt(t.home.promoMin, { min: peso(live.minSubtotal) }));
  if (live.endsAt)
    notes.push(
      fmt(t.home.promoUntil, {
        date: live.endsAt.toLocaleDateString(lang === "tl" ? "fil-PH" : lang === "ms" ? "ms-MY" : "en-PH", { day: "numeric", month: "short", timeZone: "Asia/Manila" }),
      }),
    );
  return { code: live.code, title: pick(settings.promo.title, lang), text: pick(settings.promo.text, lang), headline, notes };
}
