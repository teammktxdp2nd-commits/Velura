import type { Metadata } from "next";
import { CartPageContent } from "@/components/shop/cart-page";
import { getLang } from "@/lib/i18n/server";
import { DICTS } from "@/lib/i18n/dict";

export async function generateMetadata(): Promise<Metadata> {
  return { title: DICTS[await getLang()].cart.title, robots: { index: false } };
}

export default function CartPage() {
  return <CartPageContent />;
}
