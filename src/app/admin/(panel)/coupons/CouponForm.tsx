"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { COUPON_TYPES } from "@/lib/admin/types";
import { fmt } from "@/lib/admin/i18n";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { useT } from "@/components/admin/I18nProvider";
import { useToast } from "@/components/admin/feedback";
import { inputCls, selectCls } from "@/components/admin/ui";
import { deleteCouponAction, saveCouponAction, toggleCouponAction } from "./actions";

export type CouponInput = {
  id?: number;
  code: string;
  type: string;
  value: number;
  minSubtotal: number;
  maxDiscount: number;
  usageLimit: number;
  used: number;
  startsAt: string;
  endsAt: string;
  active: boolean;
};

export function CouponForm({ initial }: { initial: CouponInput }) {
  const t = useT();
  const [type, setType] = useState(initial.type);
  const hint = type === "percent" ? t.coupons.valueHintPercent : type === "fixed" ? t.coupons.valueHintFixed : t.coupons.valueHintFreeship;
  const num = (name: keyof CouponInput, label: string, disabled = false) => (
    <div>
      <label className="label text-xs" htmlFor={`cp-${name}`}>
        {label}
      </label>
      <input id={`cp-${name}`} name={name} type="number" min={0} defaultValue={initial[name] as number} className={inputCls} disabled={disabled} />
    </div>
  );
  return (
    <ActionForm action={saveCouponAction} className="grid gap-3 sm:grid-cols-2" resetOnSuccess={!initial.id}>
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <div>
        <label className="label text-xs" htmlFor="cp-code">
          {t.coupons.code}
        </label>
        <input id="cp-code" name="code" defaultValue={initial.code} className={`${inputCls} uppercase`} required pattern="[A-Za-z0-9_\-]{2,40}" />
      </div>
      <div>
        <label className="label text-xs" htmlFor="cp-type">
          {t.coupons.type}
        </label>
        <select id="cp-type" name="type" value={type} onChange={(e) => setType(e.target.value)} className={selectCls}>
          {COUPON_TYPES.map((c) => (
            <option key={c} value={c}>
              {t.couponTypes[c]}
            </option>
          ))}
        </select>
      </div>
      {num("value", `${t.coupons.value} – ${hint}`, type === "freeship")}
      {num("minSubtotal", t.coupons.minSubtotal)}
      {num("maxDiscount", t.coupons.maxDiscount)}
      {num("usageLimit", t.coupons.usageLimit)}
      <div>
        <label className="label text-xs" htmlFor="cp-start">
          {t.coupons.startsAt}
        </label>
        <input id="cp-start" name="startsAt" type="datetime-local" defaultValue={initial.startsAt} className={inputCls} />
      </div>
      <div>
        <label className="label text-xs" htmlFor="cp-end">
          {t.coupons.endsAt}
        </label>
        <input id="cp-end" name="endsAt" type="datetime-local" defaultValue={initial.endsAt} className={inputCls} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="active" defaultChecked={initial.active} className="size-4" /> {t.coupons.active}
      </label>
      {initial.id ? (
        <p className="text-sm text-mocha">
          {t.coupons.used}: {initial.used}
        </p>
      ) : null}
      <div className="flex justify-end gap-2 sm:col-span-2">
        {initial.id ? (
          <Link href="/admin/coupons" className="btn-ghost px-4 py-2.5 text-sm">
            {t.coupons.cancelEdit}
          </Link>
        ) : null}
        <SubmitButton className="btn-primary px-5 py-2.5 text-sm">{initial.id ? t.common.save : t.coupons.new}</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function CouponRowActions({ id, code, active }: { id: number; code: string; active: boolean }) {
  const t = useT();
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <span className="flex items-center gap-1.5">
      {toast.node}
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={t.coupons.active}
        disabled={pending}
        onClick={() => start(async () => toast.show(await toggleCouponAction(id, !active)))}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${active ? "bg-sage" : "bg-linen"}`}
      >
        <span className={`inline-block size-5 rounded-full bg-white shadow transition ${active ? "translate-x-5" : "translate-x-0.5"}`} />
      </button>
      <Link href={`/admin/coupons?edit=${id}`} className="btn-ghost px-3 py-1.5 text-xs">
        {t.common.edit}
      </Link>
      <button
        type="button"
        className="rounded p-1.5 text-sale hover:bg-rose-50"
        disabled={pending}
        aria-label={t.common.delete}
        onClick={() => window.confirm(fmt(t.coupons.confirmDelete, { code })) && start(async () => toast.show(await deleteCouponAction(id)))}
      >
        <Trash2 className="size-4" />
      </button>
    </span>
  );
}
