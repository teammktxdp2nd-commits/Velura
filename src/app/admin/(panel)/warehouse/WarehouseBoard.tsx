"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Download, PackageCheck, Printer, RotateCcw, Truck, CheckCircle2, Undo2 } from "lucide-react";
import { orderMoney } from "@/lib/format";
import { CARRIERS, type ActionState } from "@/lib/admin/types";
import { Modal, useToast } from "@/components/admin/feedback";
import { carrierLabel, inputCls, selectCls } from "@/components/admin/ui";
import { useT } from "@/components/admin/I18nProvider";
import { fmt } from "@/lib/admin/i18n";
import { warehouseMove, warehouseShip } from "./actions";

export type WhRow = {
  id: number;
  code: string;
  time: string;
  name: string;
  phone: string;
  address: string;
  lines: string[];
  total: number;
  cod: boolean;
  discreet: boolean;
  note: string;
  carrier: string;
  trackingCode: string;
};

export function WarehouseBoard({ rows, tab }: { rows: WhRow[]; tab: "confirmed" | "packed" | "shipped" }) {
  const t = useT();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [shipFor, setShipFor] = useState<number[] | null>(null);
  const [ship, setShip] = useState({ carrier: CARRIERS[0] as string, trackingCode: "" });
  const [pending, start] = useTransition();
  const toast = useToast();
  const ids = [...selected];
  const allChecked = rows.length > 0 && rows.every((r) => selected.has(r.id));
  const run = (fn: () => Promise<ActionState>) =>
    start(async () => {
      const r = await fn();
      toast.show(r);
      if (r?.ok) setSelected(new Set());
    });
  const toggle = (id: number) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const target = ids.length ? ids : rows.map((r) => r.id);

  const rowButtons = (r: WhRow) => (
    <div className="flex flex-wrap gap-1.5">
      {tab === "confirmed" ? (
        <button type="button" disabled={pending} className="btn bg-indigo-600 px-3 py-1.5 text-xs text-white hover:bg-indigo-700" onClick={() => run(() => warehouseMove([r.id], "packed"))}>
          <PackageCheck className="size-3.5" /> {t.wh.markPacked}
        </button>
      ) : null}
      {tab !== "shipped" ? (
        <button
          type="button"
          disabled={pending}
          className="btn bg-violet-600 px-3 py-1.5 text-xs text-white hover:bg-violet-700"
          onClick={() => {
            setShip({ carrier: r.carrier || CARRIERS[0], trackingCode: r.trackingCode });
            setShipFor([r.id]);
          }}
        >
          <Truck className="size-3.5" /> {t.wh.ship}
        </button>
      ) : (
        <>
          <button type="button" disabled={pending} className="btn bg-sage px-3 py-1.5 text-xs text-white hover:bg-sage/90" onClick={() => run(() => warehouseMove([r.id], "delivered"))}>
            <CheckCircle2 className="size-3.5" /> {t.wh.delivered}
          </button>
          <button
            type="button"
            disabled={pending}
            className="btn border border-rose-200 px-3 py-1.5 text-xs text-sale hover:bg-rose-50"
            onClick={() => window.confirm(fmt(t.wh.confirmReturned, { code: r.code })) && run(() => warehouseMove([r.id], "returned"))}
          >
            <RotateCcw className="size-3.5" /> {t.wh.returned}
          </button>
        </>
      )}
      {tab === "packed" ? (
        <button type="button" disabled={pending} className="btn-ghost px-2.5 py-1.5 text-xs" onClick={() => run(() => warehouseMove([r.id], "confirmed"))} title={t.wh.backToConfirmed} aria-label={t.wh.backToConfirmed}>
          <Undo2 className="size-3.5" />
        </button>
      ) : null}
    </div>
  );

  return (
    <div>
      {toast.node}
      {shipFor ? (
        <Modal title={shipFor.length > 1 ? fmt(t.wh.shipTitleN, { n: shipFor.length }) : t.order.shipTitle} onClose={() => setShipFor(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label text-xs" htmlFor="wh-carrier">
                {t.order.carrier}
              </label>
              <select id="wh-carrier" className={selectCls} value={ship.carrier} onChange={(e) => setShip({ ...ship, carrier: e.target.value })}>
                {CARRIERS.map((c) => (
                  <option key={c} value={c}>
                    {carrierLabel(c, t)}
                  </option>
                ))}
              </select>
            </div>
            {shipFor.length === 1 ? (
              <div>
                <label className="label text-xs" htmlFor="wh-code">
                  {t.order.tracking}
                </label>
                <input id="wh-code" className={inputCls} value={ship.trackingCode} onChange={(e) => setShip({ ...ship, trackingCode: e.target.value })} autoFocus />
              </div>
            ) : (
              <p className="self-end text-xs text-mocha">{t.wh.multiShipHint}</p>
            )}
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => setShipFor(null)}>
              {t.common.back}
            </button>
            <button
              type="button"
              className="btn-primary px-4 py-2 text-sm"
              disabled={pending}
              onClick={() => {
                const t = shipFor;
                setShipFor(null);
                run(() => warehouseShip(t, ship.carrier, t.length === 1 ? ship.trackingCode : ""));
              }}
            >
              {t.order.confirmShipped}
            </button>
          </div>
        </Modal>
      ) : null}

      <div className="sticky top-14 z-20 -mx-1 mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-cream/95 px-1 py-2 backdrop-blur lg:top-0">
        <label className="flex items-center gap-2 text-sm text-cocoa">
          <input type="checkbox" className="size-4" checked={allChecked} onChange={() => setSelected(allChecked ? new Set() : new Set(rows.map((r) => r.id)))} />
          {selected.size ? fmt(t.common.selectedN, { n: selected.size }) : t.common.selectAll}
        </label>
        {tab === "confirmed" && selected.size ? (
          <button type="button" disabled={pending} className="btn bg-indigo-600 px-3 py-2 text-xs text-white hover:bg-indigo-700" onClick={() => run(() => warehouseMove(ids, "packed"))}>
            <PackageCheck className="size-4" /> {fmt(t.wh.markPackedN, { n: selected.size })}
          </button>
        ) : null}
        {tab !== "shipped" && selected.size ? (
          <button type="button" disabled={pending} className="btn bg-violet-600 px-3 py-2 text-xs text-white hover:bg-violet-700" onClick={() => setShipFor(ids)}>
            <Truck className="size-4" /> {fmt(t.wh.shipN, { n: selected.size })}
          </button>
        ) : null}
        {tab === "shipped" && selected.size ? (
          <button type="button" disabled={pending} className="btn bg-sage px-3 py-2 text-xs text-white" onClick={() => run(() => warehouseMove(ids, "delivered"))}>
            <CheckCircle2 className="size-4" /> {fmt(t.wh.deliveredN, { n: selected.size })}
          </button>
        ) : null}
        {rows.length ? (
          <>
            <Link href={`/admin/warehouse/print?ids=${target.join(",")}`} className="btn-outline px-3 py-2 text-xs" target="_blank">
              <Printer className="size-4" /> {selected.size ? fmt(t.wh.printN, { n: selected.size }) : t.wh.printAll}
            </Link>
            <a href={`/api/admin/export/warehouse?ids=${target.join(",")}`} className="btn-outline px-3 py-2 text-xs">
              <Download className="size-4" /> {selected.size ? fmt(t.common.exportN, { n: selected.size }) : t.common.exportAll}
            </a>
          </>
        ) : null}
      </div>

      <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {rows.map((r) => (
          <li key={r.id} className={`card flex flex-col p-4 ${selected.has(r.id) ? "ring-2 ring-taupe" : ""}`}>
            <div className="flex items-start gap-3">
              <input type="checkbox" className="mt-1 size-4" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={fmt(t.common.selectX, { x: r.code })} />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-semibold">{r.code}</div>
                    <div className="text-xs text-mocha">{r.time}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold tabular-nums">{orderMoney(r.total, r.code)}</div>
                    <div className="text-xs text-mocha">{r.cod ? t.wh.cod : t.wh.noCod}</div>
                  </div>
                </div>
                <div className="mt-2 text-sm">
                  <b>{r.name}</b> ·{" "}
                  <a href={`tel:${r.phone}`} className="text-sky-800">
                    {r.phone}
                  </a>
                </div>
                <div className="text-xs text-cocoa">{r.address}</div>
                <ul className="mt-2 space-y-0.5 rounded-lg bg-sand/60 px-3 py-2 text-sm">
                  {r.lines.map((l, i) => (
                    <li key={i}>{l}</li>
                  ))}
                </ul>
                <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                  {r.discreet ? <span className="rounded bg-espresso px-1.5 py-0.5 text-cream">{t.wh.discreet}</span> : null}
                  {r.carrier ? (
                    <span className="rounded bg-violet-100 px-1.5 py-0.5 text-violet-900">
                      {carrierLabel(r.carrier, t)}
                      {r.trackingCode ? ` · ${r.trackingCode}` : ""}
                    </span>
                  ) : null}
                </div>
                {r.note ? <p className="mt-2 text-xs text-amber-900">{fmt(t.wh.noteLabel, { v: r.note })}</p> : null}
              </div>
            </div>
            <div className="mt-3 border-t border-line pt-3">{rowButtons(r)}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}
