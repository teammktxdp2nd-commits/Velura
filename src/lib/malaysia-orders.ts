import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { MALAYSIA_ORDERABLE_CODES, MALAYSIA_ORDER_PREFIX, malaysiaOrderSchema } from "./malaysia";
import { listPosProducts, malaysiaVariantDetails } from "./pos";
import type { z } from "zod";

export async function createMalaysiaOrder(input: z.infer<typeof malaysiaOrderSchema>) {
  const code = MALAYSIA_ORDER_PREFIX + input.requestId.replace(/-/g, "").toUpperCase();
  const [existing] = await db.select({ code: schema.orders.code }).from(schema.orders)
    .where(and(eq(schema.orders.code, code), eq(schema.orders.phone, input.phone))).limit(1);
  if (existing) return { ok: true as const, code };

  const shop = process.env.POS_MY_SHOP_ID?.trim();
  const key = process.env.POS_MY_API_KEY;
  if (!shop || !key) return { ok: false as const, reason: "unavailable" };

  const products = await listPosProducts(shop, key, AbortSignal.timeout(12000));
  const orderable = new Map(products.flatMap((product) => {
    const productCode = product.custom_id?.trim().toUpperCase() ?? "";
    if (!MALAYSIA_ORDERABLE_CODES.has(productCode)) return [];
    return product.variations.filter((variant) => !variant.is_hidden && !variant.is_removed && variant.remain_quantity > 0)
      .map((source) => [source.id, { ...malaysiaVariantDetails(source, shop), sku: source.display_id || source.id, productCode, productName: product.name }] as const);
  }));

  const demand = new Map<string, number>();
  for (const line of input.lines) {
    const variant = orderable.get(line.id);
    if (!variant || variant.sen !== line.unitSen) return { ok: false as const, reason: "changed" };
    demand.set(line.id, (demand.get(line.id) ?? 0) + line.count);
  }

  const items = [...demand].map(([id, qty]) => {
    const variant = orderable.get(id)!;
    return { variant, qty };
  });
  if (items.some(({ variant, qty }) => qty > variant.stock)) return { ok: false as const, reason: "changed" };
  const total = items.reduce((sum, { qty, variant }) => sum + qty * variant.sen, 0);
  if (total > 2147483647) return { ok: false as const, reason: "changed" };

  const accepted = await db.transaction(async (tx) => {
    const [order] = await tx.insert(schema.orders).values({
      code, status: "new", lang: "ms", name: input.name, phone: input.phone,
      province: input.state, city: input.city, barangay: input.postcode, address: input.address,
      customerNote: input.note ?? "", subtotal: total, total, paymentMethod: "cod",
    }).onConflictDoNothing({ target: schema.orders.code }).returning({ id: schema.orders.id });
    if (!order) {
      const [same] = await tx.select({ code: schema.orders.code }).from(schema.orders)
        .where(and(eq(schema.orders.code, code), eq(schema.orders.phone, input.phone))).limit(1);
      return Boolean(same);
    }

    await tx.insert(schema.orderItems).values(items.map(({ variant, qty }) => ({
      orderId: order.id, productCode: variant.productCode, productName: variant.productName,
      sku: variant.sku, color: variant.color, size: variant.size, qty, unitPrice: variant.sen,
    })));
    await tx.insert(schema.orderLogs).values({ orderId: order.id, action: "create", note: "Malaysia · MYR · Velura web" });
    return true;
  });
  return accepted ? { ok: true as const, code } : { ok: false as const, reason: "changed" };
}
