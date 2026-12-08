"use client";

import { useState, useTransition } from "react";
import { Eye, EyeOff, Loader2, Star, Trash2 } from "lucide-react";
import type { ActionState } from "@/lib/admin/types";
import { useT } from "@/components/admin/I18nProvider";
import { useToast } from "@/components/admin/feedback";
import { ImagesEditor } from "@/components/admin/ImageField";
import { inputCls, selectCls } from "@/components/admin/ui";
import { createReview, deleteReview, setReviewApproved } from "./actions";

export function ReviewActions({ id, approved }: { id: number; approved: boolean }) {
  const t = useT();
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <div className="flex gap-1.5">
      {toast.node}
      <button
        type="button"
        disabled={pending}
        onClick={() => start(async () => toast.show(await setReviewApproved(id, !approved)))}
        className={`btn px-3 py-1.5 text-xs ${approved ? "border border-line text-cocoa hover:bg-sand" : "bg-sage text-white hover:bg-sage/90"}`}
      >
        {approved ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />} {approved ? t.reviews.hide : t.reviews.approve}
      </button>
      <button
        type="button"
        disabled={pending}
        aria-label={t.common.delete}
        className="rounded p-1.5 text-sale hover:bg-rose-50"
        onClick={() => window.confirm(t.reviews.confirmDelete) && start(async () => toast.show(await deleteReview(id)))}
      >
        <Trash2 className="size-4" />
      </button>
    </div>
  );
}

const empty = { productId: 0, name: "", rating: 5, content: "", images: [] as string[], variantInfo: "", approved: true };

export function ReviewForm({ products }: { products: { id: number; label: string }[] }) {
  const t = useT();
  const [f, setF] = useState(empty);
  const [state, setState] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-3">
      <div>
        <label className="label text-xs" htmlFor="rv-product">
          {t.reviews.product}
        </label>
        <select id="rv-product" className={selectCls} value={f.productId || ""} onChange={(e) => setF({ ...f, productId: Number(e.target.value) })}>
          <option value="">{t.reviews.pickProduct}</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label text-xs" htmlFor="rv-name">
            {t.reviews.name}
          </label>
          <input id="rv-name" className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </div>
        <div>
          <span className="label text-xs">{t.reviews.rating}</span>
          <div className="flex gap-0.5" role="radiogroup" aria-label={t.reviews.rating}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={f.rating === n} aria-label={`${n}`} onClick={() => setF({ ...f, rating: n })} className="p-1">
                <Star className={`size-6 ${n <= f.rating ? "fill-amber-400 text-amber-400" : "text-linen"}`} />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div>
        <label className="label text-xs" htmlFor="rv-variant">
          {t.reviews.variantInfo}
        </label>
        <input id="rv-variant" className={inputCls} value={f.variantInfo} onChange={(e) => setF({ ...f, variantInfo: e.target.value })} />
      </div>
      <div>
        <label className="label text-xs" htmlFor="rv-content">
          {t.reviews.content}
        </label>
        <textarea id="rv-content" rows={4} className={inputCls} value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} />
      </div>
      <div>
        <span className="label text-xs">{t.reviews.images}</span>
        <ImagesEditor value={f.images} onChange={(images) => setF({ ...f, images })} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4" checked={f.approved} onChange={(e) => setF({ ...f, approved: e.target.checked })} /> {t.reviews.approvedLabel}
      </label>
      <div className="flex items-center justify-end gap-3">
        {state?.message ? <p className={`text-sm ${state.ok ? "text-sage" : "text-sale"}`}>{state.message}</p> : null}
        <button
          type="button"
          className="btn-primary px-5 py-2.5 text-sm"
          disabled={pending || !f.productId || !f.name.trim()}
          onClick={() =>
            start(async () => {
              const r = await createReview(f);
              setState(r);
              if (r?.ok) setF({ ...empty, productId: f.productId });
            })
          }
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : null} {t.common.add}
        </button>
      </div>
    </div>
  );
}
