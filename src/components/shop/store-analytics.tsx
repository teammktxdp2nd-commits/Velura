"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { sendStoreEvent } from "@/lib/analytics/browser";
import { CTA_TARGETS, type CtaTarget } from "@/lib/analytics/types";

export function StoreAnalytics() {
  const pathname = usePathname();
  const previousPath = useRef("");
  useEffect(() => {
    if (pathname === previousPath.current) return;
    previousPath.current = pathname;
    sendStoreEvent("page_view");
  }, [pathname]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || !(event.target instanceof Element)) return;
      const link = event.target.closest<HTMLElement>("[data-store-cta]");
      const target = link?.dataset.storeCta as CtaTarget | undefined;
      if (target && CTA_TARGETS.includes(target)) sendStoreEvent("cta_click", target);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}

