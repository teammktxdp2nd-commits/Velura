"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import type { ActionState } from "@/lib/admin/types";
import { useT } from "@/components/admin/I18nProvider";
import { inputCls } from "@/components/admin/ui";
import { saveColorsAction } from "../actions";

type Row = { key: string; id?: number; code: string; en: string; tl: string; hex: string };

let seq = 0;

export function ColorsEditor({ initial }: { initial: Row[] }) {
  const t = useT();
  const [rows, setRows] = useState(initial);
  const [state, setState] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const upd = (key: string, patch: Partial<Row>) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= rows.length) return;
    const next = [...rows];
    [next[i], next[j]] = [next[j], next[i]];
    setRows(next);
  };

  return (
    <div>
      <div className="card divide-y divide-line">
        <div className="hidden grid-cols-[4rem_10rem_1fr_1fr_auto] gap-2 px-3 py-2 text-xs text-mocha sm:grid">
          <span>{t.colors.hex}</span>
          <span>{t.colors.key}</span>
          <span>{t.colors.nameEn}</span>
          <span>{t.colors.nameTl}</span>
          <span />
        </div>
        {rows.map((r, i) => (
          <div key={r.key} className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-2 px-3 py-2 sm:grid-cols-[4rem_10rem_1fr_1fr_auto]">
            <input type="color" value={r.hex} onChange={(e) => upd(r.key, { hex: e.target.value })} className="h-10 w-12 cursor-pointer rounded-lg border border-line bg-white p-1" aria-label={t.colors.hex} />
            <input className={`${inputCls} uppercase`} value={r.code} onChange={(e) => upd(r.key, { code: e.target.value })} aria-label={t.colors.key} placeholder="BLACK" />
            <div className="row-span-2 flex items-center justify-end gap-0.5 sm:order-last sm:row-span-1">
              <button type="button" className="rounded p-1.5 hover:bg-sand" onClick={() => move(i, -1)} aria-label={t.common.moveUp}>
                <ArrowUp className="size-4" />
              </button>
              <button type="button" className="rounded p-1.5 hover:bg-sand" onClick={() => move(i, 1)} aria-label={t.common.moveDown}>
                <ArrowDown className="size-4" />
              </button>
              <button type="button" className="rounded p-1.5 text-sale hover:bg-rose-50" onClick={() => setRows(rows.filter((x) => x.key !== r.key))} aria-label={t.common.removeRow}>
                <Trash2 className="size-4" />
              </button>
            </div>
            <input className={`${inputCls} col-span-2 sm:col-span-1`} value={r.en} onChange={(e) => upd(r.key, { en: e.target.value })} aria-label={t.colors.nameEn} placeholder={t.colors.nameEn} />
            <input className={`${inputCls} col-span-2 sm:col-span-1`} value={r.tl} onChange={(e) => upd(r.key, { tl: e.target.value })} aria-label={t.colors.nameTl} placeholder={t.colors.nameTl} />
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn-outline px-3.5 py-2 text-xs" onClick={() => setRows([...rows, { key: `n${seq++}`, code: "", en: "", tl: "", hex: "#cccccc" }])}>
          <Plus className="size-4" /> {t.colors.add}
        </button>
        <div className="flex items-center gap-3">
          {state?.message ? <p className={`text-sm ${state.ok ? "text-sage" : "text-sale"}`}>{state.message}</p> : null}
          <button
            type="button"
            className="btn-primary px-5 py-2.5 text-sm"
            disabled={pending}
            onClick={() =>
              start(async () =>
                setState(
                  await saveColorsAction(rows.filter((r) => r.code.trim()).map((r, i) => ({ id: r.id, key: r.code.trim(), name: { en: r.en, tl: r.tl }, hex: r.hex, sort: i }))),
                ),
              )
            }
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : null} {t.colors.save}
          </button>
        </div>
      </div>
    </div>
  );
}
