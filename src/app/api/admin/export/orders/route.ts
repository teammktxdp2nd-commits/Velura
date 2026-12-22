import type { NextRequest } from "next/server";
import { can, getSessionUser } from "@/lib/auth";
import { isMalaysiaOrder } from "@/lib/malaysia";
import { formatDateTime } from "@/lib/format";
import { colorNameMap, itemsSummary, listOrders, parseOrderFilters } from "@/lib/admin/orders";
import { parseIds } from "@/lib/admin/warehouse";
import { excelResponse, MONEY_FMT } from "@/lib/admin/excel";
import { getAdminT } from "@/lib/admin/i18n-server";

export const dynamic = "force-dynamic";

/** Orders by the current filters (or ?ids=1,2,3). One row per order. */
export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!can(user, "orders")) return new Response("Forbidden", { status: 403 });
  const t = await getAdminT();
  const sp = Object.fromEntries(req.nextUrl.searchParams);
  const f = parseOrderFilters(sp);
  const ids = parseIds(sp.ids);
  const [rows, colors] = await Promise.all([listOrders(f, user, { all: true, ids }), colorNameMap()]);
  const x = t.excel;
  return excelResponse(
    x.ordersSheet,
    [
      { header: x.code, key: "code", width: 16 },
      { header: x.createdAt, key: "createdAt", width: 18 },
      { header: x.status, key: "status", width: 16 },
      { header: x.customer, key: "name", width: 22 },
      { header: x.phone, key: "phone", width: 14 },
      { header: x.province, key: "province", width: 18 },
      { header: x.city, key: "city", width: 18 },
      { header: x.barangay, key: "barangay", width: 16 },
      { header: x.address, key: "address", width: 30 },
      { header: x.items, key: "items", width: 40 },
      { header: x.pieces, key: "pieces", width: 8 },
      { header: x.subtotal, key: "subtotal", width: 11, numFmt: f.market === "my" ? "0.00" : MONEY_FMT },
      { header: x.discount, key: "discount", width: 11, numFmt: MONEY_FMT },
      { header: x.shipping, key: "shippingFee", width: 10, numFmt: MONEY_FMT },
      { header: "Currency", key: "currency", width: 10 },
      { header: x.total, key: "total", width: 12, numFmt: MONEY_FMT },
      { header: x.payment, key: "payment", width: 14 },
      { header: x.paid, key: "paid", width: 8 },
      { header: x.sale, key: "sale", width: 16 },
      { header: x.calls, key: "calls", width: 8 },
      { header: x.flags, key: "flags", width: 22 },
      { header: x.customerNote, key: "customerNote", width: 26 },
      { header: x.saleNote, key: "saleNote", width: 26 },
      { header: x.carrier, key: "carrier", width: 14 },
      { header: x.tracking, key: "tracking", width: 18 },
      { header: x.source, key: "source", width: 14 },
      { header: x.campaign, key: "campaign", width: 18 },
      { header: x.cancelReason, key: "cancelReason", width: 22 },
    ],
    rows.map((o) => ({
      code: o.code,
      createdAt: formatDateTime(o.createdAt),
      status: t.status[o.status],
      name: o.name,
      phone: o.phone,
      province: o.province,
      city: o.city,
      barangay: o.barangay,
      address: o.address,
      items: itemsSummary(o.items, colors),
      pieces: o.items.reduce((s, i) => s + i.qty, 0),
      currency: isMalaysiaOrder(o.code) ? "MYR" : "PHP",
      subtotal: o.subtotal / (isMalaysiaOrder(o.code) ? 100 : 1),
      discount: o.discount / (isMalaysiaOrder(o.code) ? 100 : 1),
      shippingFee: o.shippingFee / (isMalaysiaOrder(o.code) ? 100 : 1),
      total: o.total / (isMalaysiaOrder(o.code) ? 100 : 1),
      payment: t.payment[o.paymentMethod] ?? o.paymentMethod,
      paid: o.paid ? t.common.yes : "",
      sale: o.assignedName,
      calls: o.callAttempts,
      flags: o.flags.map((fl) => t.flags[fl] ?? fl).join(", "),
      customerNote: o.customerNote,
      saleNote: o.saleNote,
      carrier: o.carrier === "Other" ? t.carrierOther : o.carrier,
      tracking: o.trackingCode,
      source: o.utmSource || t.dash.direct,
      campaign: o.utmCampaign,
      cancelReason: o.cancelReason,
    })),
    "velura-orders",
  );
}
