import type { NextRequest } from "next/server";
import { can, getSessionUser } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { listCustomers, parseCustomerFilters } from "@/lib/admin/customers";
import { excelResponse, MONEY_FMT } from "@/lib/admin/excel";
import { getAdminT } from "@/lib/admin/i18n-server";

export const dynamic = "force-dynamic";

/** Customers by the current list filters. */
export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (!can(user, "customers")) return new Response("Forbidden", { status: 403 });
  const t = await getAdminT();
  const rows = await listCustomers(parseCustomerFilters(Object.fromEntries(req.nextUrl.searchParams)), { all: true });
  const x = t.excel;
  return excelResponse(
    x.customersSheet,
    [
      { header: x.name, key: "name", width: 22 },
      { header: x.phone, key: "phone", width: 14 },
      { header: x.email, key: "email", width: 22 },
      { header: x.province, key: "province", width: 18 },
      { header: x.city, key: "city", width: 18 },
      { header: x.barangay, key: "barangay", width: 16 },
      { header: x.address, key: "address", width: 30 },
      { header: x.orders, key: "orders", width: 8 },
      { header: x.delivered, key: "delivered", width: 8 },
      { header: x.returned, key: "returned", width: 8 },
      { header: x.spent, key: "spent", width: 12, numFmt: MONEY_FMT },
      { header: x.lastOrder, key: "lastOrder", width: 18 },
      { header: x.tags, key: "tags", width: 20 },
      { header: x.blacklisted, key: "blacklisted", width: 10 },
      { header: x.optIn, key: "optIn", width: 10 },
      { header: x.note, key: "note", width: 30 },
      { header: x.customerSince, key: "createdAt", width: 18 },
    ],
    rows.map((c) => ({
      name: c.name,
      phone: c.phone,
      email: c.email ?? "",
      province: c.province ?? "",
      city: c.city ?? "",
      barangay: c.barangay ?? "",
      address: c.address ?? "",
      orders: c.orders,
      delivered: c.delivered,
      returned: c.returned,
      spent: c.spent,
      lastOrder: formatDateTime(c.lastOrder),
      tags: c.tags.join(", "),
      blacklisted: c.blacklisted ? t.common.yes : "",
      optIn: c.marketingOptIn ? t.common.yes : "",
      note: c.note,
      createdAt: formatDateTime(c.createdAt),
    })),
    "velura-customers",
  );
}
