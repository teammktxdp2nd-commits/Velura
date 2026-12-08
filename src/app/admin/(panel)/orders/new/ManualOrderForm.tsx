"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { ItemsEditor, Totals, type CatalogProduct, type EditItem } from "@/components/admin/ItemsEditor";
import { Section, inputCls, selectCls } from "@/components/admin/ui";
import type { ActionState } from "@/lib/admin/types";
import { useT } from "@/components/admin/I18nProvider";
import { createManualOrder } from "../actions";

export function ManualOrderForm({ catalog, provinces, defaultShipping }: { catalog: CatalogProduct[]; provinces: string[]; defaultShipping: number }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(null);
  const [items, setItems] = useState<EditItem[]>([]);
  const [shippingFee, setShipping] = useState(defaultShipping);
  const [discount, setDiscount] = useState(0);
  const [c, setC] = useState({
    name: "",
    phone: "",
    email: "",
    province: "",
    city: "",
    barangay: "",
    address: "",
    note: "",
    saleNote: "",
    source: "Messenger",
    paymentMethod: "cod" as "cod" | "gcash" | "bank",
    status: "confirmed" as "new" | "confirmed",
    discreet: false,
  });
  const set = <K extends keyof typeof c>(k: K, v: (typeof c)[K]) => setC((s) => ({ ...s, [k]: v }));
  const subtotal = items.reduce((s, it) => s + it.qty * it.unitPrice, 0);

  const submit = () =>
    start(async () => {
      if (items.some((it) => !it.variantId)) {
        setState({ ok: false, message: t.manual.pickAll, ts: Date.now() });
        return;
      }
      const res = await createManualOrder({
        ...c,
        shippingFee,
        discount,
        items: items.map((it) => ({ variantId: it.variantId!, qty: it.qty, unitPrice: it.unitPrice })),
      });
      setState(res);
      const data = res?.data as { id: number } | undefined;
      if (res?.ok && data) router.push(`/admin/orders/${data.id}`);
    });

  const field = (k: "name" | "phone" | "email" | "city" | "barangay" | "address", label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label text-xs" htmlFor={`m-${k}`}>
        {label}
      </label>
      <input id={`m-${k}`} className={inputCls} value={c[k]} onChange={(e) => set(k, e.target.value)} {...props} />
    </div>
  );

  return (
    <div className="space-y-4">
      <Section title={t.manual.customer}>
        <div className="grid gap-3 sm:grid-cols-2">
          {field("name", t.manual.name, { required: true })}
          {field("phone", t.manual.phone, { inputMode: "tel", placeholder: "09XXXXXXXXX", required: true })}
          <div>
            <label className="label text-xs" htmlFor="m-province">
              {t.common.province}
            </label>
            <input id="m-province" list="ph-provinces" className={inputCls} value={c.province} onChange={(e) => set("province", e.target.value)} />
            <datalist id="ph-provinces">
              {provinces.map((p) => (
                <option key={p} value={p} />
              ))}
            </datalist>
          </div>
          {field("city", t.common.city)}
          {field("barangay", t.common.barangay)}
          {field("address", t.common.fullAddress)}
          {field("email", t.common.email, { type: "email" })}
          <div>
            <label className="label text-xs" htmlFor="m-source">
              {t.manual.source}
            </label>
            <select id="m-source" className={selectCls} value={c.source} onChange={(e) => set("source", e.target.value)}>
              {Object.entries(t.manual.sources).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label text-xs" htmlFor="m-note">
              {t.manual.customerNote}
            </label>
            <textarea id="m-note" className={`${inputCls} min-h-16`} value={c.note} onChange={(e) => set("note", e.target.value)} />
          </div>
        </div>
      </Section>

      <Section title={t.manual.items}>
        <ItemsEditor catalog={catalog} items={items} onChange={setItems} />
        <Totals subtotal={subtotal} discount={discount} shippingFee={shippingFee} onDiscount={setDiscount} onShipping={setShipping} />
      </Section>

      <Section title={t.manual.paySection}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label text-xs" htmlFor="m-pay">
              {t.manual.payment}
            </label>
            <select id="m-pay" className={selectCls} value={c.paymentMethod} onChange={(e) => set("paymentMethod", e.target.value as typeof c.paymentMethod)}>
              {(["cod", "gcash", "bank"] as const).map((m) => (
                <option key={m} value={m}>
                  {t.paymentLong[m]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-xs" htmlFor="m-status">
              {t.manual.initialStatus}
            </label>
            <select id="m-status" className={selectCls} value={c.status} onChange={(e) => set("status", e.target.value as typeof c.status)}>
              <option value="confirmed">{t.manual.stConfirmed}</option>
              <option value="new">{t.manual.stNew}</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="label text-xs" htmlFor="m-salenote">
              {t.manual.internalNote}
            </label>
            <textarea id="m-salenote" className={`${inputCls} min-h-16`} value={c.saleNote} onChange={(e) => set("saleNote", e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="size-4" checked={c.discreet} onChange={(e) => set("discreet", e.target.checked)} />
            {t.manual.discreet}
          </label>
        </div>
      </Section>

      <div className="sticky bottom-16 z-10 flex flex-wrap items-center justify-end gap-3 rounded-xl bg-cream/95 py-2 backdrop-blur lg:bottom-0">
        {state?.message ? <p className={`text-sm ${state.ok ? "text-sage" : "text-sale"}`}>{state.message}</p> : null}
        <button type="button" className="btn-primary px-6 py-3" disabled={pending || !items.length} onClick={submit}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : null} {t.manual.submit}
        </button>
      </div>
    </div>
  );
}
