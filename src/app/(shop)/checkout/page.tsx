import type { Metadata } from "next";
import { getLang } from "@/lib/i18n/server";
import { DICTS } from "@/lib/i18n/dict";
import { PH_PROVINCES } from "@/lib/ph-provinces";
import { CheckoutForm } from "@/components/shop/checkout-form";

export async function generateMetadata(): Promise<Metadata> {
  return { title: DICTS[await getLang()].checkout.title, robots: { index: false } };
}

export default async function CheckoutPage() {
  const t = DICTS[await getLang()];
  return (
    <div className="container-v pb-10 pt-8 lg:pt-12">
      <a className="mb-3 inline-block text-sm underline underline-offset-4" href="/cart">{t.cart.title}</a>
      <h1 className="h-display mb-8 text-4xl sm:text-5xl">{t.checkout.title}</h1>
      <CheckoutForm provinces={PH_PROVINCES} />
    </div>
  );
}
