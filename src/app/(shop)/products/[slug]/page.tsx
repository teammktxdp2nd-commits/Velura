import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLang } from "@/lib/i18n/server";
import { getProductBySlug } from "@/lib/catalog";
import { ProductView } from "@/components/shop/product-view";
import { PromoBanner } from "@/components/shop/home-sections";
import { getPromo } from "@/lib/promo";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ bundle?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const d = await getProductBySlug(slug, await getLang());
  if (!d) return {};
  return {
    title: d.name,
    description: d.shortDesc,
    openGraph: { title: d.name, description: d.shortDesc, images: d.product.images.slice(0, 1) },
  };
}

export default async function ProductPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const lang = await getLang();
  const d = await getProductBySlug(slug, lang);
  if (!d) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: d.name,
    sku: d.product.code,
    image: d.product.images,
    description: d.shortDesc,
    offers: {
      "@type": "Offer",
      priceCurrency: "PHP",
      price: d.product.price,
      availability: d.card?.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    },
    ...(d.reviews.length
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: (d.reviews.reduce((s, r) => s + r.rating, 0) / d.reviews.length).toFixed(1),
            reviewCount: d.reviews.length,
          },
        }
      : {}),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductView d={d} bundle={Number((await searchParams).bundle)} />
      <div className="container-v mt-12">
        <PromoBanner promo={await getPromo(lang)} inline />
      </div>
    </>
  );
}
