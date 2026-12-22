import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { colorNameMap, countOrders, itemsSummary, listOrders, PAGE_SIZE, parseOrderFilters, saleUsers, statusCounts, type OrderFilters } from "@/lib/admin/orders";
import { ORDER_TABS } from "@/lib/admin/types";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { Empty, PageHeader, inputCls, selectCls } from "@/components/admin/ui";
import { OrdersBoard, type BoardRow } from "./OrdersBoard";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getAdminT()).nav.orders };
}

function qs(f: OrderFilters, patch: Partial<OrderFilters> = {}) {
  const m = { ...f, ...patch };
  const p = new URLSearchParams();
  if (m.market === "my") p.set("market", "my");
  if (m.tab !== "new") p.set("tab", m.tab);
  if (m.q) p.set("q", m.q);
  if (m.from) p.set("from", m.from);
  if (m.to) p.set("to", m.to);
  if (m.sale) p.set("sale", m.sale);
  if (m.flag) p.set("flag", m.flag);
  if (m.page > 1) p.set("page", String(m.page));
  return p.toString();
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser("orders");
  const sp = await searchParams;
  const t = await getAdminT();
  const f = parseOrderFilters(sp);
  const [counts, rows, total, sales, colors] = await Promise.all([
    statusCounts(f, user),
    listOrders(f, user),
    countOrders(f, user),
    saleUsers(),
    colorNameMap(),
  ]);
  const my = f.market === "my";
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const board: BoardRow[] = rows.map((o) => ({
    id: o.id,
    code: o.code,
    time: formatDateTime(o.createdAt),
    status: o.status,
    name: o.name,
    phone: o.phone,
    place: [o.city, o.province].filter(Boolean).join(", "),
    summary: itemsSummary(o.items, colors),
    total: o.total,
    payment: o.paymentMethod,
    paid: o.paid,
    flags: o.flags,
    assignedName: o.assignedName,
    callAttempts: o.callAttempts,
  }));
  const deleted = typeof sp.deleted === "string" ? sp.deleted : "";

  return (
    <div>
      <PageHeader title={my ? "Đơn hàng Malaysia" : t.orders.title} description={user.role === "sale" ? t.orders.saleScope : undefined}>
        {my ? <Link href="/admin/orders" className="chip">Philippines</Link> : <Link href="/admin/orders/new" className="btn-primary px-4 py-2.5 text-sm">
          <Plus className="size-4" /> {t.orders.createManual}
        </Link>}
      </PageHeader>
      {deleted ? <p className="mb-3 rounded-xl bg-sand px-4 py-2.5 text-sm">{fmt(t.orders.deletedMsg, { code: deleted })}</p> : null}

      <nav className="no-scrollbar -mx-3 mb-3 flex gap-1.5 overflow-x-auto px-3 pb-1" aria-label={t.orders.tabsAria}>
        {ORDER_TABS.map((tab) => (
          <Link
            key={tab}
            href={`/admin/orders?${qs(f, { tab, page: 1 })}`}
            className={`chip shrink-0 gap-1.5 px-3 py-1.5 text-xs ${f.tab === tab ? "chip-active" : ""}`}
            aria-current={f.tab === tab ? "page" : undefined}
          >
            {tab === "all" ? t.orders.tabAll : t.status[tab]}
            <span className={`rounded-full px-1.5 text-[11px] ${f.tab === tab ? "bg-cream/20" : "bg-sand"}`}>{counts[tab]}</span>
          </Link>
        ))}
      </nav>

      <form className="card mb-4 grid gap-2 p-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto]" action="/admin/orders">
        {my ? <input type="hidden" name="market" value="my" /> : null}
        <input type="hidden" name="tab" value={f.tab} />
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mocha" />
          <input name="q" defaultValue={f.q} placeholder={t.orders.searchPh} className={`${inputCls} pl-9`} aria-label={t.common.search} />
        </div>
        <input type="date" name="from" defaultValue={f.from} className={inputCls} aria-label={t.common.from} />
        <input type="date" name="to" defaultValue={f.to} className={inputCls} aria-label={t.common.to} />
        <select name="sale" defaultValue={f.sale} className={selectCls} aria-label={t.dash.staff}>
          <option value="">{t.orders.allStaff}</option>
          <option value="none">{t.common.unassigned}</option>
          {sales.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <select name="flag" defaultValue={f.flag} className={selectCls} aria-label={t.orders.allFlags}>
          <option value="">{t.orders.allFlags}</option>
          {Object.entries(t.flags).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <div className="flex gap-2">
          <button className="btn-primary flex-1 px-4 py-2 text-sm">{t.common.filter}</button>
          {f.q || f.from || f.to || f.sale || f.flag ? (
            <Link href={`/admin/orders?${qs({ ...f, q: "", from: "", to: "", sale: "", flag: "", page: 1 })}`} className="btn-ghost px-3 py-2 text-sm">
              {t.common.clearFilter}
            </Link>
          ) : null}
        </div>
      </form>

      {board.length ? (
        <OrdersBoard rows={board} sales={sales.filter((s) => s.active)} me={{ id: user.id, role: user.role }} exportQuery={qs({ ...f, page: 1 })} />
      ) : (
        <Empty>{t.orders.empty}</Empty>
      )}

      {pages > 1 ? (
        <div className="mt-4 flex items-center justify-center gap-2 text-sm">
          {f.page > 1 ? (
            <Link className="chip" href={`/admin/orders?${qs(f, { page: f.page - 1 })}`}>
              {t.common.prev}
            </Link>
          ) : null}
          <span className="text-mocha">{fmt(t.common.pageOf, { page: f.page, pages, total })}</span>
          {f.page < pages ? (
            <Link className="chip" href={`/admin/orders?${qs(f, { page: f.page + 1 })}`}>
              {t.common.next}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
