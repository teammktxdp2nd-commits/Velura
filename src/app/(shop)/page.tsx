import Link from "next/link";
import { VeluraCampaign } from "@/components/shop/velura-campaign";
import { discountPercent } from "@/lib/format";
import { AURA_PRODUCT } from "@/lib/velvet-aura";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { getLang } from "@/lib/i18n/server";
import { DICTS, pick } from "@/lib/i18n/dict";
import { getPromo } from "@/lib/promo";
import { getSettings } from "@/lib/settings";
import { getCategories, getProductCards } from "@/lib/catalog";
import { Hero, SectionHeading, ProductRail, BundleBanner, ReviewWall, Faq, PromoBanner } from "@/components/shop/home-sections";
import { TrustStrip } from "@/components/shop/footer";

export default async function HomePage() {
  const lang = await getLang();
  const t = DICTS[lang];
  const [settings, cards, categories] = await Promise.all([getSettings(), getProductCards(lang), getCategories(lang, { nonEmpty: true })]);

  const best = [...cards].sort((a, b) => b.sold - a.sold).slice(0, 8);
  const fresh = [...cards].sort((a, b) => Number(b.isNew) - Number(a.isNew) || +b.createdAt - +a.createdAt).slice(0, 8);
  const aura = cards.find((c) => c.code === AURA_PRODUCT);
  const featured = aura ?? cards.find((c) => c.featured) ?? cards[0];

  const featuredOffers = featured
    ? await db
        .select()
        .from(schema.offers)
        .where(and(eq(schema.offers.productId, featured.id), eq(schema.offers.active, true)))
        .orderBy(schema.offers.qty)
    : [];

  const reviewRows = await db
    .select({ r: schema.reviews, name: schema.products.name })
    .from(schema.reviews)
    .innerJoin(schema.products, eq(schema.products.id, schema.reviews.productId))
    .where(and(eq(schema.reviews.approved, true), inArray(schema.reviews.rating, [4, 5])))
    .orderBy(desc(schema.reviews.createdAt))
    .limit(9);

  const promo = await getPromo(lang);

  const catImages = new Map<number, string>();
  for (const c of cards) if (c.categoryId && c.images[0] && !catImages.has(c.categoryId)) catImages.set(c.categoryId, c.images[0]);
  const fallbackImages = cards.flatMap((c) => c.images).slice(0, 2);

  return (
    <>
      {aura ? (
        <VeluraCampaign
          productHref={`/products/${aura.slug}`}
          discount={Math.max(0, ...featuredOffers.map((offer) => discountPercent(offer.price, offer.comparePrice)))}
          offers={featuredOffers.filter((offer) => offer.qty === 2 || offer.qty === 3).map((offer) => ({
            qty: offer.qty, price: offer.price, comparePrice: offer.comparePrice, gift: pick(offer.gift, lang),
            highlight: offer.highlight, freeShipping: offer.freeShipping,
          }))}
          bundleImage={settings.bundleImage && settings.bundleImage !== "/banners/hero-desktop.jpg" ? settings.bundleImage : undefined}
        />
      ) : (
        <>
          <Hero slides={settings.heroSlides} fallbackImages={fallbackImages} />
          <section className="border-b border-line bg-white/60"><div className="container-v py-7"><TrustStrip /></div></section>
        </>
      )}
      <PromoBanner promo={promo} />

      {categories.length > 1 && (
        <section className="container-v mt-16">
          <SectionHeading title={t.home.shopByCategory} />
          <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 sm:grid sm:grid-cols-3 sm:gap-5">
            {categories.map((c) => {
              const img = c.image || catImages.get(c.id);
              return (
                <Link key={c.id} href={`/shop?category=${c.slug}`} className="group relative block w-[62%] shrink-0 overflow-hidden rounded-[var(--radius-card)] bg-linen sm:w-auto">
                  <div className="aspect-[4/3]">
                    {img && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={img} alt="" className="size-full object-cover transition duration-700 group-hover:scale-105" />
                    )}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-espresso/55 to-transparent" />
                  <span className="absolute bottom-4 left-5 font-display text-2xl text-cream sm:text-3xl">{c.label}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <section className="container-v mt-20">
        <SectionHeading title={t.home.bestSellers} href="/shop?sort=best" linkLabel={t.home.viewAll} />
        <ProductRail products={best} />
      </section>

      {!aura && <BundleBanner
        image={settings.bundleImage}
        product={
          featured && {
            ...featured,
            offers: featuredOffers.map((o) => ({ qty: o.qty, price: o.price, comparePrice: o.comparePrice, gift: pick(o.gift, lang) })),
          }
        }
      />}

      {fresh.length > 0 && cards.length > 4 && (
        <section className="container-v mt-20">
          <SectionHeading title={t.home.newArrivals} href="/shop?sort=new" linkLabel={t.home.viewAll} />
          <ProductRail products={fresh} />
        </section>
      )}

      <ReviewWall
        reviews={reviewRows.map(({ r, name }) => ({ id: r.id, name: r.name, rating: r.rating, content: r.content, product: pick(name, lang) }))}
      />

      <section className="container-v mt-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow mb-3">{settings.storeName}</p>
          <p className="font-display text-3xl italic leading-snug text-cocoa sm:text-4xl">{pick(settings.about, lang)}</p>
        </div>
      </section>

      <Faq items={settings.faq} />
    </>
  );
}
