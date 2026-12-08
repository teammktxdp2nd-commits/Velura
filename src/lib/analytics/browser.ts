import type { CtaTarget, StoreEvent } from "./types";
import { SESSION_SECONDS, VISIT_ID } from "./types";

const KEY = "velura_store_visit_v1";
type Visit = { id: string; touched: number; source: string; medium: string; campaign: string };
let memory: Visit | undefined;
const clean = (value: string | null) => (value ?? "").replace(/[^\p{L}\p{N} ._+()/-]/gu, "").trim().slice(0, 80);

export function getStoreVisit(): Visit | undefined {
  if (typeof window === "undefined" || !window.crypto?.randomUUID) return;
  const now = Date.now();
  let visit = memory;
  try {
    const stored = window.localStorage.getItem(KEY);
    if (stored) visit = JSON.parse(stored) as Visit;
  } catch {}
  if (!visit || !VISIT_ID.test(visit.id) || !Number.isFinite(visit.touched) || now - visit.touched >= SESSION_SECONDS * 1000) {
    const query = new URLSearchParams(window.location.search);
    let referrer = "";
    try {
      const ref = new URL(document.referrer);
      if (ref.origin !== window.location.origin) referrer = ref.hostname;
    } catch {}
    visit = {
      id: window.crypto.randomUUID(), touched: now,
      source: clean(query.get("utm_source")) || clean(referrer) || "Direct",
      medium: clean(query.get("utm_medium")),
      campaign: clean(query.get("utm_campaign")),
    };
  }
  visit.touched = now;
  memory = visit;
  try { window.localStorage.setItem(KEY, JSON.stringify(visit)); } catch {}
  return visit;
}

export function sendStoreEvent(kind: StoreEvent, target?: CtaTarget) {
  const path = window.location.pathname;
  if (!/^\/(?:shop|checkout|about|size-guide|track|(?:products|policy)\/[a-z0-9-]+)?$/.test(path)) return;
  const visit = getStoreVisit();
  if (!visit) return;
  const body = JSON.stringify({
    id: window.crypto.randomUUID(), sessionId: visit.id, source: visit.source,
    medium: visit.medium, campaign: visit.campaign, device: window.innerWidth < 768 ? "mobile" : "desktop",
    kind, path, target,
  });
  if (navigator.sendBeacon?.("/api/store-analytics", new Blob([body], { type: "application/json" }))) return;
  void fetch("/api/store-analytics", { method: "POST", body, keepalive: true, headers: { "Content-Type": "application/json" } }).catch(() => {});
}

