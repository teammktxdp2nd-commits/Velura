import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { formatDateTime, peso } from "@/lib/format";
import { toManilaInput } from "@/lib/admin/time";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { Empty, PageHeader, Section } from "@/components/admin/ui";
import { CouponForm, CouponRowActions, type CouponInput } from "./CouponForm";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return { title: (await getAdminT()).nav.coupons };
}

export default async function CouponsPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  await requireUser("coupons");
  const t = await getAdminT();
  const { edit } = await searchParams;
  const rows = await db.select().from(schema.coupons).orderBy(desc(schema.coupons.createdAt));
  const editing = rows.find((r) => String(r.id) === edit);
  const initial: CouponInput = editing
    ? {
        id: editing.id,
        code: editing.code,
        type: editing.type,
        value: editing.value,
        minSubtotal: editing.minSubtotal,
        maxDiscount: editing.maxDiscount,
        usageLimit: editing.usageLimit,
        used: editing.used,
        startsAt: toManilaInput(editing.startsAt),
        endsAt: toManilaInput(editing.endsAt),
        active: editing.active,
      }
    : { code: "", type: "percent", value: 10, minSubtotal: 0, maxDiscount: 0, usageLimit: 0, used: 0, startsAt: "", endsAt: "", active: true };

  const valueText = (c: (typeof rows)[number]) =>
    c.type === "percent" ? `${c.value}%${c.maxDiscount ? ` (${fmt(t.coupons.maxOf, { v: peso(c.maxDiscount) })})` : ""}` : c.type === "fixed" ? peso(c.value) : t.couponTypes.freeship;

  return (
    <div className="grid gap-4 xl:grid-cols-[1fr_420px]">
      <div className="min-w-0">
        <PageHeader title={t.coupons.title} />
        {!rows.length ? (
          <Empty>{t.coupons.empty}</Empty>
        ) : (
          <ul className="card divide-y divide-line">
            {rows.map((c) => (
              <li key={c.id} className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${editing?.id === c.id ? "bg-sand/50" : ""}`}>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold tracking-wide">{c.code}</span>
                    {(() => {
                      const now = new Date();
                      const [label, cls] = !c.active
                        ? [t.coupons.stOff, "bg-line text-mocha"]
                        : c.startsAt && c.startsAt > now
                          ? [t.coupons.stNotStarted, "bg-amber-100 text-amber-800"]
                          : c.endsAt && c.endsAt < now
                            ? [t.coupons.stExpired, "bg-red-100 text-red-700"]
                            : c.usageLimit > 0 && c.used >= c.usageLimit
                              ? [t.coupons.stUsedUp, "bg-red-100 text-red-700"]
                              : [t.coupons.stLive, "bg-emerald-100 text-emerald-800"];
                      return <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${cls}`}>{label}</span>;
                    })()}
                  </div>
                  <div className="text-xs text-mocha">
                    {t.couponTypes[c.type] ?? c.type} · <b className="text-espresso">{valueText(c)}</b>
                    {c.minSubtotal ? ` · ${fmt(t.coupons.minOf, { v: peso(c.minSubtotal) })}` : ""}
                  </div>
                  <div className="text-xs text-mocha">
                    {t.coupons.colUsage}: {c.used}/{c.usageLimit || "∞"} · {t.coupons.colTime}:{" "}
                    {c.startsAt || c.endsAt ? `${formatDateTime(c.startsAt) || "…"} → ${formatDateTime(c.endsAt) || "…"}` : t.coupons.always}
                  </div>
                </div>
                <CouponRowActions id={c.id} code={c.code} active={c.active} />
              </li>
            ))}
          </ul>
        )}
      </div>
      <Section title={editing ? fmt(t.coupons.editTitle, { code: editing.code }) : t.coupons.new} className="h-fit xl:sticky xl:top-6">
        <CouponForm key={editing?.id ?? "new"} initial={initial} />
      </Section>
    </div>
  );
}
