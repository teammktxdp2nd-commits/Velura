import type { Metadata } from "next";
import { Globe2 } from "lucide-react";
import { asc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { ringgit } from "@/lib/market";

export const metadata: Metadata = {
  title: { absolute: "Velura Intimates Malaysia" },
  description: "Lihat koleksi Velura Intimates untuk Malaysia.",
};

export default async function MalaysiaPage() {
  const products = await db.select().from(schema.malaysiaProducts)
    .where(eq(schema.malaysiaProducts.active, true))
    .orderBy(asc(schema.malaysiaProducts.name), asc(schema.malaysiaProducts.id));

  return (
    <div lang="ms" className="flex min-h-dvh flex-col bg-cream text-espresso">
      <header className="border-b border-line">
        <div className="container-v flex min-h-16 items-center justify-between gap-4 py-3">
          <span className="h-display text-xl tracking-[0.2em]">VELURA</span>
          <form action="/market/ph" method="post">
            <button type="submit" aria-label="Tukar negara ke Philippines" className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-2 text-xs font-semibold hover:bg-sand"><Globe2 size={14} aria-hidden /> PH</button>
          </form>
        </div>
      </header>
      <main className="container-v flex-1 py-12 sm:py-18">
        <h1 className="h-display text-4xl sm:text-5xl">Velura Malaysia</h1>
        {products.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-line bg-sand px-6 py-12 text-center">
            <p className="text-lg font-semibold">Belum ada produk</p>
            <p className="mt-1 text-sm text-mocha">Koleksi Malaysia akan tersedia tidak lama lagi.</p>
          </div>
        ) : (
          <>
            <p className="mt-3 text-sm text-mocha">Pesanan dalam talian belum dibuka di Malaysia.</p>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <li key={product.id} className="overflow-hidden rounded-2xl border border-line bg-white">
                  {product.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={product.image} alt={product.name} loading="lazy" referrerPolicy="no-referrer" className="aspect-square w-full object-cover" />
                  ) : null}
                  <div className="space-y-2 p-5">
                    <div className="flex flex-wrap justify-between gap-2">
                      <h2 className="text-lg font-semibold">{product.name}</h2>
                      <span className="font-semibold tabular-nums">{ringgit(product.priceSen)}</span>
                    </div>
                    {product.description ? <p className="whitespace-pre-line text-sm text-mocha">{product.description}</p> : null}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
