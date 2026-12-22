import { LANG_LABELS, type Lang } from "@/lib/i18n/dict";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, ne, or } from "drizzle-orm";
import { Phone } from "lucide-react";
import { db, schema } from "@/db";
import type { OrderStatus } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { formatDateTime, orderMoney } from "@/lib/format";
import { canSeeOrder, saleUsers, variantCatalog } from "@/lib/admin/orders";
import { fmt, type AdminDict } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { CARRIERS, PAYMENT_METHODS } from "@/lib/admin/types";
import { PH_PROVINCES } from "@/lib/ph-provinces";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { FlagBadges, PageHeader, Section, StatusBadge, carrierLabel, inputCls, selectCls } from "@/components/admin/ui";
import { updateOrderCustomer, updateOrderMeta } from "../actions";
import { OrderItemsForm, StatusActions } from "./OrderClient";

export const dynamic = "force-dynamic";

import { isMalaysiaOrder } from "@/lib/malaysia";

function logLabel(action: string, t: AdminDict) {
  if (action.startsWith("status:")) return `→ ${t.status[action.slice(7) as OrderStatus] ?? action.slice(7)}`;
  return t.order.log[action] ?? action;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: `${(await getAdminT()).nav.orders} #${id}` };
}

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("orders");
  const t = await getAdminT();
  const { id } = await params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();
  const [o] = await db.select().from(schema.orders).where(eq(schema.orders.id, orderId)).limit(1);
  if (!o || !canSeeOrder(user, o)) notFound();

  const malaysia = isMalaysiaOrder(o.code);
  const [items, logs, sales, catalog, others, customer] = await Promise.all([
    db.select().from(schema.orderItems).where(eq(schema.orderItems.orderId, o.id)).orderBy(schema.orderItems.id),
    db.select().from(schema.orderLogs).where(eq(schema.orderLogs.orderId, o.id)).orderBy(desc(schema.orderLogs.createdAt), desc(schema.orderLogs.id)),
    saleUsers(),
    malaysia ? Promise.resolve([]) : variantCatalog(),
    db
      .select({ id: schema.orders.id, code: schema.orders.code, status: schema.orders.status, total: schema.orders.total, createdAt: schema.orders.createdAt })
      .from(schema.orders)
      .where(
        and(
          ne(schema.orders.id, o.id),
          o.customerId ? or(eq(schema.orders.phone, o.phone), eq(schema.orders.customerId, o.customerId)) : eq(schema.orders.phone, o.phone),
        ),
      )
      .orderBy(desc(schema.orders.createdAt))
      .limit(30),
    o.customerId ? db.select().from(schema.customers).where(eq(schema.customers.id, o.customerId)).limit(1) : Promise.resolve([]),
  ]);
  const cust = customer[0];
  const returnedCount = others.filter((x) => x.status === "returned").length;
  const deliveredCount = others.filter((x) => x.status === "delivered").length;

  const editItems = items.map((it) => ({
    key: `i${it.id}`,
    id: it.id,
    productId: catalog.some((p) => p.id === it.productId && p.variants.some((v) => v.id === it.variantId)) ? it.productId : null,
    variantId: it.variantId,
    color: it.color,
    size: it.size,
    qty: it.qty,
    unitPrice: it.unitPrice,
    label: `${it.productCode} ${it.color} ${it.size}${it.bundle ? ` · ${it.bundle}` : ""}`,
  }));
  const fullAddress = [o.address, o.barangay, o.city, o.province].filter(Boolean).join(", ");
  const canSee = user.role !== "sale";

  return (
    <div>
      <PageHeader title={fmt(t.order.title, { code: o.code })} description={fmt(t.order.meta, { created: formatDateTime(o.createdAt), updated: formatDateTime(o.updatedAt) })}>
        <StatusBadge status={o.status} t={t} />
        <Link href={malaysia ? "/admin/orders?market=my" : "/admin/orders"} className="btn-ghost px-3 py-2 text-sm">
          {t.order.backList}
        </Link>
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-4">
          <Section title={t.order.statusSection}>
            {o.flags.length ? (
              <div className="mb-3">
                <FlagBadges flags={o.flags} t={t} />
              </div>
            ) : null}
            <StatusActions orderId={o.id} status={o.status} isAdmin={user.role === "admin"} carrier={o.carrier} trackingCode={o.trackingCode} />
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-mocha sm:grid-cols-3">
              {o.confirmedAt ? <div>{fmt(t.order.confirmedAt, { t: formatDateTime(o.confirmedAt) })}</div> : null}
              {o.shippedAt ? <div>{fmt(t.order.shippedAt, { t: formatDateTime(o.shippedAt) })}</div> : null}
              {o.deliveredAt ? <div>{fmt(t.order.deliveredAt, { t: formatDateTime(o.deliveredAt) })}</div> : null}
              {o.returnedAt ? <div>{fmt(t.order.returnedAt, { t: formatDateTime(o.returnedAt) })}</div> : null}
              {o.cancelledAt ? <div>{fmt(t.order.cancelledAt, { t: formatDateTime(o.cancelledAt) })}</div> : null}
              <div>{fmt(t.order.callCount, { n: o.callAttempts })}</div>
            </dl>
            {o.cancelReason ? <p className="mt-2 text-sm text-sale">{fmt(t.order.cancelReason, { r: o.cancelReason })}</p> : null}
          </Section>

          <Section title={t.order.customer}>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <a href={`tel:${o.phone}`} className="btn border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-900">
                <Phone className="size-4" /> {fmt(t.order.call, { phone: o.phone })}
              </a>
              {cust ? (
                <Link href={`/admin/customers/${cust.id}`} className="btn-ghost px-3 py-2 text-sm">
                  {t.order.customerProfile}
                </Link>
              ) : null}
            </div>
            <ActionForm action={updateOrderCustomer} className="grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="id" value={o.id} />
              <Field label={t.order.customerName} name="name" defaultValue={o.name} required />
              <Field label={t.common.phone} name="phone" defaultValue={o.phone} required inputMode="tel" />
              <div>
                <label className="label text-xs" htmlFor="f-province">
                  {t.common.province}
                </label>
                <input id="f-province" name="province" list="ph-provinces" defaultValue={o.province} className={inputCls} />
                <datalist id="ph-provinces">
                  {PH_PROVINCES.map((p) => (
                    <option key={p} value={p} />
                  ))}
                </datalist>
              </div>
              <Field label={t.common.city} name="city" defaultValue={o.city} />
              <Field label={t.common.barangay} name="barangay" defaultValue={o.barangay} />
              <Field label={t.common.address} name="address" defaultValue={o.address} />
              <Field label={t.common.email} name="email" defaultValue={o.email ?? ""} type="email" />
              <div className="sm:col-span-2">
                <label className="label text-xs" htmlFor="f-note">
                  {t.order.customerNote}
                </label>
                <textarea id="f-note" name="customerNote" defaultValue={o.customerNote} className={`${inputCls} min-h-16`} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
                <span className="text-xs text-mocha">{fullAddress}</span>
                <SubmitButton className="btn-primary px-5 py-2.5 text-sm">{t.order.saveCustomer}</SubmitButton>
              </div>
            </ActionForm>
          </Section>

          <Section title={t.order.itemsSection}>
            {items.some((it) => it.bundle || it.gift) ? (
              <ul className="mb-3 space-y-1 text-xs text-mocha">
                {[...new Set(items.map((it) => it.bundle).filter(Boolean))].map((b) => (
                  <li key={b}>{fmt(t.order.combo, { v: b })}</li>
                ))}
                {[...new Set(items.map((it) => it.gift).filter(Boolean))].map((g) => (
                  <li key={g}>{fmt(t.order.gift, { v: g })}</li>
                ))}
              </ul>
            ) : null}
            {malaysia ? <div className="space-y-3">
              <ul className="divide-y divide-line">{items.map((item) => <li key={item.id} className="flex justify-between gap-3 py-2">
                <span>{item.productCode} · {item.color} · {item.size} ×{item.qty}</span>
                <span>{orderMoney(item.unitPrice * item.qty, o.code)}</span>
              </li>)}</ul>
              <p className="font-semibold">Tiền hàng: {orderMoney(o.total, o.code)}</p>
              <p className="text-sm text-mocha">Phí giao hàng xác nhận riêng với khách.</p>
            </div> : <OrderItemsForm orderId={o.id} catalog={catalog} initialItems={editItems} initialShipping={o.shippingFee} initialDiscount={o.discount} />}
            {o.couponCode ? <p className="mt-2 text-xs text-mocha">{fmt(t.order.couponUsed, { v: o.couponCode })}</p> : null}
          </Section>
        </div>

        <div className="min-w-0 space-y-4">
          <Section title={t.order.process}>
            <ActionForm action={updateOrderMeta} className="space-y-3">
              <input type="hidden" name="id" value={o.id} />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label text-xs" htmlFor="m-pay">
                    {t.order.payment}
                  </label>
                  <select id="m-pay" name="paymentMethod" defaultValue={o.paymentMethod} className={selectCls}>
                    {PAYMENT_METHODS.filter((k) => !malaysia || k === "cod").map((k) => (
                      <option key={k} value={k}>
                        {t.payment[k]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label text-xs" htmlFor="m-assign">
                    {t.order.assignee}
                  </label>
                  <select id="m-assign" name="assignedTo" defaultValue={o.assignedTo ?? ""} className={selectCls}>
                    <option value="">{t.order.notAssigned}</option>
                    {sales
                      .filter((s) => s.active || s.id === o.assignedTo)
                      .filter((s) => canSee || s.id === user.id || s.id === o.assignedTo)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="label text-xs" htmlFor="m-carrier">
                    {t.order.carrier}
                  </label>
                  <select id="m-carrier" name="carrier" defaultValue={o.carrier} className={selectCls}>
                    <option value="">—</option>
                    {CARRIERS.map((c) => (
                      <option key={c} value={c}>
                        {carrierLabel(c, t)}
                      </option>
                    ))}
                    {o.carrier && !(CARRIERS as readonly string[]).includes(o.carrier) ? <option value={o.carrier}>{carrierLabel(o.carrier, t)}</option> : null}
                  </select>
                </div>
                <Field label={t.order.tracking} name="trackingCode" defaultValue={o.trackingCode} />
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="paid" defaultChecked={o.paid} className="size-4" /> {t.order.paid}
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="discreet" defaultChecked={o.discreetPackaging} className="size-4" /> {t.order.discreet}
                </label>
              </div>
              <div>
                <label className="label text-xs" htmlFor="m-salenote">
                  {t.order.saleNote}
                </label>
                <textarea id="m-salenote" name="saleNote" defaultValue={o.saleNote} className={`${inputCls} min-h-20`} />
              </div>
              <div className="flex justify-end">
                <SubmitButton className="btn-primary px-5 py-2.5 text-sm">{t.common.save}</SubmitButton>
              </div>
            </ActionForm>
          </Section>

          <Section title={t.order.source}>
            <dl className="grid grid-cols-[6.5rem_1fr] gap-y-1 text-sm">
              <dt className="text-mocha">utm_source</dt>
              <dd className="break-all">{o.utmSource || t.dash.direct}</dd>
              <dt className="text-mocha">utm_medium</dt>
              <dd className="break-all">{o.utmMedium || "–"}</dd>
              <dt className="text-mocha">utm_campaign</dt>
              <dd className="break-all">{o.utmCampaign || "–"}</dd>
              <dt className="text-mocha">Referrer</dt>
              <dd className="break-all">{o.referrer || "–"}</dd>
              <dt className="text-mocha">{t.order.langField}</dt>
              <dd>{LANG_LABELS[o.lang as Lang] ?? LANG_LABELS.en}</dd>
              <dt className="text-mocha">IP</dt>
              <dd>{o.ip || "–"}</dd>
            </dl>
          </Section>

          <Section title={fmt(t.order.otherOrders, { n: others.length })}>
            {others.length ? (
              <>
                <p className="mb-2 text-xs text-mocha">
                  {fmt(t.order.otherStats, { d: deliveredCount, r: returnedCount })}
                  {cust?.blacklisted ? <b className="ml-1 text-sale">· {t.order.blacklisted}</b> : null}
                </p>
                <ul className="divide-y divide-line text-sm">
                  {others.map((x) => (
                    <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <Link href={`/admin/orders/${x.id}`} className="font-medium hover:underline">
                        {x.code}
                      </Link>
                      <span className="text-xs text-mocha">{formatDateTime(x.createdAt)}</span>
                      <StatusBadge status={x.status} t={t} />
                      <span className="tabular-nums">{orderMoney(x.total, x.code)}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-mocha">{t.order.newCustomer}</p>
            )}
          </Section>

          <Section title={t.order.history}>
            <ol className="relative space-y-3 border-l border-line pl-4">
              {logs.map((l) => (
                <li key={l.id} className="text-sm">
                  <span className="absolute -left-[5px] mt-1.5 size-2.5 rounded-full bg-taupe" aria-hidden />
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="font-medium">{logLabel(l.action, t)}</span>
                    <span className="text-xs text-mocha">
                      {l.userName} · {formatDateTime(l.createdAt)}
                    </span>
                  </div>
                  {l.note ? <p className="mt-0.5 whitespace-pre-line break-words text-cocoa">{l.note}</p> : null}
                </li>
              ))}
              {!logs.length ? <li className="text-sm text-mocha">{t.order.noHistory}</li> : null}
            </ol>
          </Section>
        </div>
      </div>
    </div>
  );
}

function Field({ label, name, ...props }: { label: string; name: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label className="label text-xs" htmlFor={`f-${name}`}>
        {label}
      </label>
      <input id={`f-${name}`} name={name} className={inputCls} {...props} />
    </div>
  );
}
