"use client";

import { useState, useTransition } from "react";
import { Loader2, Trash2 } from "lucide-react";
import type { OrderStatus } from "@/db/schema";
import { fmt } from "@/lib/admin/i18n";
import { useT } from "@/components/admin/I18nProvider";
import { CARRIERS, type ActionState } from "@/lib/admin/types";
import { ItemsEditor, Totals, type CatalogProduct, type EditItem } from "@/components/admin/ItemsEditor";
import { CancelDialog, Modal, useToast } from "@/components/admin/feedback";
import { carrierLabel, inputCls, selectCls } from "@/components/admin/ui";
import { deleteOrder, saveOrderItems, setOrderStatus } from "../actions";

const sig = (list: EditItem[]) => JSON.stringify(list.map((i) => [i.id, i.variantId, i.qty, i.unitPrice]));

export function OrderItemsForm({
  orderId,
  catalog,
  initialItems,
  initialShipping,
  initialDiscount,
}: {
  orderId: number;
  catalog: CatalogProduct[];
  initialItems: EditItem[];
  initialShipping: number;
  initialDiscount: number;
}) {
  const t = useT();
  const [items, setItems] = useState(initialItems);
  const [shippingFee, setShipping] = useState(initialShipping);
  const [discount, setDiscount] = useState(initialDiscount);
  const [state, setState] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const subtotal = items.reduce((s, it) => s + it.qty * it.unitPrice, 0);
  const dirty =
    shippingFee !== initialShipping ||
    discount !== initialDiscount ||
    sig(items) !== sig(initialItems);

  return (
    <div>
      <ItemsEditor catalog={catalog} items={items} onChange={setItems} />
      <Totals subtotal={subtotal} discount={discount} shippingFee={shippingFee} onDiscount={setDiscount} onShipping={setShipping} />
      <div className="mt-3 flex flex-wrap items-center justify-end gap-3">
        {state?.message ? <p className={`text-sm ${state.ok ? "text-sage" : "text-sale"}`}>{state.message}</p> : null}
        {dirty ? (
          <button
            type="button"
            className="btn-ghost px-4 py-2 text-sm"
            onClick={() => {
              setItems(initialItems);
              setShipping(initialShipping);
              setDiscount(initialDiscount);
            }}
          >
            {t.common.undo}
          </button>
        ) : null}
        <button
          type="button"
          className="btn-primary px-5 py-2.5 text-sm"
          disabled={pending || !dirty || !items.length}
          onClick={() =>
            start(async () => {
              setState(
                await saveOrderItems({
                  orderId,
                  shippingFee,
                  discount,
                  items: items.map((it) => ({ id: it.id, variantId: it.variantId, qty: it.qty, unitPrice: it.unitPrice })),
                }),
              );
            })
          }
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : null} {t.order.saveItems}
        </button>
      </div>
    </div>
  );
}

const FLOW: OrderStatus[] = ["new", "no_answer", "confirmed", "packed", "shipped", "delivered", "returned", "cancelled"];

export function StatusActions({ orderId, status, isAdmin, carrier, trackingCode }: { orderId: number; status: OrderStatus; isAdmin: boolean; carrier: string; trackingCode: string }) {
  const t = useT();
  const [pending, start] = useTransition();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [shipOpen, setShipOpen] = useState(false);
  const [ship, setShip] = useState({ carrier: carrier || CARRIERS[0], trackingCode });
  const toast = useToast();
  const run = (fn: () => Promise<ActionState>) => start(async () => toast.show(await fn()));

  return (
    <div>
      {toast.node}
      <div className="flex flex-wrap gap-2">
        {FLOW.filter((s) => s !== status).map((s) => (
          <button
            key={s}
            type="button"
            disabled={pending}
            className={`btn px-3 py-2 text-xs ${
              s === "cancelled"
                ? "border border-line text-sale hover:bg-rose-50"
                : s === "confirmed"
                  ? "bg-sage text-white hover:bg-sage/90"
                  : "border border-line bg-white text-cocoa hover:border-taupe"
            }`}
            onClick={() => {
              if (s === "cancelled") setCancelOpen(true);
              else if (s === "shipped") setShipOpen(true);
              else if (window.confirm(fmt(t.order.confirmMove, { s: t.status[s] }))) run(() => setOrderStatus(orderId, s));
            }}
          >
            {s === "no_answer" ? t.order.noAnswerPlus : t.status[s]}
          </button>
        ))}
      </div>
      {isAdmin ? (
        <button
          type="button"
          className="mt-4 inline-flex items-center gap-1.5 text-xs text-sale hover:underline"
          disabled={pending}
          onClick={() => {
            if (window.confirm(t.order.confirmDeleteOrder)) run(() => deleteOrder(orderId));
          }}
        >
          <Trash2 className="size-3.5" /> {t.order.deleteAdmin}
        </button>
      ) : null}
      {cancelOpen ? (
        <CancelDialog
          pending={pending}
          onClose={() => setCancelOpen(false)}
          onSubmit={(reason, _label, note) => {
            setCancelOpen(false);
            run(() => setOrderStatus(orderId, "cancelled", { cancelReason: reason, cancelNote: note }));
          }}
        />
      ) : null}
      {shipOpen ? (
        <Modal title={t.order.shipTitle} onClose={() => setShipOpen(false)}>
          <ShipFields value={ship} onChange={setShip} />
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => setShipOpen(false)}>
              {t.common.back}
            </button>
            <button
              type="button"
              className="btn-primary px-4 py-2 text-sm"
              disabled={pending}
              onClick={() => {
                setShipOpen(false);
                run(() => setOrderStatus(orderId, "shipped", { note: `${carrierLabel(ship.carrier, t)}${ship.trackingCode ? ` · ${ship.trackingCode}` : ""}`, ...ship }));
              }}
            >
              {t.order.confirmShipped}
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

export function ShipFields({ value, onChange }: { value: { carrier: string; trackingCode: string }; onChange: (v: { carrier: string; trackingCode: string }) => void }) {
  const t = useT();
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label className="label text-xs" htmlFor="ship-carrier">
          {t.order.carrier}
        </label>
        <select id="ship-carrier" className={selectCls} value={value.carrier} onChange={(e) => onChange({ ...value, carrier: e.target.value })}>
          {CARRIERS.map((c) => (
            <option key={c} value={c}>
              {carrierLabel(c, t)}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="label text-xs" htmlFor="ship-code">
          {t.order.tracking}
        </label>
        <input id="ship-code" className={inputCls} value={value.trackingCode} onChange={(e) => onChange({ ...value, trackingCode: e.target.value })} />
      </div>
    </div>
  );
}
