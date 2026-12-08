"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { track } from "./tracking";
import { useShop } from "./providers";
import { trackOrder } from "@/app/actions/shop";

/** Fires the Purchase pixel event once, right after checkout. */
export function PurchaseEvent({ code, total, ids }: { code: string; total: number; ids: string[] }) {
  useEffect(() => {
    const k = `velura_tracked_${code}`;
    if (sessionStorage.getItem(k)) return;
    sessionStorage.setItem(k, "1");
    track("Purchase", { value: total, ids, orderId: code });
  }, [code, total, ids]);
  return null;
}

export function TrackForm({ initialCode = "" }: { initialCode?: string }) {
  const { t } = useShop();
  const router = useRouter();
  const [code, setCode] = useState(initialCode);
  const [phone, setPhone] = useState("");
  const [err, setErr] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="card mx-auto max-w-md space-y-4 p-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setErr(false);
        const r = await trackOrder(code, phone);
        setBusy(false);
        if (r) router.push(`/order/${r.code}`);
        else setErr(true);
      }}
    >
      <label className="block">
        <span className="label">{t.order.code}</span>
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} required className="input uppercase" placeholder="VL…" />
      </label>
      <label className="block">
        <span className="label">{t.checkout.phone}</span>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} required inputMode="tel" className="input" placeholder={t.checkout.phoneHint} />
      </label>
      {err && <p className="text-sm font-medium text-sale">{t.order.notFound}</p>}
      <button disabled={busy} className="btn-primary w-full">
        {busy && <Loader2 className="size-4 animate-spin" />} {t.order.trackButton}
      </button>
    </form>
  );
}
