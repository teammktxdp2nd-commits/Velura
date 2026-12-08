"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Info, Loader2, Plus, Trash2 } from "lucide-react";
import type { I18nText } from "@/db/schema";
import type { StoreSettings } from "@/lib/settings";
import { fmt } from "@/lib/admin/i18n";
import type { ActionState } from "@/lib/admin/types";
import { useT } from "@/components/admin/I18nProvider";
import { ImageField } from "@/components/admin/ImageField";
import { Section, inputCls } from "@/components/admin/ui";
import { saveSettingsAction } from "./actions";

type S = Omit<StoreSettings, "currencySymbol">;

const blankI18n = (): I18nText => ({ en: "", tl: "" });

function moveItem<T>(arr: T[], i: number, d: number) {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label text-xs">{label}</span>
      {children}
    </label>
  );
}

function I18nInput({ label, value, onChange, rows = 0 }: { label: string; value: I18nText; onChange: (v: I18nText) => void; rows?: number }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {(["en", "tl"] as const).map((l) => (
        <Field key={l} label={`${label} (${l.toUpperCase()})`}>
          {rows ? (
            <textarea className={inputCls} rows={rows} value={value[l]} onChange={(e) => onChange({ ...value, [l]: e.target.value })} />
          ) : (
            <input className={inputCls} value={value[l]} onChange={(e) => onChange({ ...value, [l]: e.target.value })} />
          )}
        </Field>
      ))}
    </div>
  );
}

function RowTools({ onUp, onDown, onRemove }: { onUp: () => void; onDown: () => void; onRemove: () => void }) {
  const t = useT();
  return (
    <span className="flex gap-0.5">
      <button type="button" className="rounded p-1.5 hover:bg-sand" onClick={onUp} aria-label={t.common.moveUp}>
        <ArrowUp className="size-4" />
      </button>
      <button type="button" className="rounded p-1.5 hover:bg-sand" onClick={onDown} aria-label={t.common.moveDown}>
        <ArrowDown className="size-4" />
      </button>
      <button type="button" className="rounded p-1.5 text-sale hover:bg-rose-50" onClick={onRemove} aria-label={t.settings.remove}>
        <Trash2 className="size-4" />
      </button>
    </span>
  );
}

