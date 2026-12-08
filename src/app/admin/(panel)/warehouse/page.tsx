import Link from "next/link";
import { inArray, sql } from "drizzle-orm";
import { Search } from "lucide-react";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { warehouseOrders, WAREHOUSE_TABS, type WarehouseTab } from "@/lib/admin/warehouse";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { Empty, PageHeader, inputCls } from "@/components/admin/ui";
import { WarehouseBoard, type WhRow } from "./WarehouseBoard";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getAdminT()).nav.warehouse };
}

export default async function WarehousePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("warehouse");
  const sp = await searchParams;
  const t = await getAdminT();
  const tab: WarehouseTab = (WAREHOUSE_TABS as readonly string[]).includes(sp.tab ?? "") ? (sp.tab as WarehouseTab) : "confirmed";
  const q = (sp.q ?? "").trim().slice(0, 80);
  const [rows, counts] = await Promise.all([
    warehouseOrders({ status: tab, q }),
    db
      .select({ status: schema.orders.status, n: sql<number>`count(*)::int` })
      .from(schema.orders)
      .where(inArray(schema.orders.status, [...WAREHOUSE_TABS]))
      .groupBy(schema.orders.status),
  ]);
  const count = (s: string) => counts.find((c) => c.status === s)?.n ?? 0;

  const board: WhRow[] = rows.map((o) => ({
    id: o.id,
    code: o.code,
    time: formatDateTime(tab === "shipped" ? o.shippedAt : (o.confirmedAt ?? o.createdAt)),
    name: o.name,
    phone: o.phone,
    address: o.fullAddress,
    lines: [
      ...o.lines.map((l) => `${l.sku || l.productCode} · ${l.colorName} · ${l.size} × ${l.qty}`),
      ...o.gifts.map((g) => fmt(t.wh.gift, { v: g })),
    ],
    total: o.codAmount || o.total,
    cod: o.codAmount > 0,
    discreet: o.discreetPackaging,
    note: [o.customerNote, o.saleNote].filter(Boolean).join(" · "),
    carrier: o.carrier,
    trackingCode: o.trackingCode,
  }));

  return (
    <div>
      <PageHeader title={t.wh.title} description={t.wh.desc} />
      <nav className="mb-3 flex flex-wrap gap-1.5" aria-label={t.wh.tabsAria}>
        {WAREHOUSE_TABS.map((w) => (
          <Link key={w} href={`/admin/warehouse?tab=${w}`} className={`chip gap-1.5 px-3 py-1.5 text-xs ${tab === w ? "chip-active" : ""}`}>
            {t.wh.tabs[w]}
            <span className={`rounded-full px-1.5 text-[11px] ${tab === w ? "bg-cream/20" : "bg-sand"}`}>{count(w)}</span>
          </Link>
        ))}
      </nav>
      <form action="/admin/warehouse" className="relative mb-3 max-w-md">
        <input type="hidden" name="tab" value={tab} />
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mocha" />
        <input name="q" defaultValue={q} placeholder={t.wh.searchPh} className={`${inputCls} pl-9`} aria-label={t.common.search} />
      </form>
      {board.length ? <WarehouseBoard key={tab} rows={board} tab={tab} /> : <Empty>{t.wh.empty}</Empty>}
    </div>
  );
}
