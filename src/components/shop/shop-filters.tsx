"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { SlidersHorizontal, X, Check } from "lucide-react";
import { useShop } from "./providers";

type Opts = {
  categories: { slug: string; label: string }[];
  colors: { key: string; name: string; hex: string }[];
  sizes: string[];
  count: number;
};

const PRICE_PRESETS = [
  { min: 0, max: 500 },
  { min: 500, max: 1000 },
  { min: 1000, max: 2000 },
  { min: 2000, max: 0 },
];

function useParamsState() {
  const sp = useSearchParams();
  const list = (k: string) => (sp.get(k) || "").split(",").filter(Boolean);
  return {
    category: sp.get("category") || "",
    colors: list("color"),
    sizes: list("size"),
    min: Number(sp.get("min") || 0),
    max: Number(sp.get("max") || 0),
    inStock: sp.get("stock") === "1",
    sort: sp.get("sort") || "featured",
    q: sp.get("q") || "",
  };
}

export function useApplyParams() {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, start] = useTransition();
  const apply = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    start(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }));
  };
  return { apply, pending };
}

function FilterBody({ opts }: { opts: Opts }) {
  const { t, money } = useShop();
  const s = useParamsState();
  const { apply } = useApplyParams();
  const toggle = (k: "color" | "size", list: string[], v: string) => {
    const next = list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
    apply({ [k]: next.join(",") || null });
  };
  const [min, setMin] = useState(s.min ? String(s.min) : "");
  const [max, setMax] = useState(s.max ? String(s.max) : "");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMin(s.min ? String(s.min) : "");
    setMax(s.max ? String(s.max) : "");
  }, [s.min, s.max]);

  return (
    <div className="space-y-8">
      {opts.categories.length > 0 && (
        <fieldset>
          <legend className="eyebrow mb-3">{t.shop.category}</legend>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => apply({ category: null })} className={`chip ${!s.category ? "chip-active" : ""}`}>
              {t.nav.allProducts}
            </button>
            {opts.categories.map((c) => (
              <button key={c.slug} onClick={() => apply({ category: c.slug })} className={`chip ${s.category === c.slug ? "chip-active" : ""}`}>
                {c.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {opts.colors.length > 0 && (
        <fieldset>
          <legend className="eyebrow mb-3">{t.shop.color}</legend>
          <div className="grid grid-cols-2 gap-2">
            {opts.colors.map((c) => {
              const on = s.colors.includes(c.key);
              return (
                <button
                  key={c.key}
                  onClick={() => toggle("color", s.colors, c.key)}
                  aria-pressed={on}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-sm transition ${on ? "border-espresso bg-white" : "border-line bg-white/60 hover:border-taupe"}`}
                >
                  <span className="relative grid size-5 place-items-center rounded-full border border-black/10" style={{ background: c.hex }}>
                    {on && <Check className="size-3 text-white mix-blend-difference" strokeWidth={3} />}
                  </span>
                  {c.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      {opts.sizes.length > 0 && (
        <fieldset>
          <legend className="eyebrow mb-3">{t.shop.size}</legend>
          <div className="flex flex-wrap gap-2">
            {opts.sizes.map((z) => (
              <button
                key={z}
                onClick={() => toggle("size", s.sizes, z)}
                aria-pressed={s.sizes.includes(z)}
                className={`min-w-12 rounded-xl border px-3 py-2 text-sm font-semibold transition ${s.sizes.includes(z) ? "border-espresso bg-espresso text-cream" : "border-line bg-white hover:border-taupe"}`}
              >
                {z}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="eyebrow mb-3">{t.shop.price}</legend>
        <div className="flex flex-wrap gap-2">
          {PRICE_PRESETS.map((p) => {
            const on = s.min === p.min && s.max === p.max;
            const label = p.max ? `${money(p.min)} – ${money(p.max)}` : `${money(p.min)}+`;
            return (
              <button
                key={label}
                onClick={() => apply(on ? { min: null, max: null } : { min: p.min ? String(p.min) : null, max: p.max ? String(p.max) : null })}
                className={`chip ${on ? "chip-active" : ""}`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <form
          className="mt-3 flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply({ min: min || null, max: max || null });
          }}
        >
          <input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} placeholder={t.shop.min} className="input py-2" />
          <span className="text-mocha">–</span>
          <input inputMode="numeric" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} placeholder={t.shop.max} className="input py-2" />
          <button className="btn-outline px-4 py-2">OK</button>
        </form>
      </fieldset>
      <label className="flex cursor-pointer items-center gap-3 text-sm font-medium">
        <input type="checkbox" checked={s.inStock} onChange={(e) => apply({ stock: e.target.checked ? "1" : null })} className="size-4 accent-espresso" />
        {t.shop.inStock}
      </label>
    </div>
  );
}

export function ShopToolbar({ opts }: { opts: Opts }) {
  const { t, f } = useShop();
  const s = useParamsState();
  const { apply, pending } = useApplyParams();
  const [open, setOpen] = useState(false);
  const active = s.colors.length + s.sizes.length + (s.category ? 1 : 0) + (s.min || s.max ? 1 : 0) + (s.inStock ? 1 : 0);
  const sorts = [
    ["featured", t.shop.sortFeatured],
    ["best", t.shop.sortBest],
    ["new", t.shop.sortNew],
    ["price_asc", t.shop.sortPriceAsc],
    ["price_desc", t.shop.sortPriceDesc],
  ] as const;

  return (
    <>
      <div className="sticky top-16 z-20 -mx-4 mb-6 flex items-center justify-between gap-3 border-b border-line bg-cream/95 px-4 py-3 backdrop-blur lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0 lg:py-0">
        <button onClick={() => setOpen(true)} className="btn-outline px-4 py-2 lg:hidden">
          <SlidersHorizontal className="size-4" /> {t.shop.filters}
          {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-sale text-[10px] text-white">{active}</span>}
        </button>
        <p className={`hidden text-sm text-mocha lg:block ${pending ? "opacity-50" : ""}`}>{f(t.shop.results, { n: opts.count })}</p>
        <label className="flex items-center gap-2 text-sm">
          <span className="hidden text-mocha sm:inline">{t.shop.sort}</span>
          <select value={s.sort} onChange={(e) => apply({ sort: e.target.value === "featured" ? null : e.target.value })} className="input w-auto py-2 pr-8 text-sm">
            {sorts.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-espresso/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 flex max-h-[88dvh] animate-slide-up flex-col rounded-t-[24px] bg-cream">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="h-display text-2xl">{t.shop.filters}</h2>
              <button onClick={() => setOpen(false)} aria-label={t.nav.close} className="-mr-2 p-2">
                <X className="size-6" strokeWidth={1.5} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-6">
              <FilterBody opts={opts} />
            </div>
            <div className="flex gap-3 border-t border-line px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4">
              <button
                onClick={() => apply({ category: null, color: null, size: null, min: null, max: null, stock: null })}
                className="btn-outline flex-1"
              >
                {t.shop.clear}
              </button>
              <button onClick={() => setOpen(false)} className="btn-primary flex-[2]">
                {f(t.shop.apply, { n: opts.count })}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function ShopSidebar({ opts }: { opts: Opts }) {
  const { t } = useShop();
  const { apply } = useApplyParams();
  return (
    <aside className="hidden lg:block">
      <div className="sticky top-28">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="eyebrow text-espresso">{t.shop.filters}</h2>
          <button
            onClick={() => apply({ category: null, color: null, size: null, min: null, max: null, stock: null })}
            className="text-xs text-mocha underline-offset-4 hover:underline"
          >
            {t.shop.clear}
          </button>
        </div>
        <FilterBody opts={opts} />
      </div>
    </aside>
  );
}
