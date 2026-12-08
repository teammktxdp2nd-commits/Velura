import type { OrderStatus } from "@/db/schema";
import type { AdminDict } from "@/lib/admin/i18n";
import { STATUS_COLORS } from "@/lib/admin/labels";

export function StatusBadge({ status, t }: { status: OrderStatus; t: AdminDict }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_COLORS[status]}`}>
      {t.status[status] ?? status}
    </span>
  );
}

const FLAG_STYLE: Record<string, string> = {
  duplicate: "bg-amber-100 text-amber-900",
  blacklist: "bg-rose-600 text-white",
  high_return: "bg-rose-100 text-rose-800",
  returning_customer: "bg-emerald-100 text-emerald-800",
};

export function FlagBadges({ flags, t }: { flags: string[]; t: AdminDict }) {
  if (!flags?.length) return null;
  return (
    <span className="inline-flex flex-wrap gap-1">
      {flags.map((f) => (
        <span key={f} className={`rounded px-1.5 py-0.5 text-[11px] font-medium ${FLAG_STYLE[f] ?? "bg-sand text-cocoa"}`}>
          {t.flags[f] ?? f}
        </span>
      ))}
    </span>
  );
}

export function carrierLabel(c: string, t: AdminDict) {
  return c === "Other" || c === "Khác" ? t.carrierOther : c;
}

export function PageHeader({ title, description, children }: { title: string; description?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-xl font-semibold text-espresso sm:text-2xl">{title}</h1>
        {description ? <p className="mt-1 text-sm text-mocha">{description}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
    </div>
  );
}

export function Section({ title, children, className, actions }: { title?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={`card p-4 sm:p-5 ${className ?? ""}`}>
      {title || actions ? (
        <div className="mb-3 flex items-center justify-between gap-2">
          {title ? <h2 className="text-base font-semibold text-espresso">{title}</h2> : <span />}
          {actions}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line bg-white/60 px-4 py-10 text-center text-sm text-mocha">{children}</div>;
}

/** Plain <img> for admin thumbnails (any URL, no optimizer config needed). */
export function Thumb({ src, alt = "", className = "size-12" }: { src?: string | null; alt?: string; className?: string }) {
  if (!src) return <span className={`inline-block rounded-lg bg-sand ${className}`} aria-hidden />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={`rounded-lg border border-line object-cover ${className}`} loading="lazy" />;
}

export const inputCls = "input px-3 py-2 text-sm";
export const selectCls = "input px-3 py-2 text-sm pr-8";
export const btnSm = "btn-primary px-3.5 py-2 text-xs";
export const btnOutlineSm = "btn-outline px-3.5 py-2 text-xs";
export const btnGhostSm = "btn-ghost px-3 py-2 text-xs";
