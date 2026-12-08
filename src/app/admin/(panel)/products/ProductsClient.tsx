"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, RefreshCw, XCircle } from "lucide-react";
import type { SyncResult } from "@/lib/pos";
import type { ActionState } from "@/lib/admin/types";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { useT } from "@/components/admin/I18nProvider";
import { useToast } from "@/components/admin/feedback";
import { inputCls } from "@/components/admin/ui";
import { addFromPosAction, createBlankAction, syncAllAction, syncOneAction, toggleProductAction } from "./actions";

export function SyncPanel() {
  const t = useT();
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(null);
  const results = (state?.data as SyncResult[] | undefined) ?? [];
  return (
    <div>
      <button type="button" className="btn-primary px-4 py-2.5 text-sm" disabled={pending} onClick={() => start(async () => setState(await syncAllAction()))}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
        {pending ? t.products.syncing : t.products.syncPos}
      </button>
      {state ? (
        <div className="mt-3 rounded-xl border border-line bg-white p-3 text-sm">
          <p className={state.ok ? "text-sage" : "text-sale"}>{state.message}</p>
          <ul className="mt-2 space-y-1">
            {results.map((r) => (
              <li key={r.code} className="flex items-start gap-2">
                {r.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-sage" /> : <XCircle className="mt-0.5 size-4 shrink-0 text-sale" />}
                <span>
                  <b>{r.code}</b> – {r.message}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function AddPanel() {
  const t = useT();
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <ActionForm action={addFromPosAction} className="space-y-2">
        <div className="text-sm font-medium">{t.products.addByCode}</div>
        <div className="flex gap-2">
          <input name="code" className={`${inputCls} uppercase`} placeholder={t.products.codePh} required />
          <SubmitButton className="btn-primary shrink-0 px-4 py-2 text-sm">{t.products.addFromPos}</SubmitButton>
        </div>
      </ActionForm>
      <ActionForm action={createBlankAction} className="space-y-2">
        <div className="text-sm font-medium">{t.products.addBlank}</div>
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <input name="code" className={`${inputCls} uppercase sm:w-28`} placeholder={t.products.blankCodePh} required />
          <input name="name" className={inputCls} placeholder={t.products.blankNamePh} required />
          <SubmitButton className="btn-outline shrink-0 px-4 py-2 text-sm">{t.common.create}</SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}

export function ProductToggle({ id, field, value }: { id: number; field: "active" | "featured"; value: boolean }) {
  const t = useT();
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <>
      {toast.node}
      <button
        type="button"
        role="switch"
        aria-checked={value}
        disabled={pending}
        aria-label={field === "active" ? t.products.colActive : t.products.colFeatured}
        onClick={() =>
          start(async () => {
            const r = await toggleProductAction(id, field, !value);
            if (!r?.ok) toast.show(r);
          })
        }
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${value ? "bg-sage" : "bg-linen"} ${pending ? "opacity-60" : ""}`}
      >
        <span className={`inline-block size-5 rounded-full bg-white shadow transition ${value ? "translate-x-5" : "translate-x-0.5"}`} />
      </button>
    </>
  );
}

export function SyncOneButton({ code }: { code: string }) {
  const t = useT();
  const [pending, start] = useTransition();
  const toast = useToast();
  return (
    <>
      {toast.node}
      <button type="button" className="btn-outline px-3 py-2 text-xs" disabled={pending} onClick={() => start(async () => toast.show(await syncOneAction(code)))}>
        {pending ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />} {t.products.syncThis}
      </button>
    </>
  );
}
