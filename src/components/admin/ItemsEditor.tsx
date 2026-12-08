"use client";

import { Plus, Trash2 } from "lucide-react";
import { peso } from "@/lib/format";
import { fmt } from "@/lib/admin/i18n";
import { inputCls, selectCls } from "./ui";
import { useT } from "./I18nProvider";

export type CatalogProduct = {
  id: number;
  code: string;
  name: string;
  price: number;
  active: boolean;
  variants: { id: number; sku: string; color: string; colorName: string; size: string; stock: number; active: boolean }[];
};

export type EditItem = {
  key: string;
  id?: number;
  productId: number | null;
  variantId: number | null;
  color: string;
  size: string;
  qty: number;
  unitPrice: number;
  /** Description for legacy rows whose variant no longer exists */
  label?: string;
};

let seq = 0;
export const newKey = () => `n${Date.now().toString(36)}${seq++}`;

const SIZE_ORDER = ["XS", "S", "M", "L", "XL", "2XL", "XXL", "3XL", "XXXL", "4XL", "5XL", "FREE"];
const sizeSort = (a: string, b: string) => {
  const ia = SIZE_ORDER.indexOf(a);
  const ib = SIZE_ORDER.indexOf(b);
  if (ia !== -1 && ib !== -1) return ia - ib;
  if (ia !== -1) return -1;
  if (ib !== -1) return 1;
  return a.localeCompare(b, undefined, { numeric: true });
};

function resolveVariant(p: CatalogProduct | undefined, color: string, size: string) {
  return p?.variants.find((v) => v.color === color && v.size === size) ?? null;
}

