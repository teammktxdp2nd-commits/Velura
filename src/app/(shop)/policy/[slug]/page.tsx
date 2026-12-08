import { notFound } from "next/navigation";
import { getLang } from "@/lib/i18n/server";
import { DICTS, pick } from "@/lib/i18n/dict";
import { getSettings } from "@/lib/settings";

const KEYS = ["returns", "shipping", "privacy", "terms"] as const;
type Key = (typeof KEYS)[number];

export default async function PolicyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(KEYS as readonly string[]).includes(slug)) notFound();
  const lang = await getLang();
  const t = DICTS[lang];
  const s = await getSettings();
  const titles: Record<Key, string> = {
    returns: t.footer.returns,
    shipping: t.footer.shipping,
    privacy: t.footer.privacy,
    terms: t.footer.terms,
  };
  const body = pick(s.policies[slug as Key], lang);
  return (
    <article className="container-v max-w-2xl pb-10 pt-12">
      <h1 className="h-display mb-8 text-4xl sm:text-5xl">{titles[slug as Key]}</h1>
      <div className="prose-v text-[15px] text-cocoa">
        {body.split(/\n{2,}/).map((p, i) => (
          <p key={i} className="whitespace-pre-line">{p}</p>
        ))}
      </div>
    </article>
  );
}
