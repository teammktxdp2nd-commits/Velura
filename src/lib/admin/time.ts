/** Date helpers pinned to Asia/Manila (UTC+8, no daylight saving). Safe on server and client. */
const OFFSET = 8 * 3600_000;

export function manilaDateStr(d: Date = new Date()) {
  return new Date(d.getTime() + OFFSET).toISOString().slice(0, 10);
}

/** Start of a Manila day (YYYY-MM-DD) as an absolute Date. */
export function manilaStart(dateStr: string) {
  return new Date(`${dateStr}T00:00:00+08:00`);
}

export function addDays(dateStr: string, n: number) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function isDateStr(s: unknown): s is string {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

export type RangePreset = "today" | "7d" | "30d" | "month" | "lastmonth" | "custom";

export type ResolvedRange = {
  preset: RangePreset;
  /** Inclusive Manila dates */
  from: string;
  to: string;
  start: Date;
  /** Exclusive end */
  end: Date;
  days: string[];
};

export function resolveRange(sp: { range?: string; from?: string; to?: string }, fallback: RangePreset = "7d"): ResolvedRange {
  const today = manilaDateStr();
  let preset = (sp.range as RangePreset) || (isDateStr(sp.from) ? "custom" : fallback);
  let from = today;
  let to = today;
  switch (preset) {
    case "today":
      break;
    case "7d":
      from = addDays(today, -6);
      break;
    case "30d":
      from = addDays(today, -29);
      break;
    case "month":
      from = today.slice(0, 8) + "01";
      break;
    case "lastmonth": {
      const firstThis = today.slice(0, 8) + "01";
      to = addDays(firstThis, -1);
      from = to.slice(0, 8) + "01";
      break;
    }
    case "custom":
      from = isDateStr(sp.from) ? sp.from : addDays(today, -6);
      to = isDateStr(sp.to) ? sp.to : today;
      if (to < from) [from, to] = [to, from];
      break;
    default:
      preset = "7d";
      from = addDays(today, -6);
  }
  const days: string[] = [];
  for (let d = from; d <= to && days.length < 400; d = addDays(d, 1)) days.push(d);
  return { preset, from, to, start: manilaStart(from), end: manilaStart(addDays(to, 1)), days };
}

/** "02/12" style short label for chart axes. */
export function shortDay(dateStr: string) {
  return `${dateStr.slice(8, 10)}/${dateStr.slice(5, 7)}`;
}

export function formatDate(d: Date | string | null | undefined) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-GB", { timeZone: "Asia/Manila", day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Value for <input type="datetime-local"> in Manila time. */
export function toManilaInput(d: Date | string | null | undefined) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  return new Date(date.getTime() + OFFSET).toISOString().slice(0, 16);
}

export function fromManilaInput(s: string | null | undefined): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) return null;
  const d = new Date(`${s.slice(0, 16)}:00+08:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}
