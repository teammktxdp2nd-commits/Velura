"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, Lock, Tag, Loader2, PhoneCall } from "lucide-react";
import { useCart, useShop } from "./providers";
import { useQuote } from "./use-quote";
import { CartLineView, FreeShipBar } from "./cart-drawer";
import { readUtm, track } from "./tracking";
import { placeOrder, saveCheckoutDraft } from "@/app/actions/shop";
import { getStoreVisit } from "@/lib/analytics/browser";
import { normalizePhone } from "@/lib/format";

type Fields = { name: string; phone: string; email: string; province: string; city: string; barangay: string; address: string; note: string };
const EMPTY: Fields = { name: "", phone: "", email: "", province: "", city: "", barangay: "", address: "", note: "" };
const SAVED_KEY = "velura_checkout_info";

export function CheckoutForm({ provinces }: { provinces: string[] }) {
  const { t, money, f, settings, lang } = useShop();
  const cart = useCart();
  const router = useRouter();
  const { quote, loading, failed } = useQuote(true);
  const [v, setV] = useState<Fields>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Fields | "form", string>>>({});
  const [payment, setPayment] = useState<"cod" | "gcash" | "bank">(settings.codEnabled ? "cod" : settings.gcashEnabled ? "gcash" : "bank");
  const [discreet, setDiscreet] = useState(true);
  const [couponInput, setCouponInput] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const draftCode = useRef<string | undefined>(undefined);
  const tracked = useRef(false);

  // Restore saved contact details from a previous order on this device
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(SAVED_KEY) || "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (s) setV((x) => ({ ...x, ...s, note: "" }));
    } catch {}
    setCouponInput(cart.coupon);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (quote && quote.lines.length && !tracked.current) {
      tracked.current = true;
      track("InitiateCheckout", { value: quote.total, ids: quote.lines.map((l) => l.productCode) });
    }
  }, [quote]);

  // Abandoned checkout capture: save a draft once a valid phone is typed
  useEffect(() => {
    if (!normalizePhone(v.phone) || !cart.lines.length) return;
    const id = setTimeout(async () => {
      const code = await saveCheckoutDraft({
        code: draftCode.current,
        name: v.name,
        phone: v.phone,
        province: v.province,
        city: v.city,
        lines: cart.lines,
        lang,
      });
      if (code) draftCode.current = code;
    }, 1500);
    return () => clearTimeout(id);
  }, [v.phone, v.name, v.province, v.city, cart.lines, lang]);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setV((x) => ({ ...x, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const validate = () => {
    const e: typeof errors = {};
    if (v.name.trim().length < 2) e.name = t.checkout.errors.name;
    if (!normalizePhone(v.phone)) e.phone = t.checkout.errors.phone;
    if (!v.province) e.province = t.checkout.errors.province;
    if (v.city.trim().length < 2) e.city = t.checkout.errors.city;
    if (!v.barangay.trim()) e.barangay = t.checkout.errors.barangay;
    if (v.address.trim().length < 3) e.address = t.checkout.errors.street;
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) document.getElementById(`f-${first}`)?.focus();
    return !first;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cart.lines.length) return setErrors({ form: t.checkout.errors.empty });
    if (!validate()) return;
    setSubmitting(true);
    const r = await placeOrder({
      ...v,
      paymentMethod: payment,
      discreet,
      coupon: cart.coupon,
      lang,
      lines: cart.lines,
      utm: readUtm(),
      analyticsSession: getStoreVisit()?.id,
      draftCode: draftCode.current,
    }).catch(() => null);
    if (!r) {
      setSubmitting(false);
      setErrors({ form: t.checkout.errors.generic });
      return;
    }
    if (r.ok) {
      try {
        localStorage.setItem(SAVED_KEY, JSON.stringify({ ...v, note: "" }));
        sessionStorage.setItem("velura_last_order", JSON.stringify({ code: r.code, total: r.total }));
      } catch {}
      cart.clear();
      router.push(`/order/${r.code}?new=1`);
      return;
    }
    setSubmitting(false);
    const map: Record<string, keyof Fields> = { name: "name", phone: "phone", province: "province", city: "city", barangay: "barangay", address: "address" };
    if (map[r.error]) setErrors({ [map[r.error]]: t.checkout.errors[r.error === "address" ? "street" : (r.error as "name")] });
    else setErrors({ form: r.error === "cart" ? t.cart.title + ": " + (lang === "tl" ? "may item na hindi available" : lang === "ms" ? "sesetengah item tidak tersedia" : "some items are unavailable") : t.checkout.errors.generic });
  };

  if (cart.ready && !cart.lines.length) {
    return (
      <div className="py-20 text-center">
        <p className="text-cocoa">{t.cart.empty}</p>
        <Link href="/shop" className="btn-primary mt-6">
          {t.cart.continue}
        </Link>
      </div>
    );
  }

  const field = (k: keyof Fields, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block">
      <span className="label">{label}</span>
      <input id={`f-${k}`} value={v[k]} onChange={set(k)} className={`input ${errors[k] ? "border-sale" : ""}`} aria-invalid={!!errors[k]} {...props} />
      {errors[k] && <span className="mt-1 block text-xs font-medium text-sale">{errors[k]}</span>}
    </label>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-8 lg:grid-cols-[1fr_420px] lg:gap-12">
      <div className="space-y-8">
        <section>
          <h2 className="h-display mb-4 text-2xl">{t.checkout.contact}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">{field("name", t.checkout.name, { autoComplete: "name", maxLength: 100 })}</div>
            {field("phone", t.checkout.phone, { inputMode: "tel", autoComplete: "tel", placeholder: t.checkout.phoneHint, maxLength: 16 })}
            {field("email", t.checkout.email, { type: "email", autoComplete: "email", maxLength: 120 })}
          </div>
        </section>

        <section>
          <h2 className="h-display mb-4 text-2xl">{t.checkout.address}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="label">{t.checkout.province}</span>
              <select id="f-province" value={v.province} onChange={set("province")} className={`input ${errors.province ? "border-sale" : ""}`}>
                <option value="">{t.checkout.selectProvince}</option>
                {provinces.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
              {errors.province && <span className="mt-1 block text-xs font-medium text-sale">{errors.province}</span>}
            </label>
            {field("city", t.checkout.city, { autoComplete: "address-level2", maxLength: 80 })}
            {field("barangay", t.checkout.barangay, { maxLength: 80 })}
            <div className="sm:col-span-2">{field("address", t.checkout.street, { autoComplete: "street-address", maxLength: 250 })}</div>
            <label className="block sm:col-span-2">
              <span className="label">{t.checkout.note}</span>
              <textarea value={v.note} onChange={set("note")} rows={2} maxLength={500} className="input" />
            </label>
          </div>
        </section>

        <section>
          <h2 className="h-display mb-4 text-2xl">{t.checkout.payment}</h2>
          <div className="space-y-2.5">
            {settings.codEnabled && (
              <PayOption on={payment === "cod"} onClick={() => setPayment("cod")} title={t.checkout.cod} desc={t.checkout.codDesc} />
            )}
            {settings.gcashEnabled && (
              <PayOption
                on={payment === "gcash"}
                onClick={() => setPayment("gcash")}
                title={t.checkout.gcash}
                desc={f(t.checkout.gcashDesc, { name: settings.gcashName, number: settings.gcashNumber })}
              />
            )}
            {settings.bankEnabled && (
              <PayOption on={payment === "bank"} onClick={() => setPayment("bank")} title={t.checkout.bank} desc={settings.bankInfo} />
            )}
          </div>
          {settings.discreetPackagingOption && (
            <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" checked={discreet} onChange={(e) => setDiscreet(e.target.checked)} className="size-4 accent-espresso" />
              {t.checkout.discreet}
            </label>
          )}
        </section>
      </div>

      {/* Summary */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="card p-5 sm:p-6">
          <h2 className="h-display text-2xl">{t.checkout.summary}</h2>
          {quote && (
            <div className="mt-3">
              <FreeShipBar remaining={quote.freeShipRemaining} reached={quote.freeShipping} />
            </div>
          )}
          <div className="divide-y divide-line">
            {!quote && <p className="py-6 text-center text-sm text-mocha" role="status">{failed ? t.checkout.errors.generic : t.common.loading}</p>}
            {quote?.lines.map((l) => (
              <CartLineView key={l.key} line={l} />
            ))}
          </div>

          <div className="mt-2 flex gap-2 border-t border-line pt-4">
            <div className="relative flex-1">
              <Tag className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-mocha" />
              <input
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder={t.checkout.coupon}
                className="input py-2.5 pl-10 uppercase"
                maxLength={40}
              />
            </div>
            <button type="button" onClick={() => cart.setCoupon(couponInput.trim())} className="btn-outline px-4 py-2.5">
              {t.checkout.applyCoupon}
            </button>
          </div>
          {quote?.coupon && (
            <p className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${quote.coupon.valid ? "text-sage" : "text-sale"}`}>
              {quote.coupon.valid && <Check className="size-3.5" />} {quote.coupon.code}: {quote.coupon.message}
            </p>
          )}

          {quote && (
            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-cocoa">{t.cart.subtotal}</dt>
                <dd className="font-semibold">{money(quote.subtotal)}</dd>
              </div>
              {quote.discount > 0 && (
                <div className="flex justify-between text-sage">
                  <dt>{t.cart.discount}</dt>
                  <dd className="font-semibold">−{money(quote.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-cocoa">{t.cart.shipping}</dt>
                <dd className="font-semibold">{quote.shippingFee ? money(quote.shippingFee) : <span className="text-sage">{t.cart.free}</span>}</dd>
              </div>
              <div className="flex items-baseline justify-between border-t border-line pt-3">
                <dt className="font-semibold">{t.cart.total}</dt>
                <dd className="text-2xl font-bold">{money(quote.total)}</dd>
              </div>
              {quote.compareSubtotal > quote.subtotal && (
                <p className="text-right text-xs font-semibold text-sale">
                  {f(t.product.save, { amount: money(quote.compareSubtotal - quote.subtotal + quote.discount) })}
                </p>
              )}
            </dl>
          )}

          {errors.form && <p className="mt-4 rounded-xl bg-sale/10 px-4 py-3 text-sm font-medium text-sale">{errors.form}</p>}

          <button type="submit" disabled={submitting || loading || !quote?.valid} className="btn-primary mt-5 h-14 w-full text-base">
            {submitting ? <Loader2 className="size-5 animate-spin" /> : <Lock className="size-4" />}
            {submitting ? t.checkout.placing : `${t.checkout.placeOrder} · ${quote ? money(quote.total) : ""}`}
          </button>
          <p className="mt-3 flex items-start gap-2 text-xs leading-relaxed text-mocha">
            <PhoneCall className="mt-0.5 size-3.5 shrink-0" /> {t.checkout.confirmCall}
          </p>
          <p className="mt-2 text-xs text-mocha">
            {t.checkout.agree}{" "}
            <Link href="/policy/terms" className="underline">
              {t.footer.terms}
            </Link>{" "}
            ·{" "}
            <Link href="/policy/privacy" className="underline">
              {t.footer.privacy}
            </Link>
          </p>
        </div>
      </aside>
    </form>
  );
}

function PayOption({ on, onClick, title, desc }: { on: boolean; onClick: () => void; title: string; desc: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`flex w-full items-start gap-3 rounded-2xl border-2 bg-white px-4 py-3.5 text-left transition ${on ? "border-espresso" : "border-line hover:border-taupe"}`}
    >
      <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${on ? "border-espresso bg-espresso" : "border-taupe"}`}>
        {on && <Check className="size-3 text-cream" strokeWidth={3} />}
      </span>
      <span>
        <span className="block text-[15px] font-semibold">{title}</span>
        {desc && <span className="mt-0.5 block whitespace-pre-line text-xs text-mocha">{desc}</span>}
      </span>
    </button>
  );
}
