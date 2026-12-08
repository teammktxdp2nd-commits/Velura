"use client";

import { useState, useTransition } from "react";
import { ArrowDown, ArrowUp, Loader2, Plus, Trash2 } from "lucide-react";
import type { ActionState } from "@/lib/admin/types";
import { useT } from "@/components/admin/I18nProvider";
import { ImageField } from "@/components/admin/ImageField";
import { inputCls } from "@/components/admin/ui";
import { saveCategoriesAction } from "../actions";

type Row = { key: string; id?: number; slug: string; en: string; tl: string; image: string; active: boolean };

let seq = 0;

export function CategoriesEditor({ initial }: { initial: Row[] }) {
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
      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={r.key} className="card p-3">
            <div className="grid gap-2 sm:grid-cols-3">
              <div>
                <label className="label text-xs">{t.categories.slug}</label>
                <input className={inputCls} value={r.slug} onChange={(e) => upd(r.key, { slug: e.target.value })} aria-label={t.categories.slug} />
              </div>
              <div>
                <label className="label text-xs">{t.categories.nameEn}</label>
                <input className={inputCls} value={r.en} onChange={(e) => upd(r.key, { en: e.target.value })} aria-label={t.categories.nameEn} />
              </div>
              <div>
                <label className="label text-xs">{t.categories.nameTl}</label>
                <input className={inputCls} value={r.tl} onChange={(e) => upd(r.key, { tl: e.target.value })} aria-label={t.categories.nameTl} />
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-end gap-3">
              <div className="min-w-0 flex-1">
                <span className="label text-xs">{t.categories.image}</span>
                <ImageField value={r.image} onChange={(v) => upd(r.key, { image: v })} />
              </div>
              <label className="flex items-center gap-2 pb-2 text-sm">
                <input type="checkbox" className="size-4" checked={r.active} onChange={(e) => upd(r.key, { active: e.target.checked })} /> {t.common.active}
              </label>
              <div className="flex gap-0.5 pb-1">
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
            </div>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="btn-outline px-3.5 py-2 text-xs" onClick={() => setRows([...rows, { key: `n${seq++}`, slug: "", en: "", tl: "", image: "", active: true }])}>
          <Plus className="size-4" /> {t.categories.add}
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
                  await saveCategoriesAction(
                    rows.filter((r) => r.slug.trim() || r.en.trim()).map((r) => ({ id: r.id, slug: r.slug || r.en, name: { en: r.en, tl: r.tl }, image: r.image || null, active: r.active })),
                  ),
                ),
              )
            }
          >
            {pending ? <Loader2 className="size-4 animate-spin" /> : null} {t.categories.save}
          </button>
        </div>
      </div>
    </div>
  );
}
