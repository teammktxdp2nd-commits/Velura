import Link from "next/link";
import { redirect } from "next/navigation";
import { can, requireUser, ROLE_ACCESS } from "@/lib/auth";
import { getDashboard } from "@/lib/admin/dashboard";
import { colorNameMap } from "@/lib/admin/orders";
import { resolveRange } from "@/lib/admin/time";
import { STATUS_BAR } from "@/lib/admin/labels";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { peso } from "@/lib/format";
import { DailyChart, HBars } from "@/components/admin/charts";
import { PageHeader, Section, inputCls } from "@/components/admin/ui";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getAdminT()).nav.dashboard };
}

const PRESETS = ["today", "7d", "30d", "month", "lastmonth"] as const;

const SECTION_HOME: Record<string, string> = {
  orders: "/admin/orders",
  warehouse: "/admin/warehouse",
  products: "/admin/products",
  customers: "/admin/customers",
  reviews: "/admin/reviews",
};

const pctStr = (v: number | null) => (v === null ? "–" : `${(v * 100).toFixed(1)}%`);

export default async function DashboardPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireUser();
  const sp = await searchParams;
  if (!can(user, "dashboard")) {
    const first = ROLE_ACCESS[user.role].find((s) => SECTION_HOME[s]);
    redirect(first ? SECTION_HOME[first] : "/admin/account");
  }
  const t = await getAdminT();
  const range = resolveRange(sp);
  const [d, colors] = await Promise.all([getDashboard(range, user, t), colorNameMap()]);
  const n = (v: number) => v.toLocaleString(t.locale);
  const k = d.kpi;

  const tiles: { label: string; value: string; hint?: string; tone?: string }[] = [
    { label: t.dash.kOrders, value: n(k.orders), hint: fmt(t.dash.kOrdersHint, { n: k.pending }) },
    { label: t.dash.kRevenue, value: peso(k.revenue), hint: t.dash.kRevenueHint },
    { label: t.dash.kDelivered, value: peso(k.deliveredRevenue) },
    { label: t.dash.kAov, value: peso(k.aov) },
    { label: t.dash.kConfirm, value: pctStr(k.confirmRate), hint: t.dash.kConfirmHint, tone: "text-sage" },
    { label: t.dash.kReturn, value: pctStr(k.returnRate), hint: t.dash.kReturnHint, tone: "text-sale" },
    { label: t.dash.kCancel, value: pctStr(k.cancelRate) },
    { label: t.dash.kDrafts, value: n(k.drafts), hint: t.dash.kDraftsHint },
    { label: t.dash.kNewCustomers, value: n(k.newCustomers) },
  ];

  return (
    <div>
      <PageHeader title={t.dash.title} description={fmt(t.dash.rangeDesc, { from: range.from.split("-").reverse().join("/"), to: range.to.split("-").reverse().join("/") })} />
      {sp.denied ? (
        <p className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm text-sale">{t.dash.denied}</p>
      ) : null}

      <div className="mb-5 flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => (
          <Link key={p} href={`/admin?range=${p}`} className={`chip px-3 py-1 text-xs ${range.preset === p ? "chip-active" : ""}`}>
            {t.dash.ranges[p]}
          </Link>
        ))}
        <form className="flex flex-wrap items-center gap-2" action="/admin">
          <input type="hidden" name="range" value="custom" />
          <input type="date" name="from" defaultValue={range.from} className={`${inputCls} w-auto`} aria-label={t.common.from} />
          <span className="text-mocha">–</span>
          <input type="date" name="to" defaultValue={range.to} className={`${inputCls} w-auto`} aria-label={t.common.to} />
          <button className={`chip px-3 py-1 text-xs ${range.preset === "custom" ? "chip-active" : ""}`}>{t.common.view}</button>
        </form>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="card p-4">
            <div className="text-xs font-medium text-mocha">{t.label}</div>
            <div className={`mt-1 text-xl font-semibold tabular-nums sm:text-2xl ${t.tone ?? "text-espresso"}`}>{t.value}</div>
            {t.hint ? <div className="mt-0.5 text-[11px] text-mocha/80">{t.hint}</div> : null}
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <Section title={t.dash.chartDaily} className="xl:col-span-2">
          <DailyChart data={d.byDay} t={t} />
        </Section>
        <Section title={t.dash.byStatus}>
          <HBars rows={d.byStatus.map((s) => ({ label: t.status[s.status], value: s.n, color: STATUS_BAR[s.status] }))} />
        </Section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Section title={t.dash.topProducts}>
          <Table
            noData={t.common.noData}
            head={[t.dash.product, t.dash.qty, t.dash.revenue]}
            rows={d.topProducts.map((p) => [
              <span key="n">
                <b>{p.code}</b> <span className="text-mocha">{p.name}</span>
              </span>,
              p.qty,
              peso(p.revenue),
            ])}
          />
        </Section>
        <Section title={t.dash.bySizeColor}>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-mocha">{t.dash.size}</div>
              {d.bySize.length ? <HBars rows={d.bySize.map((s) => ({ label: s.label, value: s.qty }))} /> : <NoData text={t.common.noData} />}
            </div>
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-mocha">{t.dash.color}</div>
              {d.byColor.length ? <HBars rows={d.byColor.map((s) => ({ label: colors.get(s.label) ?? s.label, value: s.qty, color: "#8a7262" }))} /> : <NoData text={t.common.noData} />}
            </div>
          </div>
        </Section>
        <Section title={t.dash.bySale}>
          <Table
            noData={t.common.noData}
            head={[t.dash.staff, t.dash.assigned, t.dash.confirmed, t.dash.confirmRate, t.dash.returned, t.dash.revenue]}
            rows={d.bySale.map((s) => [s.name, s.assigned, s.confirmed, pctStr(s.confirmRate), s.returned, peso(s.revenue)])}
          />
        </Section>
        <Section title={t.dash.bySource}>
          <Table noData={t.common.noData} head={[t.dash.source, t.dash.orders, t.dash.confirmed, t.dash.revenue]} rows={d.bySource.map((s) => [s.source, s.orders, s.sold, peso(s.revenue)])} />
        </Section>
        <Section title={t.dash.byProvince} className="lg:col-span-2">
          <Table
            noData={t.common.noData}
            head={[t.dash.provinceCol, t.dash.orders, t.dash.delivered, t.dash.returned, t.dash.returnRate, t.dash.revenue]}
            rows={d.byProvince.map((p) => [p.province, p.orders, p.delivered, p.returned, pctStr(p.returnRate), peso(p.revenue)])}
          />
        </Section>
      </div>
    </div>
  );
}

function NoData({ text }: { text: string }) {
  return <p className="text-sm text-mocha">{text}</p>;
}

function Table({ head, rows, noData }: { head: string[]; rows: React.ReactNode[][]; noData: string }) {
  if (!rows.length) return <NoData text={noData} />;
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="w-full min-w-[360px] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-mocha">
            {head.map((h, i) => (
              <th key={h} className={`px-1 py-2 font-medium ${i > 0 ? "text-right" : ""}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-line/60 last:border-0">
              {r.map((c, j) => (
                <td key={j} className={`px-1 py-2 ${j > 0 ? "text-right tabular-nums" : ""}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