export function ItemsEditor({ catalog, items, onChange }: { catalog: CatalogProduct[]; items: EditItem[]; onChange: (items: EditItem[]) => void }) {
  const t = useT();
  const pMap = new Map(catalog.map((p) => [p.id, p]));
  const update = (key: string, patch: Partial<EditItem>) =>
    onChange(
      items.map((it) => {
        if (it.key !== key) return it;
        const next = { ...it, ...patch };
        const p = next.productId ? pMap.get(next.productId) : undefined;
        if (p && ("color" in patch || "size" in patch || "productId" in patch)) {
          next.variantId = resolveVariant(p, next.color, next.size)?.id ?? null;
        }
        return next;
      }),
    );
  const addRow = () => {
    const p = catalog.find((x) => x.active && x.variants.length) ?? catalog[0];
    const v = p?.variants.find((x) => x.active) ?? p?.variants[0];
    onChange([...items, { key: newKey(), productId: p?.id ?? null, variantId: v?.id ?? null, color: v?.color ?? "", size: v?.size ?? "", qty: 1, unitPrice: p?.price ?? 0 }]);
  };

  return (
    <div>
      <div className="space-y-2.5">
        {items.map((it) => {
          const p = it.productId ? pMap.get(it.productId) : undefined;
          const colors = p ? [...new Map(p.variants.map((v) => [v.color, v.colorName])).entries()] : [];
          const sizes = p ? [...new Set(p.variants.filter((v) => v.color === it.color).map((v) => v.size))].sort(sizeSort) : [];
          const v = p ? resolveVariant(p, it.color, it.size) : null;
          return (
            <div key={it.key} className="rounded-xl border border-line bg-cream/60 p-2.5">
              {it.label && !it.productId ? (
                <div className="mb-2 text-xs text-sale">{fmt(t.items.legacy, { v: it.label })}</div>
              ) : null}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-[2fr_1fr_1fr_4.5rem_6.5rem_auto]">
                <select
                  className={`${selectCls} col-span-2 sm:col-span-1`}
                  value={it.productId ?? ""}
                  aria-label={t.items.product}
                  onChange={(e) => {
                    const np = pMap.get(Number(e.target.value));
                    const nv = np?.variants.find((x) => x.active) ?? np?.variants[0];
                    update(it.key, { productId: np?.id ?? null, color: nv?.color ?? "", size: nv?.size ?? "", unitPrice: np?.price ?? it.unitPrice, label: undefined });
                  }}
                >
                  <option value="">{t.items.pickProduct}</option>
                  {catalog.map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {cp.code} · {cp.name}
                      {cp.active ? "" : t.items.hiddenSuffix}
                    </option>
                  ))}
                </select>
                <select
                  className={selectCls}
                  value={it.color}
                  aria-label={t.items.color}
                  onChange={(e) => {
                    const color = e.target.value;
                    const sz = p?.variants.find((x) => x.color === color && x.size === it.size)?.size ?? p?.variants.find((x) => x.color === color)?.size ?? "";
                    update(it.key, { color, size: sz });
                  }}
                  disabled={!p}
                >
                  {colors.map(([k, n]) => (
                    <option key={k} value={k}>
                      {n}
                    </option>
                  ))}
                </select>
                <select className={selectCls} value={it.size} aria-label={t.items.size} onChange={(e) => update(it.key, { size: e.target.value })} disabled={!p}>
                  {sizes.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  className={inputCls}
                  value={it.qty}
                  aria-label={t.items.qty}
                  onChange={(e) => update(it.key, { qty: Math.max(1, parseInt(e.target.value) || 1) })}
                />
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={it.unitPrice}
                  aria-label={t.items.unitPrice}
                  onChange={(e) => update(it.key, { unitPrice: Math.max(0, parseInt(e.target.value) || 0) })}
                />
                <button type="button" className="btn-ghost px-2 py-2 text-sale" onClick={() => onChange(items.filter((x) => x.key !== it.key))} aria-label={t.common.removeRow}>
                  <Trash2 className="size-4" />
                </button>
              </div>
              <div className="mt-1.5 flex flex-wrap justify-between gap-2 text-xs text-mocha">
                <span>
                  {v ? (
                    <>
                      {fmt(t.items.skuStock, { sku: v.sku, stock: v.stock })}
                      {!v.active ? t.items.variantHidden : ""}
                      {v.stock < it.qty ? <b className="ml-1 text-sale">{t.items.notEnough}</b> : null}
                    </>
                  ) : p ? (
                    <b className="text-sale">{t.items.noVariant}</b>
                  ) : null}
                </span>
                <span className="font-medium text-espresso">= {peso(it.qty * it.unitPrice)}</span>
              </div>
            </div>
          );
        })}
      </div>
      <button type="button" onClick={addRow} className="btn-outline mt-3 px-3.5 py-2 text-xs">
        <Plus className="size-4" /> {t.items.addItem}
      </button>
    </div>
  );
}

export function Totals({
  subtotal,
  discount,
  shippingFee,
  onDiscount,
  onShipping,
}: {
  subtotal: number;
  discount: number;
  shippingFee: number;
  onDiscount: (n: number) => void;
  onShipping: (n: number) => void;
}) {
  const t = useT();
  const total = Math.max(0, subtotal - Math.min(discount, subtotal) + shippingFee);
  return (
    <dl className="mt-4 space-y-2 rounded-xl bg-sand/60 p-3 text-sm">
      <div className="flex items-center justify-between">
        <dt className="text-cocoa">{t.items.subtotal}</dt>
        <dd className="font-medium tabular-nums">{peso(subtotal)}</dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-cocoa">{t.items.discount}</dt>
        <dd>
          <input type="number" min={0} className={`${inputCls} w-28 text-right`} value={discount} onChange={(e) => onDiscount(Math.max(0, parseInt(e.target.value) || 0))} aria-label={t.items.discount} />
        </dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-cocoa">{t.items.shipping}</dt>
        <dd>
          <input type="number" min={0} className={`${inputCls} w-28 text-right`} value={shippingFee} onChange={(e) => onShipping(Math.max(0, parseInt(e.target.value) || 0))} aria-label={t.items.shipping} />
        </dd>
      </div>
      <div className="flex items-center justify-between border-t border-line pt-2 text-base">
        <dt className="font-semibold">{t.items.grandTotal}</dt>
        <dd className="font-semibold tabular-nums">{peso(total)}</dd>
      </div>
    </dl>
  );
}
