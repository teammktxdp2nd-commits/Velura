import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { formatDateTime, orderMoney } from "@/lib/format";
import { parseIds, warehouseOrders } from "@/lib/admin/warehouse";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { Empty } from "@/components/admin/ui";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return { title: (await getAdminT()).wh.printAll };
}

export default async function PrintPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireUser("warehouse");
  const sp = await searchParams;
  const t = await getAdminT();
  const ids = parseIds(sp.ids);
  const [rows, settings] = await Promise.all([ids.length ? warehouseOrders({ ids }) : warehouseOrders({ status: "confirmed" }), getSettings()]);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <div>
          <h1 className="text-xl font-semibold">{fmt(t.print.title, { n: rows.length })}</h1>
          <p className="text-sm text-mocha">{t.print.hint}</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/warehouse" className="btn-ghost px-4 py-2 text-sm">
            {t.print.back}
          </Link>
          <PrintButton label={t.common.print} />
        </div>
      </div>
      {!rows.length ? <Empty>{t.print.empty}</Empty> : null}
      <div className="space-y-4 print:space-y-0">
        {rows.map((o) => (
          <article key={o.id} className="break-inside-avoid rounded-xl border border-line bg-white p-5 text-[13px] leading-relaxed text-black print:mb-3 print:rounded-none print:border-x-0 print:border-b-2 print:border-t-0 print:border-dashed print:border-black print:p-0 print:pb-3">
            <header className="flex items-start justify-between gap-4 border-b border-black/20 pb-2">
              <div>
                <div className="text-lg font-bold tracking-wide">{o.code}</div>
                <div className="text-xs">{formatDateTime(o.createdAt)}</div>
              </div>
              <div className="text-right">
                <div className="text-xs uppercase tracking-wider">{o.codAmount ? t.print.cod : fmt(t.print.paymentPaid, { m: t.payment[o.paymentMethod] ?? o.paymentMethod, paid: o.paid ? t.print.paidSuffix : "" })}</div>
                <div className="text-xl font-bold">{orderMoney(o.codAmount, o.code)}</div>
              </div>
            </header>
            {o.discreetPackaging ? (
              <div className="mt-2 inline-block border-2 border-black px-2 py-0.5 text-xs font-bold uppercase">{t.print.discreet}</div>
            ) : null}
            <div className="mt-2 grid gap-1 sm:grid-cols-[6rem_1fr] print:grid-cols-[6rem_1fr]">
              <div className="font-semibold">{t.print.recipient}</div>
              <div>
                {o.name} · <b>{o.phone}</b>
              </div>
              <div className="font-semibold">{t.print.address}</div>
              <div>{o.fullAddress}</div>
            </div>
            <table className="mt-2 w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-black/40 text-xs">
                  <th className="py-1 pr-2">{t.print.sku}</th>
                  <th className="py-1 pr-2">{t.print.product}</th>
                  <th className="py-1 pr-2">{t.print.color}</th>
                  <th className="py-1 pr-2">{t.print.size}</th>
                  <th className="py-1 text-right">{t.print.qty}</th>
                </tr>
              </thead>
              <tbody>
                {o.lines.map((l) => (
                  <tr key={l.id} className="border-b border-black/10">
                    <td className="py-1 pr-2 font-mono text-xs">{l.sku}</td>
                    <td className="py-1 pr-2">
                      {l.productCode} {l.productName}
                    </td>
                    <td className="py-1 pr-2">{l.colorName}</td>
                    <td className="py-1 pr-2 font-semibold">{l.size}</td>
                    <td className="py-1 text-right font-bold">{l.qty}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} className="pt-1 text-right text-xs">
                    {t.print.totalPieces}
                  </td>
                  <td className="pt-1 text-right font-bold">{o.lines.reduce((s, l) => s + l.qty, 0)}</td>
                </tr>
              </tfoot>
            </table>
            {o.gifts.length ? <p className="mt-2">{fmt(t.print.gift, { v: o.gifts.join(", ") })}</p> : null}
            {o.customerNote ? <p className="mt-1">{fmt(t.print.customerNote, { v: o.customerNote })}</p> : null}
            {o.saleNote ? <p className="mt-1">{fmt(t.print.saleNote, { v: o.saleNote })}</p> : null}
            <footer className="mt-2 text-[11px] text-black/60">
              {settings.storeName} · {settings.hotlines.join(" / ")}
            </footer>
          </article>
        ))}
      </div>
    </div>
  );
}
