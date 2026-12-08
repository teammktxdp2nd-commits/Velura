"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { I18nText, SizeRow } from "@/db/schema";
import { peso } from "@/lib/format";
import { fmt } from "@/lib/admin/i18n";
import type { ActionState } from "@/lib/admin/types";
import { useT } from "@/components/admin/I18nProvider";
import { ImagesEditor } from "@/components/admin/ImageField";
import { Section, inputCls, selectCls } from "@/components/admin/ui";
import { deleteProductAction, saveProductAction } from "../actions";

type VariantRow = { key: string; id?: number; color: string; size: string; sku: string; stock: number; image: string | null; active: boolean; sort: number };
type OfferRow = {
  key: string;
  id?: number;
  qty: number;
  price: number;
  comparePrice: number;
  freeShipping: boolean;
  label: I18nText;
  gift: I18nText;
  highlight: boolean;
  active: boolean;
  sort: number;
};
export type ProductForm = {
  id: number;
  slug: string;
  code: string;
  categoryId: number | null;
  name: I18nText;
  shortDesc: I18nText;
  description: I18nText;
  highlights: I18nText;
  material: string;
  price: number;
  comparePrice: number;
  images: string[];
  sizeChart: (SizeRow & { key: string })[];
  tags: string;
  active: boolean;
  featured: boolean;
  isNew: boolean;
  soldBase: number;
  sort: number;
  variants: VariantRow[];
  offers: OfferRow[];
};

let seq = 0;
const k = () => `k${Date.now().toString(36)}${seq++}`;
const int = (v: string) => Math.max(0, parseInt(v) || 0);
function stripKey<T extends { key: string }>(o: T): Omit<T, "key"> {
  const c: Partial<T> = { ...o };
  delete c.key;
  return c as Omit<T, "key">;
}

