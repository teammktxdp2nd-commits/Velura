import Link from "next/link";
import { Activity, Eye, MousePointerClick, ShoppingBag, TrendingUp, RotateCcw, ArrowDown } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getStoreReport } from "@/lib/analytics/report";
import { resolveRange, shortDay } from "@/lib/admin/time";
import { getAdminLang } from "@/lib/admin/i18n-server";

export const metadata = { title: "Store analytics" };
const fraction = (n: number, d: number) => d ? `${(n / d * 100).toFixed(1)}%` : "—";

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireUser("analytics");
  const [params, language] = await Promise.all([searchParams, getAdminLang()]);
  const range = resolveRange({ range: ["today", "7d", "30d"].includes(params.range ?? "") ? params.range : "7d" });
  const { summary: s, days, sources, pages } = await getStoreReport(range);
  const tr = (vi: string, en: string) => language === "vi" ? vi : en;
  const number = new Intl.NumberFormat(language === "vi" ? "vi-VN" : "en-PH");
  const cards = [
    { title: tr("Phiên truy cập", "Sessions"), value: number.format(s.visits), text: `${number.format(s.views)} ${tr("lượt xem trang", "page views")}`, icon: Eye },
    { title: tr("Lượt bấm mua", "Shopping CTA clicks"), value: number.format(s.clicks), text: `${fraction(s.clicked, s.visits)} ${tr("phiên có bấm", "of sessions clicked")}`, icon: MousePointerClick },
    { title: tr("Đơn từ website", "Website orders"), value: number.format(s.purchases), text: `${number.format(s.checkout)} ${tr("phiên vào thanh toán", "checkout sessions")}`, icon: ShoppingBag },
    { title: tr("Tỷ lệ chuyển đổi", "Conversion rate"), value: fraction(s.converted, s.visits), text: tr("Phiên có đặt đơn / phiên truy cập", "Sessions with an order / all sessions"), icon: TrendingUp },
    { title: tr("Tỷ lệ hoàn hàng", "Return rate"), value: fraction(s.returned, s.delivered + s.returned), text: `${s.returned} / ${s.delivered + s.returned} ${tr("đơn đã giao hoặc hoàn", "delivered or returned orders")}`, icon: RotateCcw },
  ];
  const funnel = [
    [tr("Truy cập website", "Website visit"), s.visits],
    [tr("Xem sản phẩm", "Product view"), s.product],
    [tr("Thêm vào giỏ", "Add to cart"), s.cart],
    [tr("Vào thanh toán", "Checkout"), s.checkout],
    [tr("Đặt đơn thành công", "Order placed"), s.converted],
  ] as const;
  const byDay = new Map(days.map((d) => [d.day, d]));
  const max = Math.max(1, ...days.map((d) => d.visits));
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow text-sale">Velura Commerce</p>
          <h1 className="h-display mt-1 text-4xl">{tr("Thống kê website", "Store analytics")}</h1>
          <p className="mt-2 text-sm text-mocha">{tr("Từ lượt truy cập đến đơn hàng · Giờ Philippines (UTC+8)", "From first visit to order · Philippines time (UTC+8)")}</p>
        </div>
        <nav className="flex rounded-full border border-line bg-white p-1" aria-label={tr("Khoảng thời gian", "Time period")}>
          {[["today", tr("Hôm nay", "Today")], ["7d", tr("7 ngày", "7 days")], ["30d", tr("30 ngày", "30 days")]].map(([value, label]) => (
            <Link key={value} href={`?range=${value}`} aria-current={range.preset === value ? "true" : undefined} className={`rounded-full px-3 py-2 text-xs font-semibold ${range.preset === value ? "bg-espresso text-white" : "hover:bg-sand"}`}>{label}</Link>
          ))}
        </nav>
      </header>
      {!s.visits && <p className="rounded-xl border border-line bg-white px-4 py-3 text-sm text-cocoa">{tr("Báo cáo sẽ cập nhật khi website ghi nhận phiên truy cập trong khoảng thời gian này.", "Analytics will appear once the storefront receives visits in this period.")}</p>}
      <section className="grid gap-3 min-[430px]:grid-cols-2 lg:grid-cols-5">
        {cards.map(({ title, value, text, icon: Icon }) => (
          <article key={title} className="rounded-2xl border border-line bg-white p-4">
            <Icon className="mb-3 size-5 text-sale" aria-hidden />
            <h2 className="text-xs font-semibold text-cocoa">{title}</h2>
            <p className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">{value}</p>
            <p className="mt-2 text-xs leading-relaxed text-mocha">{text}</p>
          </article>
        ))}
      </section>
      <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
        <section className="min-w-0 rounded-2xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Activity className="size-4 text-sale" aria-hidden />{tr("Phiên theo ngày", "Daily sessions")}</h2>
          <div className="mt-5 overflow-x-auto">
            <div className="flex h-44 items-end gap-2" style={{ minWidth: range.days.length * 32 }}>
              {range.days.map((day) => {
                const row = byDay.get(day);
                const count = row?.visits ?? 0;
                return <div key={day} className="flex h-full min-w-7 flex-1 flex-col justify-end gap-2" title={`${day}: ${count} ${tr("phiên", "sessions")}, ${row?.purchases ?? 0} ${tr("đơn", "orders")}`}>
                  <div className="mx-auto w-3/4 rounded-t-md bg-[#b27261]" style={{ height: `${count ? Math.max(3, count / max * 76) : 1}%` }} />
                  <span className="text-center text-[10px] text-mocha">{shortDay(day)}</span>
                </div>;
              })}
            </div>
          </div>
        </section>
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="flex items-center gap-2 text-sm font-semibold"><ArrowDown className="size-4 text-sale" aria-hidden />{tr("Hành trình mua hàng", "Shopping journey")}</h2>
          <ol className="mt-4 space-y-3">
            {funnel.map(([label, count]) => <li key={label}>
              <div className="mb-1 flex justify-between gap-2 text-xs"><span>{label}</span><span className="tabular-nums font-semibold">{number.format(count)}</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-sand"><div className="h-full rounded-full bg-[#855248]" style={{ width: `${(s.visits ? count / s.visits : 0) * 100}%` }} /></div>
            </li>)}
          </ol>
        </section>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <section className="min-w-0 rounded-2xl border border-line bg-white p-5">
          <h2 className="mb-4 text-sm font-semibold">{tr("Nguồn truy cập và chiến dịch UTM", "Traffic sources and UTM campaigns")}</h2>
          <div className="overflow-x-auto"><table className="w-full min-w-[32rem] text-left text-xs">
            <thead className="border-b border-line text-mocha"><tr>
              {[tr("Nguồn", "Source"), tr("Chiến dịch", "Campaign"), tr("Phiên", "Sessions"), tr("Tỷ lệ bấm", "Click rate"), tr("Đơn", "Orders"), tr("Chuyển đổi", "Conversion")].map((h) => <th key={h} className="p-2">{h}</th>)}
            </tr></thead>
            <tbody>{sources.map((row) => <tr className="border-b border-line/60" key={`${row.source}\u0000${row.campaign}`}>
              <th scope="row" className="p-2 font-semibold">{row.source || "Direct"}</th><td className="max-w-48 break-words p-2">{row.campaign || "—"}</td><td className="p-2">{row.visits}</td><td className="p-2">{fraction(row.clicked, row.visits)}</td><td className="p-2">{row.purchases}</td><td className="p-2">{fraction(row.converted, row.visits)}</td>
            </tr>)}</tbody>
          </table></div>
          {!sources.length && <p className="p-2 text-xs text-mocha">—</p>}
        </section>
        <section className="rounded-2xl border border-line bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold">{tr("Trang được xem nhiều", "Top pages")}</h2>
          <ul className="divide-y divide-line">{pages.map(({ path, views }) => <li key={path} className="flex justify-between gap-3 py-2 text-xs"><span className="break-all">{path}</span><span className="tabular-nums font-semibold">{views}</span></li>)}</ul>
          {!pages.length && <p className="text-xs text-mocha">—</p>}
        </section>
      </div>
    </div>
  );
}

