import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { CheckCircle2, MessageCircle, Package, Phone } from "lucide-react";
import { db, schema } from "@/db";
import { getLang } from "@/lib/i18n/server";
import { DICTS, fmt } from "@/lib/i18n/dict";
import { getSettings } from "@/lib/settings";
import { peso } from "@/lib/format";
import type { OrderStatus } from "@/db/schema";
import { PurchaseEvent } from "@/components/shop/order-tracked";

export const metadata = { robots: { index: false } };

const STEPS: OrderStatus[] = ["new", "confirmed", "packed", "shipped", "delivered"];

function maskPhone(p: string) {
  return p.length > 6 ? `${p.slice(0, 4)}****${p.slice(-3)}` : p;
}
function maskName(n: string) {
  return n
    .split(" ")
    .map((w, i) => (i === 0 ? w : w[0] ? `${w[0]}.` : ""))
    .join(" ");
}

export default async function OrderPage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ new?: string }> }) {
  const { code } = await params;
  const { new: isNew } = await searchParams;
  const lang = await getLang();
  const t = DICTS[lang];
  const settings = await getSettings();
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.code, code.toUpperCase())).limit(1);
  if (!o || o.status === "draft") notFound();
  const items = await db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id));
  const colors = await db.select().from(schema.colors);
  const colorName = (k: string) => {
    const c = colors.find((x) => x.key === k);
    return c ? (lang === "tl" ? c.name.tl : c.name.en) || k : k;
  };
  const stepIdx = STEPS.indexOf(o.status === "no_answer" ? "new" : o.status);
  const ended = ["cancelled", "returned"].includes(o.status);
  const gifts = [...new Set(items.map((i) => i.gift).filter(Boolean))];

  return (
    <div className="container-v max-w-3xl pb-10 pt-10">
      {isNew && <PurchaseEvent code={o.code} total={o.total} ids={[...new Set(items.map((i) => i.productCode))]} />}
      <div className="text-center">
        {isNew && <CheckCircle2 className="mx-auto mb-4 size-14 text-sage" strokeWidth={1.4} />}
        <h1 className="h-display text-4xl sm:text-5xl">{isNew ? t.order.thanks : t.order.trackTitle}</h1>
        <p className="mt-3 text-cocoa">
          {t.order.code}: <span className="font-bold tracking-wider text-espresso">{o.code}</span>
        </p>
        {isNew && (
          <p className="mx-auto mt-4 flex max-w-md items-start justify-center gap-2 rounded-2xl bg-sand px-5 py-4 text-left text-sm text-cocoa">
            <Phone className="mt-0.5 size-4 shrink-0" />
            {fmt(t.order.willCall, { phone: maskPhone(o.phone) })}
          </p>
        )}
      </div>

      <section className="card mt-10 p-6">
        <div className="flex items-center justify-between">
          <h2 className="eyebrow">{t.order.status}</h2>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${ended ? "bg-stone-200 text-stone-700" : "bg-sage/15 text-sage"}`}>
            {t.order.statuses[o.status]}
          </span>
        </div>
        {!ended && (
          <ol className="mt-6 grid grid-cols-5 gap-1">
            {STEPS.map((s, i) => (
              <li key={s} className="text-center">
                <div className={`mx-auto h-1.5 rounded-full ${i <= stepIdx ? "bg-espresso" : "bg-linen"}`} />
                <p className={`mt-2 text-[10px] leading-tight sm:text-xs ${i <= stepIdx ? "font-semibold text-espresso" : "text-mocha"}`}>{t.order.statuses[s]}</p>
              </li>
            ))}
          </ol>
        )}
        {o.trackingCode && (
          <p className="mt-5 flex items-center gap-2 text-sm">
            <Package className="size-4" /> {t.order.trackingCode}: <b>{o.carrier} {o.trackingCode}</b>
          </p>
        )}
      </section>

      <section className="card mt-6 p-6">
        <h2 className="eyebrow mb-4">{t.order.items}</h2>
        <ul className="divide-y divide-line text-sm">
          {items.map((it) => (
            <li key={it.id} className="flex justify-between gap-4 py-3">
              <span>
                <span className="font-semibold">{it.productName}</span>
                <span className="block text-xs text-mocha">
                  {colorName(it.color)} · {it.size} {it.bundle && `· ${it.bundle}`}
                </span>
              </span>
              <span className="shrink-0">× {it.qty}</span>
            </li>
          ))}
        </ul>
        {gifts.length > 0 && <p className="mt-2 text-xs font-semibold text-sale">🎁 {gifts.join(", ")}</p>}
        <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-cocoa">{t.cart.subtotal}</dt><dd>{peso(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between text-sage"><dt>{t.cart.discount}</dt><dd>−{peso(o.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-cocoa">{t.cart.shipping}</dt><dd>{o.shippingFee ? peso(o.shippingFee) : t.cart.free}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>{t.cart.total}</dt><dd>{peso(o.total)}</dd></div>
          <p className="pt-1 text-xs text-mocha">{o.paymentMethod === "cod" ? t.checkout.cod : o.paymentMethod === "gcash" ? t.checkout.gcash : t.checkout.bank}</p>
        </dl>
        <p className="mt-4 text-xs text-mocha">
          {maskName(o.name)} · {maskPhone(o.phone)} · {o.city}, {o.province}
        </p>
      </section>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/shop" className="btn-primary">{t.cart.continue}</Link>
        {settings.messengerUrl && (
          <a href={settings.messengerUrl} target="_blank" rel="noopener noreferrer" className="btn-outline">
            <MessageCircle className="size-4" /> {t.order.messageUs}
          </a>
        )}
        {settings.hotlines[0] && (
          <a href={`tel:${settings.hotlines[0]}`} className="btn-outline">
            <Phone className="size-4" /> {settings.hotlines[0]}
          </a>
        )}
      </div>
    </div>
  );
}
