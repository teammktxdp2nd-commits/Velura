"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Download, Phone, PhoneMissed, XCircle } from "lucide-react";
import type { OrderStatus } from "@/db/schema";
import { orderMoney } from "@/lib/format";
import { fmt } from "@/lib/admin/i18n";
import type { ActionState } from "@/lib/admin/types";
import { useT } from "@/components/admin/I18nProvider";
import { FlagBadges, StatusBadge, selectCls } from "@/components/admin/ui";
import { CancelDialog, useToast } from "@/components/admin/feedback";
import { bulkAssign, bulkStatus, quickCancel, quickConfirm, quickNoAnswer } from "./actions";

export type BoardRow = {
  id: number;
  code: string;
  time: string;
  status: OrderStatus;
  name: string;
  phone: string;
  place: string;
  summary: string;
  total: number;
  payment: string;
  paid: boolean;
  flags: string[];
  assignedName: string;
  callAttempts: number;
};

const QUICK_STATUSES: OrderStatus[] = ["new", "no_answer", "draft"];
const BULK_STATUSES: OrderStatus[] = ["new", "no_answer", "confirmed", "packed", "shipped", "delivered", "returned", "cancelled"];

export function OrdersBoard({
  rows,
  sales,
  me,
  exportQuery,
}: {
  rows: BoardRow[];
  sales: { id: number; name: string }[];
  me: { id: number; role: string };
  exportQuery: string;
}) {
  const t = useT();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [cancelFor, setCancelFor] = useState<number[] | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id));

  const run = (fn: () => Promise<ActionState>, clear = false) =>
    start(async () => {
      const res = await fn();
      toast.show(res);
      if (clear && res?.ok) setSelected(new Set());
    });

  const toggle = (id: number) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const ids = [...selected];
  const isSale = me.role === "sale";

  const rowActions = (r: BoardRow) =>
    QUICK_STATUSES.includes(r.status) ? (
      <div className="flex flex-wrap gap-1.5">
        <button type="button" disabled={pending} onClick={() => run(() => quickConfirm(r.id))} className="btn bg-sage px-3 py-1.5 text-xs text-white hover:bg-sage/90">
          <Check className="size-3.5" /> {t.orders.confirm}
        </button>
        <button type="button" disabled={pending} onClick={() => run(() => quickNoAnswer(r.id))} className="btn border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs text-amber-900 hover:bg-amber-100">
          <PhoneMissed className="size-3.5" /> {t.orders.noAnswer}
        </button>
        <button type="button" disabled={pending} onClick={() => setCancelFor([r.id])} className="btn border border-line px-3 py-1.5 text-xs text-sale hover:bg-rose-50">
          <XCircle className="size-3.5" /> {t.orders.cancel}
        </button>
      </div>
    ) : null;

  return (
    <div>
      {toast.node}
      {cancelFor ? (
        <CancelDialog
          title={cancelFor.length > 1 ? fmt(t.orders.cancelTitleN, { n: cancelFor.length }) : t.orders.cancelTitle}
          pending={pending}
          onClose={() => setCancelFor(null)}
          onSubmit={(reason, _label, note) => {
            const target = cancelFor;
            setCancelFor(null);
            if (target.length === 1) run(() => quickCancel(target[0], reason, note));
            else run(() => bulkStatus(target, "cancelled", { reason, note }), true);
          }}
        />
      ) : null}

      {/* Bulk bar */}
      <div className="sticky top-14 z-20 -mx-1 mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-cream/95 px-1 py-2 backdrop-blur lg:top-0">
        <label className="flex items-center gap-2 text-sm text-cocoa">
          <input
            type="checkbox"
            className="size-4"
            checked={allChecked}
            onChange={() => setSelected(allChecked ? new Set() : new Set(rows.map((r) => r.id)))}
          />
          {selected.size ? fmt(t.common.selectedN, { n: selected.size }) : t.common.selectAll}
        </label>
        {selected.size ? (
          <>
            <select
              className={`${selectCls} w-auto`}
              value=""
              disabled={pending}
              aria-label={t.orders.assignTo}
              onChange={(e) => {
                const v = e.target.value;
                if (!v) return;
                run(() => bulkAssign(ids, v === "none" ? null : Number(v)), true);
              }}
            >
              <option value="">{isSale ? t.orders.claim : t.orders.assignTo}</option>
              {(isSale ? sales.filter((s) => s.id === me.id) : sales).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
              {!isSale ? <option value="none">{t.orders.unassign}</option> : null}
            </select>
            <select
              className={`${selectCls} w-auto`}
              value=""
              disabled={pending}
              aria-label={t.orders.changeStatus}
              onChange={(e) => {
                const v = e.target.value;
                if (!v) return;
                if (v === "cancelled") setCancelFor(ids);
                else if (window.confirm(fmt(t.orders.bulkConfirm, { n: ids.length, s: t.status[v as OrderStatus] }))) run(() => bulkStatus(ids, v), true);
              }}
            >
              <option value="">{t.orders.changeStatus}</option>
              {BULK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {t.status[s]}
                </option>
              ))}
            </select>
            <a href={`/api/admin/export/orders?ids=${ids.join(",")}`} className="btn-outline px-3 py-2 text-xs">
              <Download className="size-4" /> {fmt(t.common.exportN, { n: ids.length })}
            </a>
          </>
        ) : (
          <a href={`/api/admin/export/orders?${exportQuery}`} className="btn-outline px-3 py-2 text-xs">
            <Download className="size-4" /> {t.common.exportByFilter}
          </a>
        )}
      </div>

      {/* Desktop table */}
      <div className="card hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-sand/50 text-left text-xs text-mocha">
              <th className="w-8 px-3 py-2.5" />
              <th className="px-2 py-2.5 font-medium">{t.orders.colCode}</th>
              <th className="px-2 py-2.5 font-medium">{t.orders.colCustomer}</th>
              <th className="px-2 py-2.5 font-medium">{t.orders.colItems}</th>
              <th className="px-2 py-2.5 text-right font-medium">{t.orders.colTotal}</th>
              <th className="px-2 py-2.5 font-medium">{t.orders.colSale}</th>
              <th className="px-2 py-2.5 font-medium">{t.common.actions}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={`border-b border-line/70 align-top last:border-0 ${selected.has(r.id) ? "bg-sand/40" : "hover:bg-cream"}`}>
                <td className="px-3 py-3">
                  <input type="checkbox" className="size-4" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={fmt(t.common.selectX, { x: r.code })} />
                </td>
                <td className="px-2 py-3">
                  <Link href={`/admin/orders/${r.id}`} className="font-semibold text-espresso underline-offset-2 hover:underline">
                    {r.code}
                  </Link>
                  <div className="text-xs text-mocha">{r.time}</div>
                  <div className="mt-1">
                    <StatusBadge status={r.status} t={t} />
                  </div>
                </td>
                <td className="px-2 py-3">
                  <div className="font-medium">{r.name}</div>
                  <a href={`tel:${r.phone}`} className="inline-flex items-center gap-1 text-sm text-sky-800 hover:underline">
                    <Phone className="size-3.5" /> {r.phone}
                  </a>
                  <div className="text-xs text-mocha">{r.place}</div>
                  <div className="mt-1">
                    <FlagBadges flags={r.flags} t={t} />
                  </div>
                </td>
                <td className="max-w-64 px-2 py-3 text-cocoa">{r.summary}</td>
                <td className="px-2 py-3 text-right">
                  <div className="font-semibold tabular-nums">{orderMoney(r.total, r.code)}</div>
                  <div className="text-xs text-mocha">
                    {t.payment[r.payment] ?? r.payment}
                    {r.paid ? ` · ${t.orders.paidShort}` : ""}
                  </div>
                </td>
                <td className="px-2 py-3 text-xs">
                  <div className="text-cocoa">{r.assignedName || <span className="text-mocha">{t.common.unassigned}</span>}</div>
                  {r.callAttempts ? <div className="text-amber-800">{fmt(t.orders.calls, { n: r.callAttempts })}</div> : null}
                </td>
                <td className="px-2 py-3">{rowActions(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <ul className="space-y-3 lg:hidden">
        {rows.map((r) => (
          <li key={r.id} className={`card p-3.5 ${selected.has(r.id) ? "ring-2 ring-taupe" : ""}`}>
            <div className="flex items-start gap-3">
              <input type="checkbox" className="mt-1 size-4" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={fmt(t.common.selectX, { x: r.code })} />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link href={`/admin/orders/${r.id}`} className="font-semibold">
                      {r.code}
                    </Link>
                    <div className="text-xs text-mocha">{r.time}</div>
                  </div>
                  <StatusBadge status={r.status} t={t} />
                </div>
                <div className="mt-2 font-medium">{r.name}</div>
                <a href={`tel:${r.phone}`} className="mt-0.5 inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-sm font-medium text-sky-800">
                  <Phone className="size-4" /> {r.phone}
                </a>
                <div className="mt-1 text-xs text-mocha">{r.place}</div>
                <div className="mt-2 text-sm text-cocoa">{r.summary}</div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span className="font-semibold">{orderMoney(r.total, r.code)}</span>
                  <span className="text-xs text-mocha">
                    {t.payment[r.payment] ?? r.payment} · {r.assignedName || t.common.unassigned}
                    {r.callAttempts ? ` · ${fmt(t.orders.callsShort, { n: r.callAttempts })}` : ""}
                  </span>
                </div>
                {r.flags.length ? (
                  <div className="mt-2">
                    <FlagBadges flags={r.flags} t={t} />
                  </div>
                ) : null}
                {QUICK_STATUSES.includes(r.status) ? <div className="mt-3">{rowActions(r)}</div> : null}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
