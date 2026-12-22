import type { NextRequest } from "next/server";
import { can, getSessionUser } from "@/lib/auth";
import { parseIds, warehouseOrders, WAREHOUSE_TABS, type WarehouseTab } from "@/lib/admin/warehouse";
import { isMalaysiaOrder } from "@/lib/malaysia";
import { excelResponse } from "@/lib/admin/excel";
import { getAdminT } from "@/lib/admin/i18n-server";

export const dynamic = "force-dynamic";

/** Warehouse picking list: one row per item. ?ids=… or ?status=confirmed (default). */
export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!can(user, "warehouse")) return new Response("Forbidden", { status: 403 });
  const t = await getAdminT();
  const sp = req.nextUrl.searchParams;
  const ids = parseIds(sp.get("ids"));
  const status = (WAREHOUSE_TABS as readonly string[]).includes(sp.get("status") ?? "") ? (sp.get("status") as WarehouseTab) : "confirmed";
  const orders = ids.length ? await warehouseOrders({ ids }) : await warehouseOrders({ status });
  const x = t.excel;
  const rows = orders.flatMap((o) =>
    o.lines.map((l, i) => ({
      code: o.code,
      name: o.name,
      phone: o.phone,
      address: o.fullAddress,
      sku: l.sku,
      product: `${l.productCode} ${l.productName}`.trim(),
      color: l.colorName,
      size: l.size,
      qty: l.qty,
      cod: i === 0 ? o.codAmount / (isMalaysiaOrder(o.code) ? 100 : 1) : null,
      currency: i === 0 ? (isMalaysiaOrder(o.code) ? "MYR" : "PHP") : "",
      gift: i === 0 ? o.gifts.join(", ") : "",
      discreet: i === 0 && o.discreetPackaging ? t.common.yes : "",
      note: i === 0 ? [o.customerNote, o.saleNote].filter(Boolean).join(" | ") : "",
    })),
  );
  return excelResponse(
    x.warehouseSheet,
    [
      { header: x.code, key: "code", width: 16 },
      { header: x.customer, key: "name", width: 22 },
      { header: x.phone, key: "phone", width: 14 },
      { header: x.fullAddress, key: "address", width: 40 },
      { header: x.sku, key: "sku", width: 18 },
      { header: x.product, key: "product", width: 26 },
      { header: x.color, key: "color", width: 12 },
      { header: x.size, key: "size", width: 8 },
      { header: x.qty, key: "qty", width: 6 },
      { header: x.cod, key: "cod", width: 12, numFmt: "0.##" },
      { header: "Currency", key: "currency", width: 10 },
      { header: x.gift, key: "gift", width: 18 },
      { header: x.discreet, key: "discreet", width: 10 },
      { header: x.note, key: "note", width: 30 },
    ],
    rows,
    "velura-warehouse",
  );
}
