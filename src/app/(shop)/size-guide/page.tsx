import Link from "next/link";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getLang } from "@/lib/i18n/server";
import { DICTS, pick } from "@/lib/i18n/dict";

export default async function SizeGuidePage() {
  const lang = await getLang();
  const t = DICTS[lang];
  const products = await db.select().from(schema.products).where(eq(schema.products.active, true)).orderBy(schema.products.sort);
  const tl = lang === "tl";
  return (
    <div className="container-v max-w-3xl pb-10 pt-12">
      <h1 className="h-display text-4xl sm:text-5xl">{t.nav.sizeGuide}</h1>
      <div className="mt-6 rounded-2xl bg-sand p-5 text-[15px] leading-relaxed text-cocoa">
        <p className="font-semibold text-espresso">{tl ? "Paano pumili ng size" : lang === "ms" ? "Cara memilih saiz anda" : "How to choose your size"}</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>{tl ? "Timbangin ang sarili at hanapin ang size sa table ng produkto." : lang === "ms" ? "Semak berat anda dan cari saiz yang sepadan dalam jadual produk." : "Check your weight and find the matching size in the product's table."}</li>
          <li>{t.product.sizeTip}</li>
          <li>
            {tl ? "Hindi kasya? May " : lang === "ms" ? "Tidak muat? Anda boleh " : "Doesn't fit? You can "}
            <Link href="/policy/returns" className="underline">
              {tl ? "palit at balik" : lang === "ms" ? "menukar atau memulangkannya" : "exchange or return it"}
            </Link>
            .
          </li>
        </ol>
      </div>
      <div className="mt-10 space-y-10">
        {products
          .filter((p) => p.sizeChart.length)
          .map((p) => (
            <section key={p.id}>
              <h2 className="h-display mb-4 text-2xl">
                <Link href={`/products/${p.slug}`} className="hover:underline">
                  {pick(p.name, lang)}
                </Link>
              </h2>
              <div className="overflow-hidden rounded-xl border border-line">
                <table className="w-full text-sm">
                  <thead className="bg-sand text-left text-xs uppercase tracking-wider text-cocoa">
                    <tr>
                      <th className="px-4 py-2.5">{t.product.size}</th>
                      <th className="px-4 py-2.5">{t.product.weight}</th>
                      {p.sizeChart.some((r) => r.bust) && <th className="px-4 py-2.5">{t.product.bust}</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line bg-white">
                    {p.sizeChart.map((r) => (
                      <tr key={r.size}>
                        <td className="px-4 py-2.5 font-semibold">{r.size}</td>
                        <td className="px-4 py-2.5 text-cocoa">{r.weight}</td>
                        {p.sizeChart.some((x) => x.bust) && <td className="px-4 py-2.5 text-cocoa">{r.bust}</td>}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
      </div>
    </div>
  );
}
