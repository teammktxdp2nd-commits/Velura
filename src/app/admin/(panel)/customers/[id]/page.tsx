import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq, or } from "drizzle-orm";
import { Phone } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatDateTime, peso } from "@/lib/format";
import { formatDate } from "@/lib/admin/time";
import { canSeeOrder } from "@/lib/admin/orders";
import { SOLD_STATUSES } from "@/lib/admin/labels";
import { allCustomerTags } from "@/lib/admin/customers";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { PH_PROVINCES } from "@/lib/ph-provinces";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { TagsInput } from "@/components/admin/TagsInput";
import { PageHeader, Section, StatusBadge, inputCls } from "@/components/admin/ui";
import { updateCustomer } from "../actions";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).nav.customers };
}

export default async function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("customers");
  const t = await getAdminT();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const [c] = await db.select().from(schema.customers).where(eq(schema.customers.id, id)).limit(1);
  if (!c) notFound();
  const [orders, knownTags] = await Promise.all([
    db
      .select()
      .from(schema.orders)
      .where(or(eq(schema.orders.customerId, c.id), eq(schema.orders.phone, c.phone)))
      .orderBy(desc(schema.orders.createdAt))
      .limit(200),
    allCustomerTags(),
  ]);
  const real = orders.filter((o) => o.status !== "draft");
  const spent = real.filter((o) => SOLD_STATUSES.includes(o.status)).reduce((s, o) => s + o.total, 0);
  const delivered = real.filter((o) => o.status === "delivered").length;
  const returned = real.filter((o) => o.status === "returned").length;

  const field = (name: keyof typeof c, label: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className="label text-xs" htmlFor={`c-${name}`}>
        {label}
      </label>
      <input id={`c-${name}`} name={name} defaultValue={(c[name] as string | null) ?? ""} className={inputCls} {...extra} />
    </div>
  );

  return (
    <div>
      <PageHeader title={c.name} description={`${fmt(t.customers.stats, { orders: real.length, d: delivered, r: returned, spent: peso(spent) })} · ${fmt(t.customers.since, { d: formatDate(c.createdAt) })}`}>
        <a href={`tel:${c.phone}`} className="btn border border-sky-200 bg-sky-50 px-4 py-2 text-sm text-sky-900">
          <Phone className="size-4" /> {c.phone}
        </a>
        <Link href="/admin/customers" className="btn-ghost px-3 py-2 text-sm">
          {t.customers.backList}
        </Link>
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
        <Section title={t.customers.profile}>
          <ActionForm action={updateCustomer} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="id" value={c.id} />
            {field("name", t.common.name, { required: true })}
            {field("phone", t.common.phone, { required: true, inputMode: "tel" })}
            {field("email", t.common.email, { type: "email" })}
            <div>
              <label className="label text-xs" htmlFor="c-province">
                {t.common.province}
              </label>
              <input id="c-province" name="province" list="ph-provinces" defaultValue={c.province ?? ""} className={inputCls} />
              <datalist id="ph-provinces">
                {PH_PROVINCES.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </div>
            {field("city", t.common.city)}
            {field("barangay", t.common.barangay)}
            <div className="sm:col-span-2">{field("address", t.common.address)}</div>
            <div className="sm:col-span-2">
              <span className="label text-xs">{t.customers.tags}</span>
              <TagsInput name="tags" initial={c.tags} suggestions={knownTags} />
            </div>
            <div className="sm:col-span-2">
              <label className="label text-xs" htmlFor="c-note">
                {t.customers.noteLabel}
              </label>
              <textarea id="c-note" name="note" defaultValue={c.note} className={`${inputCls} min-h-20`} />
            </div>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" name="blacklisted" defaultChecked={c.blacklisted} className="size-4" /> {t.customers.blacklistLabel}
            </label>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <input type="checkbox" name="marketingOptIn" defaultChecked={c.marketingOptIn} className="size-4" /> {t.customers.optInLabel}
            </label>
            <div className="flex justify-end sm:col-span-2">
              <SubmitButton className="btn-primary px-5 py-2.5 text-sm">{t.common.save}</SubmitButton>
            </div>
          </ActionForm>
        </Section>

        <Section title={fmt(t.customers.orderHistory, { n: orders.length })}>
          {orders.length ? (
            <ul className="divide-y divide-line text-sm">
              {orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                  <div>
                    {canSeeOrder(user, o) ? (
                      <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">
                        {o.code}
                      </Link>
                    ) : (
                      <span className="font-medium">{o.code}</span>
                    )}
                    <div className="text-xs text-mocha">{formatDateTime(o.createdAt)}</div>
                  </div>
                  <StatusBadge status={o.status} t={t} />
                  <span className="tabular-nums">{peso(o.total)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-mocha">{t.customers.noOrders}</p>
          )}
        </Section>
      </div>
    </div>
  );
}
