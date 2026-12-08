"use client";

import Script from "next/script";
import { useEffect } from "react";
import { MessageCircle } from "lucide-react";
import { useShop } from "./providers";

const UTM_KEY = "velura_utm";

/** Remembers where the visitor came from (UTM / referrer) for 30 days, for order source stats. */
export function UtmCapture() {
  useEffect(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      const source = p.get("utm_source") || (p.get("fbclid") ? "facebook" : p.get("ttclid") ? "tiktok" : p.get("gclid") ? "google" : "");
      if (source || !localStorage.getItem(UTM_KEY)) {
        const ref = document.referrer && !document.referrer.includes(window.location.host) ? document.referrer : "";
        const data = {
          source: source || (ref ? new URL(ref).hostname.replace(/^www\./, "") : ""),
          medium: p.get("utm_medium") || "",
          campaign: p.get("utm_campaign") || "",
          referrer: ref.slice(0, 300),
          at: Date.now(),
        };
        if (data.source || !localStorage.getItem(UTM_KEY)) localStorage.setItem(UTM_KEY, JSON.stringify(data));
      }
    } catch {}
  }, []);
  return null;
}

export function readUtm() {
  try {
    const d = JSON.parse(localStorage.getItem(UTM_KEY) || "null");
    if (!d || Date.now() - d.at > 30 * 86400_000) return undefined;
    return { source: d.source || "", medium: d.medium || "", campaign: d.campaign || "", referrer: d.referrer || "" };
  } catch {
    return undefined;
  }
}

type W = Window & {
  fbq?: (...a: unknown[]) => void;
  ttq?: { track: (...a: unknown[]) => void };
  gtag?: (...a: unknown[]) => void;
};

/** Send a standard e-commerce event to every configured ad pixel. */
import { sendStoreEvent } from "@/lib/analytics/browser";

export function track(event: "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase", data: { value?: number; ids?: string[]; orderId?: string } = {}) {
  if (event === "AddToCart") sendStoreEvent("add_to_cart");
  if (event === "InitiateCheckout") sendStoreEvent("checkout_start");
  const w = window as W;
  const payload = { value: data.value, currency: "PHP", content_ids: data.ids, content_type: "product" };
  try {
    w.fbq?.("track", event, payload, data.orderId ? { eventID: data.orderId } : undefined);
  } catch {}
  try {
    const tt = { ViewContent: "ViewContent", AddToCart: "AddToCart", InitiateCheckout: "InitiateCheckout", Purchase: "CompletePayment" }[event];
    w.ttq?.track(tt, { value: data.value, currency: "PHP", content_type: "product", contents: data.ids?.map((id) => ({ content_id: id })) });
  } catch {}
  try {
    const ga = { ViewContent: "view_item", AddToCart: "add_to_cart", InitiateCheckout: "begin_checkout", Purchase: "purchase" }[event];
    w.gtag?.("event", ga, { value: data.value, currency: "PHP", transaction_id: data.orderId });
  } catch {}
}

export function Pixels() {
  const { settings } = useShop();
  const { facebook, tiktok, ga4 } = settings.pixels;
  const safe = (s: string) => s.replace(/[^A-Za-z0-9_-]/g, "");
  return (
    <>
      {facebook && (
        <Script id="fb-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${safe(facebook)}');fbq('track','PageView');`}
        </Script>
      )}
      {tiktok && (
        <Script id="tt-pixel" strategy="afterInteractive">
          {`!function(w,d,t){w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var i="https://analytics.tiktok.com/i18n/pixel/events.js";ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=i,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};var o=document.createElement("script");o.type="text/javascript",o.async=!0,o.src=i+"?sdkid="+e+"&lib="+t;var a=document.getElementsByTagName("script")[0];a.parentNode.insertBefore(o,a)};ttq.load('${safe(tiktok)}');ttq.page();}(window,document,'ttq');`}
        </Script>
      )}
      {ga4 && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${safe(ga4)}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config','${safe(ga4)}');`}
          </Script>
        </>
      )}
    </>
  );
}

export function FloatingContact() {
  const { settings, t } = useShop();
  const href = settings.messengerUrl || settings.whatsappUrl || settings.viberUrl;
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.order.messageUs}
      className="fixed bottom-24 right-4 z-30 grid size-12 place-items-center rounded-full bg-espresso text-cream shadow-[var(--shadow-lift)] transition hover:scale-105 lg:bottom-6"
    >
      <MessageCircle className="size-6" strokeWidth={1.6} />
    </a>
  );
}