export function ProductEditor({
  initial,
  categories,
  colors,
}: {
  initial: ProductForm;
  categories: { id: number; name: string }[];
  colors: { key: string; name: string; hex: string }[];
}) {
  const t = useT();
  const [f, setF] = useState(initial);
  const [lang, setLang] = useState<"en" | "tl">("en");
  const [state, setState] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const [dirty, setDirty] = useState(false);
  const set = <K extends keyof ProductForm>(key: K, v: ProductForm[K]) => {
    setF((s) => ({ ...s, [key]: v }));
    setDirty(true);
  };
  const setI18n = (key: "name" | "shortDesc" | "description" | "highlights", l: "en" | "tl", v: string) => set(key, { ...f[key], [l]: v });
  const updVariant = (key: string, patch: Partial<VariantRow>) => set("variants", f.variants.map((v) => (v.key === key ? { ...v, ...patch } : v)));
  const updOffer = (key: string, patch: Partial<OfferRow>) => set("offers", f.offers.map((o) => (o.key === key ? { ...o, ...patch } : o)));
  const updSize = (key: string, patch: Partial<SizeRow>) => set("sizeChart", f.sizeChart.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const save = () =>
    start(async () => {
      const res = await saveProductAction({
        ...f,
        tags: f.tags
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        sizeChart: f.sizeChart.map(stripKey),
        variants: f.variants.map(stripKey),
        offers: f.offers.map(stripKey),
      });
      setState(res);
      if (res?.ok) setDirty(false);
    });

  const text = (label: string, key: "name" | "shortDesc" | "description" | "highlights", rows = 0) => (
    <div className="grid gap-3 lg:grid-cols-2">
      {(["en", "tl"] as const).map((l) => (
        <div key={l} className={lang === l ? "" : "hidden lg:block"}>
          <label className="label text-xs" htmlFor={`p-${key}-${l}`}>
            {label} <span className="text-mocha">({l.toUpperCase()})</span>
          </label>
          {rows ? (
            <textarea id={`p-${key}-${l}`} className={inputCls} rows={rows} value={f[key][l]} onChange={(e) => setI18n(key, l, e.target.value)} />
          ) : (
            <input id={`p-${key}-${l}`} className={inputCls} value={f[key][l]} onChange={(e) => setI18n(key, l, e.target.value)} />
          )}
        </div>
      ))}
    </div>
  );

  const num = (label: string, key: "price" | "comparePrice" | "soldBase" | "sort") => (
    <div>
      <label className="label text-xs" htmlFor={`p-${key}`}>
        {label}
      </label>
      <input
        id={`p-${key}`}
        type="number"
        className={inputCls}
        value={f[key]}
        onChange={(e) => set(key, key === "sort" ? parseInt(e.target.value) || 0 : int(e.target.value))}
      />
    </div>
  );

  return (
    <div className="space-y-4 pb-4">
      <datalist id="color-keys">
        {colors.map((c) => (
          <option key={c.key} value={c.key}>
            {c.name}
          </option>
        ))}
      </datalist>

      <Section title={t.products.basics}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label text-xs" htmlFor="p-code">
              {t.products.fCode}
            </label>
            <input id="p-code" className={`${inputCls} uppercase`} value={f.code} onChange={(e) => set("code", e.target.value)} />
          </div>
          <div>
            <label className="label text-xs" htmlFor="p-slug">
              {t.products.fSlug}
            </label>
            <input id="p-slug" className={inputCls} value={f.slug} onChange={(e) => set("slug", e.target.value)} />
          </div>
          <div>
            <label className="label text-xs" htmlFor="p-cat">
              {t.products.fCategory}
            </label>
            <select id="p-cat" className={selectCls} value={f.categoryId ?? ""} onChange={(e) => set("categoryId", e.target.value ? Number(e.target.value) : null)}>
              <option value="">{t.products.noCategory}</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label text-xs" htmlFor="p-material">
              {t.products.fMaterial}
            </label>
            <input id="p-material" className={inputCls} value={f.material} onChange={(e) => set("material", e.target.value)} />
          </div>
          {num(t.products.fPrice, "price")}
          {num(t.products.fCompare, "comparePrice")}
          {num(t.products.fSoldBase, "soldBase")}
          {num(t.products.fSort, "sort")}
          <div className="sm:col-span-2">
            <label className="label text-xs" htmlFor="p-tags">
              {t.products.fTags}
            </label>
            <input id="p-tags" className={inputCls} value={f.tags} onChange={(e) => set("tags", e.target.value)} />
          </div>
          <div className="flex flex-wrap items-end gap-4 pb-2 text-sm sm:col-span-2">
            {(
              [
                ["active", t.products.fActive],
                ["featured", t.products.fFeatured],
                ["isNew", t.products.fIsNew],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input type="checkbox" className="size-4" checked={f[key]} onChange={(e) => set(key, e.target.checked)} /> {label}
              </label>
            ))}
          </div>
        </div>
      </Section>

      <Section
        title={t.products.content}
        actions={
          <div className="flex rounded-full border border-line p-0.5 text-xs lg:hidden" role="tablist">
            {(["en", "tl"] as const).map((l) => (
              <button
                key={l}
                type="button"
                role="tab"
                aria-selected={lang === l}
                className={`rounded-full px-3 py-1 ${lang === l ? "bg-espresso text-cream" : ""}`}
                onClick={() => setLang(l)}
              >
                {l === "en" ? t.products.contentEn : t.products.contentTl}
              </button>
            ))}
          </div>
        }
      >
        <div className="space-y-3">
          {text(t.products.fName, "name")}
          {text(t.products.fShortDesc, "shortDesc", 2)}
          {text(t.products.fDescription, "description", 6)}
          {text(t.products.fHighlights, "highlights", 4)}
        </div>
      </Section>

      <Section title={t.products.images}>
        <ImagesEditor value={f.images} onChange={(v) => set("images", v)} />
      </Section>

      <Section title={t.products.variants}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="text-left text-xs text-mocha">
                <th className="py-1.5 pr-2 font-medium">{t.products.vColor}</th>
                <th className="py-1.5 pr-2 font-medium">{t.products.vSize}</th>
                <th className="py-1.5 pr-2 font-medium">{t.products.vSku}</th>
                <th className="py-1.5 pr-2 font-medium">{t.products.vStock}</th>
                <th className="py-1.5 pr-2 font-medium">{t.products.vImage}</th>
                <th className="py-1.5 pr-2 font-medium">{t.products.vActive}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {f.variants.map((v) => {
                const col = colors.find((c) => c.key === v.color.toUpperCase());
                return (
                  <tr key={v.key} className="border-t border-line/60">
                    <td className="py-1.5 pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="size-5 shrink-0 rounded-full border border-line" style={{ background: col?.hex ?? "#fff" }} title={col?.name} />
                        <input list="color-keys" className={`${inputCls} w-28 uppercase`} value={v.color} onChange={(e) => updVariant(v.key, { color: e.target.value })} aria-label={t.products.vColor} />
                      </div>
                    </td>
                    <td className="py-1.5 pr-2">
                      <input className={`${inputCls} w-20 uppercase`} value={v.size} onChange={(e) => updVariant(v.key, { size: e.target.value })} aria-label={t.products.vSize} />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input className={`${inputCls} w-40`} value={v.sku} onChange={(e) => updVariant(v.key, { sku: e.target.value })} aria-label={t.products.vSku} />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input type="number" min={0} className={`${inputCls} w-20`} value={v.stock} onChange={(e) => updVariant(v.key, { stock: int(e.target.value) })} aria-label={t.products.vStock} />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input className={`${inputCls} w-48`} value={v.image ?? ""} onChange={(e) => updVariant(v.key, { image: e.target.value || null })} aria-label={t.products.vImage} />
                    </td>
                    <td className="py-1.5 pr-2">
                      <input type="checkbox" className="size-4" checked={v.active} onChange={(e) => updVariant(v.key, { active: e.target.checked })} aria-label={t.products.vActive} />
                    </td>
                    <td className="py-1.5">
                      <button type="button" className="rounded p-1.5 text-sale hover:bg-rose-50" onClick={() => set("variants", f.variants.filter((x) => x.key !== v.key))} aria-label={t.common.removeRow}>
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <button
          type="button"
          className="btn-outline mt-3 px-3.5 py-2 text-xs"
          onClick={() => {
            const last = f.variants[f.variants.length - 1];
            set("variants", [...f.variants, { key: k(), color: last?.color ?? "", size: "", sku: "", stock: 0, image: null, active: true, sort: f.variants.length }]);
          }}
        >
          <Plus className="size-4" /> {t.products.addVariant}
        </button>
      </Section>

      <div id="offers" className="scroll-mt-24" />
      <Section title={t.products.offers}>
        <div className="space-y-3">
          {f.offers.map((o) => (
            <div key={o.key} className={`rounded-xl border p-3 ${o.highlight ? "border-taupe bg-sand/40" : "border-line"}`}>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-[5rem_8rem_8rem_1fr_auto]">
                <div>
                  <label className="label text-xs">{t.products.oQty}</label>
                  <input type="number" min={1} className={inputCls} value={o.qty} onChange={(e) => updOffer(o.key, { qty: Math.max(1, int(e.target.value)) })} />
                </div>
                <div>
                  <label className="label text-xs">{t.products.oPrice}</label>
                  <input type="number" min={0} className={inputCls} value={o.price} onChange={(e) => updOffer(o.key, { price: int(e.target.value) })} />
                </div>
                <div>
                  <label className="label text-xs">{t.products.oCompare}</label>
                  <input type="number" min={0} className={inputCls} value={o.comparePrice} onChange={(e) => updOffer(o.key, { comparePrice: int(e.target.value) })} />
                </div>
                <div className="col-span-2 flex flex-wrap items-end gap-3 pb-2 text-sm sm:col-span-1">
                  {(
                    [
                      ["freeShipping", t.products.oFreeShip],
                      ["highlight", t.products.oHighlight],
                      ["active", t.products.oActive],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-1.5">
                      <input type="checkbox" className="size-4" checked={o[key]} onChange={(e) => updOffer(o.key, { [key]: e.target.checked })} /> {label}
                    </label>
                  ))}
                  <span className="text-xs text-mocha">{fmt(t.products.perPiece, { v: peso(o.qty ? o.price / o.qty : 0) })}</span>
                </div>
                <div className="flex items-end justify-end">
                  <button type="button" className="rounded p-2 text-sale hover:bg-rose-50" onClick={() => set("offers", f.offers.filter((x) => x.key !== o.key))} aria-label={t.common.removeRow}>
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {(["en", "tl"] as const).map((l) => (
                  <div key={l} className="grid grid-cols-2 gap-2">
                    <input
                      className={inputCls}
                      placeholder={`${t.products.oLabel} (${l.toUpperCase()})`}
                      aria-label={`${t.products.oLabel} (${l.toUpperCase()})`}
                      value={o.label[l]}
                      onChange={(e) => updOffer(o.key, { label: { ...o.label, [l]: e.target.value } })}
                    />
                    <input
                      className={inputCls}
                      placeholder={`${t.products.oGift} (${l.toUpperCase()})`}
                      aria-label={`${t.products.oGift} (${l.toUpperCase()})`}
                      value={o.gift[l]}
                      onChange={(e) => updOffer(o.key, { gift: { ...o.gift, [l]: e.target.value } })}
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <button
          type="button"
          className="btn-outline mt-3 px-3.5 py-2 text-xs"
          onClick={() =>
            set("offers", [
              ...f.offers,
              {
                key: k(),
                qty: (f.offers[f.offers.length - 1]?.qty ?? 1) + 1,
                price: 0,
                comparePrice: 0,
                freeShipping: false,
                label: { en: "", tl: "" },
                gift: { en: "", tl: "" },
                highlight: false,
                active: true,
                sort: f.offers.length,
              },
            ])
          }
        >
          <Plus className="size-4" /> {t.products.addOffer}
        </button>
      </Section>

      <Section title={t.products.sizeChart}>
        <div className="space-y-2">
          {f.sizeChart.map((r) => (
            <div key={r.key} className="grid grid-cols-2 gap-2 rounded-xl border border-line p-2 sm:grid-cols-[6rem_1fr_1fr_1.5fr_auto] sm:border-0 sm:p-0">
              <input className={`${inputCls} uppercase`} placeholder={t.products.scSize} aria-label={t.products.scSize} value={r.size} onChange={(e) => updSize(r.key, { size: e.target.value })} />
              <input className={inputCls} placeholder={t.products.scWeight} aria-label={t.products.scWeight} value={r.weight ?? ""} onChange={(e) => updSize(r.key, { weight: e.target.value })} />
              <input className={inputCls} placeholder={t.products.scBust} aria-label={t.products.scBust} value={r.bust ?? ""} onChange={(e) => updSize(r.key, { bust: e.target.value })} />
              <input className={inputCls} placeholder={t.products.scNote} aria-label={t.products.scNote} value={r.note ?? ""} onChange={(e) => updSize(r.key, { note: e.target.value })} />
              <button type="button" className="justify-self-end rounded p-2 text-sale hover:bg-rose-50" onClick={() => set("sizeChart", f.sizeChart.filter((x) => x.key !== r.key))} aria-label={t.common.removeRow}>
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="btn-outline mt-3 px-3.5 py-2 text-xs" onClick={() => set("sizeChart", [...f.sizeChart, { key: k(), size: "", weight: "", bust: "", note: "" }])}>
          <Plus className="size-4" /> {t.common.addRow}
        </button>
      </Section>

      <div className="sticky bottom-16 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-cream/95 px-3 py-2 backdrop-blur lg:bottom-2">
        <button
          type="button"
          className="text-xs text-sale hover:underline"
          disabled={pending}
          onClick={() => window.confirm(t.products.confirmDeleteProduct) && start(async () => setState(await deleteProductAction(f.id)))}
        >
          {t.products.deleteProduct}
        </button>
        <div className="flex flex-wrap items-center gap-3">
          {state?.message ? <p className={`text-sm ${state.ok ? "text-sage" : "text-sale"}`}>{state.message}</p> : dirty ? <p className="text-sm text-mocha">{t.products.unsaved}</p> : null}
          <button type="button" className="btn-primary px-6 py-2.5 text-sm" disabled={pending} onClick={save}>
            {pending ? <Loader2 className="size-4 animate-spin" /> : null} {t.products.save}
          </button>
        </div>
      </div>
    </div>
  );
}
