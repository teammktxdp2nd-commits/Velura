import { peso } from "@/lib/format";
import { shortDay } from "@/lib/admin/time";
import { fmt, type AdminDict } from "@/lib/admin/i18n";

/** Revenue bars per day with the order count drawn as a line; dependency-free SVG. */
export function DailyChart({ data, t }: { data: { day: string; orders: number; revenue: number }[]; t: AdminDict }) {
  const W = 720;
  const H = 220;
  const pad = { l: 8, r: 8, t: 16, b: 26 };
  const n = Math.max(1, data.length);
  const maxRev = Math.max(1, ...data.map((d) => d.revenue));
  const maxOrd = Math.max(1, ...data.map((d) => d.orders));
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const step = iw / n;
  const bw = Math.max(2, Math.min(36, step * 0.62));
  const labelEvery = Math.ceil(n / 12);
  const pts = data.map((d, i) => [pad.l + step * i + step / 2, pad.t + ih - (d.orders / maxOrd) * ih] as const);

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={t.dash.chartDailyAria}>
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <line key={g} x1={pad.l} x2={W - pad.r} y1={pad.t + ih - g * ih} y2={pad.t + ih - g * ih} stroke="#efe7dc" strokeWidth={1} />
        ))}
        {data.map((d, i) => {
          const h = (d.revenue / maxRev) * ih;
          const x = pad.l + step * i + (step - bw) / 2;
          return (
            <g key={d.day}>
              <rect x={x} y={pad.t + ih - h} width={bw} height={Math.max(h, d.revenue ? 1 : 0)} rx={3} fill="#c9b49e">
                <title>{`${shortDay(d.day)}: ${peso(d.revenue)} · ${fmt(t.dash.ordersUnit, { n: d.orders })}`}</title>
              </rect>
              {i % labelEvery === 0 ? (
                <text x={pad.l + step * i + step / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="#8a7262">
                  {shortDay(d.day)}
                </text>
              ) : null}
            </g>
          );
        })}
        {pts.length > 1 ? (
          <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#2e2521" strokeWidth={1.8} strokeLinejoin="round" />
        ) : null}
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={n > 40 ? 1.5 : 3} fill="#2e2521">
            <title>{`${shortDay(data[i].day)}: ${fmt(t.dash.ordersUnit, { n: data[i].orders })}`}</title>
          </circle>
        ))}
      </svg>
      <figcaption className="mt-2 flex flex-wrap gap-4 text-xs text-mocha">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block size-3 rounded-sm bg-[#c9b49e]" /> {fmt(t.dash.legendRevenue, { v: peso(Math.max(0, ...data.map((d) => d.revenue))) })}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-0.5 w-4 bg-espresso" /> {fmt(t.dash.legendOrders, { v: Math.max(0, ...data.map((d) => d.orders)) })}
        </span>
      </figcaption>
    </figure>
  );
}

/** Horizontal bars with label + value. */
export function HBars({ rows, format = (v) => String(v) }: { rows: { label: string; value: number; color?: string }[]; format?: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[7.5rem_1fr_auto] items-center gap-2 text-sm">
          <span className="truncate text-cocoa" title={r.label}>
            {r.label}
          </span>
          <span className="h-2.5 overflow-hidden rounded-full bg-sand">
            <span className="block h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: r.color ?? "#b49c85" }} />
          </span>
          <span className="min-w-10 text-right tabular-nums text-espresso">{format(r.value)}</span>
        </li>
      ))}
    </ul>
  );
}