export function SettingsEditor({ initial, promoLive }: { initial: S; promoLive: boolean }) {
  const t = useT();
  const T = t.settings;
  const [s, setS] = useState<S>(initial);
  const [dirty, setDirty] = useState(false);
  const [state, setState] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof S>(k: K, v: S[K]) => {
    setS((p) => ({ ...p, [k]: v }));
    setDirty(true);
  };

  const text = (k: "storeName" | "email" | "messengerUrl" | "whatsappUrl" | "viberUrl" | "facebookUrl" | "instagramUrl" | "tiktokUrl" | "deliveryDays" | "gcashName" | "gcashNumber", label: string) => (
    <Field label={label}>
      <input className={inputCls} value={s[k]} onChange={(e) => set(k, e.target.value)} />
    </Field>
  );
  const num = (k: "shippingFee" | "freeShippingThreshold" | "returnDays" | "duplicateWindowHours", label: string) => (
    <Field label={label}>
      <input type="number" min={0} className={inputCls} value={s[k]} onChange={(e) => set(k, Math.max(0, parseInt(e.target.value) || 0))} />
    </Field>
  );
  const toggle = (k: "codEnabled" | "gcashEnabled" | "bankEnabled" | "discreetPackagingOption" | "autoAssign", label: string) => (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" className="size-4" checked={s[k]} onChange={(e) => set(k, e.target.checked)} /> {label}
    </label>
  );

  const save = () =>
    start(async () => {
      // Drop empty list entries before saving.
      const clean = { ...s, hotlines: s.hotlines.map((h) => h.trim()).filter(Boolean), pos: { ...s.pos, productCodes: s.pos.productCodes.filter(Boolean) } };
      const r = await saveSettingsAction(clean);
      if (r?.ok) setS(clean);
      setState(r);
      if (r?.ok) setDirty(false);
    });

  return (
    <div className="space-y-4">
      <Section title={T.sStore}>
        <div className="grid gap-3 sm:grid-cols-2">
          {text("storeName", T.storeName)}
          {text("email", T.email)}
          <div className="sm:col-span-2">
            <span className="label text-xs">{T.logoUrl}</span>
            <ImageField value={s.logoUrl} onChange={(v) => set("logoUrl", v)} />
          </div>
          <div className="sm:col-span-2">
            <I18nInput label={T.tagline} value={s.tagline} onChange={(v) => set("tagline", v)} />
          </div>
          <div className="sm:col-span-2">
            <span className="label text-xs">{T.hotlines}</span>
            <div className="space-y-2">
              {s.hotlines.map((h, i) => (
                <div key={i} className="flex gap-2">
                  <input className={inputCls} value={h} inputMode="tel" onChange={(e) => set("hotlines", s.hotlines.map((x, j) => (j === i ? e.target.value : x)))} aria-label={T.hotlines} />
                  <RowTools onUp={() => set("hotlines", moveItem(s.hotlines, i, -1))} onDown={() => set("hotlines", moveItem(s.hotlines, i, 1))} onRemove={() => set("hotlines", s.hotlines.filter((_, j) => j !== i))} />
                </div>
              ))}
            </div>
            <button type="button" className="btn-outline mt-2 px-3 py-1.5 text-xs" onClick={() => set("hotlines", [...s.hotlines, ""])}>
              <Plus className="size-4" /> {T.addHotline}
            </button>
          </div>
          {text("messengerUrl", T.messengerUrl)}
          {text("whatsappUrl", T.whatsappUrl)}
          {text("viberUrl", T.viberUrl)}
          {text("facebookUrl", T.facebookUrl)}
          {text("instagramUrl", T.instagramUrl)}
          {text("tiktokUrl", T.tiktokUrl)}
        </div>
      </Section>

      <Section title={T.sPayment}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {num("shippingFee", T.shippingFee)}
          {num("freeShippingThreshold", T.freeShippingThreshold)}
          {num("returnDays", T.returnDays)}
          {text("deliveryDays", T.deliveryDays)}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 rounded-xl border border-line p-3">
            {toggle("codEnabled", T.codEnabled)}
            {toggle("discreetPackagingOption", T.discreetPackagingOption)}
          </div>
          <div className="space-y-2 rounded-xl border border-line p-3">
            {toggle("gcashEnabled", T.gcashEnabled)}
            <div className="grid grid-cols-2 gap-2">
              {text("gcashName", T.gcashName)}
              {text("gcashNumber", T.gcashNumber)}
            </div>
          </div>
          <div className="space-y-2 rounded-xl border border-line p-3 sm:col-span-2">
            {toggle("bankEnabled", T.bankEnabled)}
            <Field label={T.bankInfo}>
              <textarea className={inputCls} rows={3} value={s.bankInfo} onChange={(e) => set("bankInfo", e.target.value)} />
            </Field>
          </div>
        </div>
      </Section>

      <Section title={T.sAnnouncements}>
        <div className="space-y-2">
          {s.announcements.map((a, i) => (
            <div key={i} className="flex items-start gap-2">
              <div className="flex-1">
                <I18nInput label={`#${i + 1}`} value={a} onChange={(v) => set("announcements", s.announcements.map((x, j) => (j === i ? v : x)))} />
              </div>
              <div className="pt-6">
                <RowTools
                  onUp={() => set("announcements", moveItem(s.announcements, i, -1))}
                  onDown={() => set("announcements", moveItem(s.announcements, i, 1))}
                  onRemove={() => set("announcements", s.announcements.filter((_, j) => j !== i))}
                />
              </div>
            </div>
          ))}
        </div>
        <button type="button" className="btn-outline mt-2 px-3 py-1.5 text-xs" onClick={() => set("announcements", [...s.announcements, blankI18n()])}>
          <Plus className="size-4" /> {T.addAnnouncement}
        </button>
      </Section>

      <Section title={T.sPromo}>
        <p className="mb-3 flex items-start gap-1.5 text-xs text-mocha">
          <Info className="mt-0.5 size-3.5 shrink-0" /> {T.promoHint}
        </p>
        <label className="mb-3 flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" checked={s.promo.enabled} onChange={(e) => set("promo", { ...s.promo, enabled: e.target.checked })} /> {T.promoEnabled}
        </label>
        <div className="space-y-2">
          <Field label={T.promoCode} className="max-w-xs">
            <input
              className={`${inputCls} font-mono uppercase`}
              value={s.promo.code}
              onChange={(e) => set("promo", { ...s.promo, code: e.target.value.toUpperCase().replace(/s/g, "") })}
              placeholder="VELURA10"
            />
          </Field>
          {s.promo.enabled && s.promo.code && s.promo.code === initial.promo.code && (
            <p className={`rounded-lg px-3 py-2 text-xs ${promoLive ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
              {promoLive ? T.promoLive : T.promoNotLive}
            </p>
          )}
          <I18nInput label={T.promoTitle} value={s.promo.title} onChange={(v) => set("promo", { ...s.promo, title: v })} />
          <I18nInput label={T.promoText} value={s.promo.text} onChange={(v) => set("promo", { ...s.promo, text: v })} />
        </div>
      </Section>

      <Section title={T.sHero}>
        <div className="space-y-3">
          {s.heroSlides.map((h, i) => {
            const upd = (patch: Partial<(typeof s.heroSlides)[number]>) => set("heroSlides", s.heroSlides.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <div key={i} className="rounded-xl border border-line p-3">
                <div className="mb-2 flex items-center justify-between">
                  <b className="text-sm">{fmt(T.slide, { n: i + 1 })}</b>
                  <RowTools
                    onUp={() => set("heroSlides", moveItem(s.heroSlides, i, -1))}
                    onDown={() => set("heroSlides", moveItem(s.heroSlides, i, 1))}
                    onRemove={() => set("heroSlides", s.heroSlides.filter((_, j) => j !== i))}
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div>
                    <span className="label text-xs">{T.heroImage}</span>
                    <ImageField value={h.image} onChange={(v) => upd({ image: v })} />
                  </div>
                  <div>
                    <span className="label text-xs">{T.heroMobileImage}</span>
                    <ImageField value={h.mobileImage ?? ""} onChange={(v) => upd({ mobileImage: v })} />
                  </div>
                </div>
                <div className="mt-2 space-y-2">
                  <I18nInput label={T.heroTitle} value={h.title} onChange={(v) => upd({ title: v })} />
                  <I18nInput label={T.heroSubtitle} value={h.subtitle} onChange={(v) => upd({ subtitle: v })} rows={2} />
                  <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
                    <I18nInput label={T.heroCta} value={h.cta} onChange={(v) => upd({ cta: v })} />
                    <Field label={T.heroLink}>
                      <input className={inputCls} value={h.link} onChange={(e) => upd({ link: e.target.value })} placeholder="/shop" />
                    </Field>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          className="btn-outline mt-2 px-3 py-1.5 text-xs"
          onClick={() => set("heroSlides", [...s.heroSlides, { image: "", mobileImage: "", title: blankI18n(), subtitle: blankI18n(), cta: blankI18n(), link: "/shop" }])}
        >
          <Plus className="size-4" /> {T.addSlide}
        </button>
        <div className="mt-4 border-t border-line pt-4">
          <span className="label text-xs">{T.bundleImage}</span>
          <ImageField value={s.bundleImage} onChange={(v) => set("bundleImage", v)} />
        </div>
      </Section>

      <Section title={T.sFaq}>
        <div className="space-y-3">
          {s.faq.map((q, i) => {
            const upd = (patch: Partial<(typeof s.faq)[number]>) => set("faq", s.faq.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <div key={i} className="rounded-xl border border-line p-3">
                <div className="mb-1 flex justify-end">
                  <RowTools onUp={() => set("faq", moveItem(s.faq, i, -1))} onDown={() => set("faq", moveItem(s.faq, i, 1))} onRemove={() => set("faq", s.faq.filter((_, j) => j !== i))} />
                </div>
                <I18nInput label={T.faqQ} value={q.q} onChange={(v) => upd({ q: v })} />
                <div className="mt-2">
                  <I18nInput label={T.faqA} value={q.a} onChange={(v) => upd({ a: v })} rows={3} />
                </div>
              </div>
            );
          })}
        </div>
        <button type="button" className="btn-outline mt-2 px-3 py-1.5 text-xs" onClick={() => set("faq", [...s.faq, { q: blankI18n(), a: blankI18n() }])}>
          <Plus className="size-4" /> {T.addFaq}
        </button>
      </Section>

      <Section title={T.sPolicies}>
        <div className="space-y-4">
          {(
            [
              ["returns", T.pReturns],
              ["shipping", T.pShipping],
              ["privacy", T.pPrivacy],
              ["terms", T.pTerms],
            ] as const
          ).map(([k, label]) => (
            <I18nInput key={k} label={label} value={s.policies[k]} onChange={(v) => set("policies", { ...s.policies, [k]: v })} rows={6} />
          ))}
        </div>
      </Section>

      <Section title={T.sAbout}>
        <I18nInput label={T.sAbout} value={s.about} onChange={(v) => set("about", v)} rows={6} />
      </Section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section title={T.sPixels}>
          <div className="space-y-2">
            {(
              [
                ["facebook", T.pxFacebook],
                ["tiktok", T.pxTiktok],
                ["ga4", T.pxGa4],
              ] as const
            ).map(([k, label]) => (
              <Field key={k} label={label}>
                <input className={inputCls} value={s.pixels[k]} onChange={(e) => set("pixels", { ...s.pixels, [k]: e.target.value })} />
              </Field>
            ))}
          </div>
        </Section>
        <Section title={T.sSeo}>
          <div className="space-y-2">
            <Field label={T.seoTitle}>
              <input className={inputCls} value={s.seo.title} onChange={(e) => set("seo", { ...s.seo, title: e.target.value })} />
            </Field>
            <Field label={T.seoDescription}>
              <textarea className={inputCls} rows={3} value={s.seo.description} onChange={(e) => set("seo", { ...s.seo, description: e.target.value })} />
            </Field>
          </div>
        </Section>
        <Section title={T.sOrders}>
          <div className="space-y-3">
            {num("duplicateWindowHours", T.duplicateWindowHours)}
            {toggle("autoAssign", T.autoAssign)}
          </div>
        </Section>
        <Section title={T.sPos}>
          <div className="space-y-2">
            <Field label={T.posShopId}>
              <input className={inputCls} value={s.pos.shopId} onChange={(e) => set("pos", { ...s.pos, shopId: e.target.value })} />
            </Field>
            <Field label={T.posCodes}>
              <textarea
                className={`${inputCls} uppercase`}
                rows={4}
                value={s.pos.productCodes.join("\n")}
                onChange={(e) => set("pos", { ...s.pos, productCodes: e.target.value.split(/[\n,]/).map((x) => x.trim()) })}
              />
            </Field>
            <p className="flex gap-2 rounded-lg bg-sand/60 p-2.5 text-xs text-cocoa">
              <Info className="mt-0.5 size-4 shrink-0" /> {T.posKeyNote}
            </p>
          </div>
        </Section>
      </div>

      <div className="sticky bottom-16 z-10 flex flex-wrap items-center justify-end gap-3 rounded-xl border border-line bg-cream/95 px-3 py-2 backdrop-blur lg:bottom-2">
        {state?.message ? <p className={`text-sm ${state.ok ? "text-sage" : "text-sale"}`}>{state.message}</p> : dirty ? <p className="text-sm text-mocha">{T.unsaved}</p> : null}
        <button
          type="button"
          className="btn-primary px-6 py-2.5 text-sm"
          disabled={pending}
          onClick={save}
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : null} {T.save}
        </button>
      </div>
    </div>
  );
}
