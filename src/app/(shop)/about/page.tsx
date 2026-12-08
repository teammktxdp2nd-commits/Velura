import { getLang } from "@/lib/i18n/server";
import { DICTS, pick } from "@/lib/i18n/dict";
import { getSettings } from "@/lib/settings";
import { TrustStrip } from "@/components/shop/footer";

export default async function AboutPage() {
  const lang = await getLang();
  const t = DICTS[lang];
  const s = await getSettings();
  return (
    <article className="container-v max-w-3xl pb-10 pt-12">
      <p className="eyebrow mb-3">{s.storeName}</p>
      <h1 className="h-display mb-8 text-4xl sm:text-5xl">{t.footer.about}</h1>
      <p className="font-display text-2xl italic leading-relaxed text-cocoa sm:text-3xl">{pick(s.tagline, lang)}</p>
      <div className="prose-v mt-8 text-[15px] text-cocoa">
        {pick(s.about, lang)
          .split(/\n{2,}/)
          .map((p, i) => (
            <p key={i} className="whitespace-pre-line">{p}</p>
          ))}
      </div>
      <div className="mt-12">
        <TrustStrip />
      </div>
    </article>
  );
}
