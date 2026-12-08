"use client";

import { useEffect, useState } from "react";
import { quote as quoteAction } from "@/app/actions/shop";
import type { CartQuote } from "@/lib/cart-types";
import { useCart, useShop } from "./providers";

export function useQuote(enabled = true) {
  const { lines, coupon, ready } = useCart();
  const { lang } = useShop();
  const [result, setResult] = useState<{ key: string; quote: CartQuote | null } | null>(null);
  const key = JSON.stringify({ lines, coupon, lang });

  useEffect(() => {
    if (!enabled || !ready) return;
    let alive = true;
    quoteAction(lines, lang, coupon || null)
      .then((quote) => { if (alive) setResult({ key, quote }); })
      .catch(() => { if (alive) setResult({ key, quote: null }); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled, ready]);

  const current = result?.key === key ? result : null;
  return { quote: current?.quote ?? null, loading: enabled && ready && !current, failed: !!current && !current.quote };
}
