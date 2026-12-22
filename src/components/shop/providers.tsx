"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DICTS, fmt, pick, type Dict, type Lang } from "@/lib/i18n/dict";
import type { PublicSettings } from "@/lib/public-settings";
import type { CartLine } from "@/lib/cart-types";
import { setLanguage } from "@/app/actions/shop";
import { peso } from "@/lib/format";

type ShopCtx = {
  lang: Lang;
  t: Dict;
  settings: PublicSettings;
  switchLang: (l: Lang) => void;
  money: (n: number) => string;
  f: typeof fmt;
  pick: (x: { en: string; tl: string } | null | undefined) => string;
};

const Ctx = createContext<ShopCtx | null>(null);

export function useShop() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useShop outside provider");
  return c;
}

const CART_KEY = "velura_cart_v1";

type CartCtx = {
  lines: CartLine[];
  ready: boolean;
  count: number;
  open: boolean;
  setOpen: (v: boolean) => void;
  add: (line: Omit<CartLine, "key">) => void;
  update: (key: string, patch: Partial<CartLine>) => void;
  remove: (key: string) => void;
  clear: () => void;
  coupon: string;
  setCoupon: (c: string) => void;
};

const CartContext = createContext<CartCtx | null>(null);

export function useCart() {
  const c = useContext(CartContext);
  if (!c) throw new Error("useCart outside provider");
  return c;
}

export function ShopProviders({
  lang,
  settings,
  children,
}: {
  lang: Lang;
  settings: PublicSettings;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const switchLang = useCallback(
    async (l: Lang) => {
      await setLanguage(l);
      if (lang === "ms" || l === "ms") window.location.reload();
      else router.refresh();
    },
    [lang, router],
  );
  const shop = useMemo<ShopCtx>(
    () => ({
      lang,
      t: DICTS[lang],
      settings,
      switchLang,
      money: (n: number) => peso(n, settings.currencySymbol),
      f: fmt,
      pick: (x) => pick(x, lang),
    }),
    [lang, settings, switchLang],
  );

  // Cart state persisted in localStorage
  const [lines, setLines] = useState<CartLine[]>([]);
  const [coupon, setCouponState] = useState("");
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CART_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (Array.isArray(parsed.lines)) setLines(parsed.lines);
        if (typeof parsed.coupon === "string") setCouponState(parsed.coupon);
      }
    } catch {}
    // Ad links like /?coupon=VELURA10 put the code in the cart (checked again at checkout)
    const fromUrl = new URLSearchParams(window.location.search).get("coupon");
    if (fromUrl && /^[A-Za-z0-9_-]{2,40}$/.test(fromUrl)) setCouponState(fromUrl.toUpperCase());
    loaded.current = true;
    setReady(true);
  }, []);

  useEffect(() => {
    // Only write after the saved cart has been read and rendered (avoids wiping it on first mount)
    if (!ready || !loaded.current) return;
    localStorage.setItem(CART_KEY, JSON.stringify({ lines, coupon }));
  }, [lines, coupon, ready]);

  const cart = useMemo<CartCtx>(
    () => ({
      lines,
      ready,
      count: lines.reduce((s, l) => s + l.count * l.variantIds.length, 0),
      open,
      setOpen,
      add: (line) =>
        setLines((prev) => {
          const same = prev.find(
            (p) =>
              p.productId === line.productId &&
              p.offerId === line.offerId &&
              p.variantIds.join(",") === line.variantIds.join(","),
          );
          if (same) return prev.map((p) => (p === same ? { ...p, count: Math.min(20, p.count + line.count) } : p));
          return [...prev, { ...line, key: Math.random().toString(36).slice(2, 10) }];
        }),
      update: (key, patch) => setLines((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p))),
      remove: (key) => setLines((prev) => prev.filter((p) => p.key !== key)),
      clear: () => {
        setLines([]);
        setCouponState("");
      },
      coupon,
      setCoupon: setCouponState,
    }),
    [lines, ready, open, coupon],
  );

  return (
    <Ctx.Provider value={shop}>
      <CartContext.Provider value={cart}>{children}</CartContext.Provider>
    </Ctx.Provider>
  );
}
