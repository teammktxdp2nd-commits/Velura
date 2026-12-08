import Link from "next/link";
import { Download, Phone, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { peso } from "@/lib/format";
import { formatDate } from "@/lib/admin/time";
import { allCustomerTags, countCustomers, CUSTOMER_PAGE_SIZE, listCustomers, parseCustomerFilters, type CustomerFilters } from "@/lib/admin/customers";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { Empty, PageHeader, inputCls, selectCls } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).nav.customers };
}

function qs(f: CustomerFilters, patch: Partial<CustomerFilters> = {}) {
  const m = { ...f, ...patch };
  const p = new URLSearchParams();
  if (m.q) p.set("q", m.q);
  if (m.tag) p.set("tag", m.tag);
  if (m.bl) p.set("bl", m.bl);
  if (m.page > 1) p.set("page", String(m.page));
  return p.toString();
}

export default async function CustomersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser("customers");
  const t = await getAdminT();
  const f = parseCustomerFilters(await searchParams);
  const [rows, total, tags] = await Promise.all([listCustomers(f), countCustomers(f), allCustomerTags()]);
  const pages = Math.max(1, Math.ceil(total / CUSTOMER_PAGE_SIZE));

  return (
    <div>
      <PageHeader title={t.customers.title}>
        <a href={`/api/admin/export/customers?${qs({ ...f, page: 1 })}`} className="btn-outline px-4 py-2 text-sm">
          <Download className="size-4" /> {t.common.exportExcel}
        </a>
      </PageHeader>

      <form action="/admin/customers" className="card mb-4 grid gap-2 p-3 sm:grid-cols-[2fr_1fr_1fr_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mocha" />
          <input name="q" defaultValue={f.q} placeholder={t.customers.searchPh} className={`${inputCls} pl-9`} aria-label={t.common.search} />
        </div>
        <select name="tag" defaultValue={f.tag} className={selectCls} aria-label={t.customers.tags}>
          <option value="">{t.customers.allTags}</option>
          {tags.map((tg) => (
            <option key={tg} value={tg}>
              {tg}
            </option>
          ))}
        </select>
        <select name="bl" defaultValue={f.bl} className={selectCls} aria-label={t.customers.blacklisted}>
          <option value="">{t.customers.allCustomers}</option>
          <option value="yes">{t.customers.onlyBlacklisted}</option>
          <option value="no">{t.customers.notBlacklisted}</option>
        </select>
        <div className="flex gap-2">
          <button className="btn-primary flex-1 px-4 py-2 text-sm">{t.common.filter}</button>
          {f.q || f.tag || f.bl ? (
            <Link href="/admin/customers" className="btn-ghost px-3 py-2 text-sm">
              {t.common.clearFilter}
            </Link>
          ) : null}
        </div>
      </form>

      {!rows.length ? (
        <Empty>{t.customers.empty}</Empty>
      ) : (
        <>
          <div className="card hidden overflow-x-auto md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-sand/50 text-left text-xs text-mocha">
                  <th className="px-3 py-2.5 font-medium">{t.customers.colName}</th>
                  <th className="px-2 py-2.5 font-medium">{t.customers.colProvince}</th>
                  <th className="px-2 py-2.5 text-right font-medium">{t.customers.colOrders}</th>
                  <th className="px-2 py-2.5 text-right font-medium">{t.customers.colDelivered}</th>
                  <th className="px-2 py-2.5 text-right font-medium">{t.customers.colReturned}</th>
                  <th className="px-2 py-2.5 text-right font-medium">{t.customers.colSpent}</th>
                  <th className="px-2 py-2.5 font-medium">{t.customers.colLast}</th>
                  <th className="px-2 py-2.5 font-medium">{t.customers.colTags}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.id} className="border-b border-line/70 last:border-0 hover:bg-cream">
                    <td className="px-3 py-2.5">
                      <Link href={`/admin/customers/${c.id}`} className="font-medium hover:underline">
                        {c.name}
                      </Link>
                      {c.blacklisted ? <span className="ml-1.5 rounded bg-rose-600 px-1.5 py-0.5 text-[11px] text-white">{t.customers.blacklisted}</span> : null}
                      <div>
                        <a href={`tel:${c.phone}`} className="text-xs text-sky-800 hover:underline">
                          {c.phone}
                        </a>
                      </div>
                    </td>
                    <td className="px-2 py-2.5 text-cocoa">{[c.city, c.province].filter(Boolean).join(", ")}</td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{c.orders}</td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{c.delivered}</td>
                    <td className={`px-2 py-2.5 text-right tabular-nums ${c.returned ? "text-sale" : ""}`}>{c.returned}</td>
                    <td className="px-2 py-2.5 text-right tabular-nums">{peso(c.spent)}</td>
                    <td className="px-2 py-2.5 text-xs text-mocha">{formatDate(c.lastOrder)}</td>
                    <td className="px-2 py-2.5">
                      <TagList tags={c.tags} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-2 md:hidden">
            {rows.map((c) => (
              <li key={c.id} className="card p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/admin/customers/${c.id}`} className="font-medium">
                    {c.name}
                    {c.blacklisted ? <span className="ml-1.5 rounded bg-rose-600 px-1.5 py-0.5 text-[11px] text-white">{t.customers.blacklisted}</span> : null}
                  </Link>
                  <span className="font-semibold tabular-nums">{peso(c.spent)}</span>
                </div>
                <a href={`tel:${c.phone}`} className="mt-1 inline-flex items-center gap-1 text-sm text-sky-800">
                  <Phone className="size-3.5" /> {c.phone}
                </a>
                <div className="mt-1 text-xs text-mocha">
                  {[c.city, c.province].filter(Boolean).join(", ")} · {t.customers.colOrders} {c.orders} · {t.customers.colDelivered} {c.delivered} · {t.customers.colReturned}{" "}
                  {c.returned}
                </div>
                {c.tags.length ? (
                  <div className="mt-2">
                    <TagList tags={c.tags} />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        </>
      )}

      {pages > 1 ? (
        <div className="mt-4 flex items-center justify-center gap-2 text-sm">
          {f.page > 1 ? (
            <Link className="chip" href={`/admin/customers?${qs(f, { page: f.page - 1 })}`}>
              {t.common.prev}
            </Link>
          ) : null}
          <span className="text-mocha">{fmt(t.common.pageOf, { page: f.page, pages, total })}</span>
          {f.page < pages ? (
            <Link className="chip" href={`/admin/customers?${qs(f, { page: f.page + 1 })}`}>
              {t.common.next}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function TagList({ tags }: { tags: string[] }) {
  return (
    <span className="flex flex-wrap gap-1">
      {tags.map((tg) => (
        <Link key={tg} href={`/admin/customers?tag=${encodeURIComponent(tg)}`} className="rounded-full bg-sand px-2 py-0.5 text-[11px] text-cocoa hover:bg-linen">
          {tg}
        </Link>
      ))}
    </span>
  );
}
