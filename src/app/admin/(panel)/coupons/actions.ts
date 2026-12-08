"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { fromManilaInput } from "@/lib/admin/time";
import { COUPON_TYPES, fail, ok, type ActionState } from "@/lib/admin/types";

const n = z.coerce.number().int().min(0).max(10_000_000);
const couponSchema = z.object({
  id: z.coerce.number().int().optional(),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{2,40}$/),
  type: z.enum(COUPON_TYPES),
  value: n.default(0),
  minSubtotal: n.default(0),
  maxDiscount: n.default(0),
  usageLimit: n.default(0),
  startsAt: z.string().optional().default(""),
  endsAt: z.string().optional().default(""),
  active: z.string().optional(),
});

export async function saveCouponAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser("coupons");
  const t = await getAdminT();
  const raw = Object.fromEntries(fd);
  if (!raw.id) delete raw.id;
  const parsed = couponSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0]?.path[0] === "code" ? t.coupons.codeFormat : t.common.invalid);
  const d = parsed.data;
  if (d.type === "percent" && (d.value < 1 || d.value > 100)) return fail(t.coupons.percentMax);
  const [dup] = await db
    .select({ id: schema.coupons.id })
    .from(schema.coupons)
    .where(d.id ? and(eq(schema.coupons.code, d.code), ne(schema.coupons.id, d.id)) : eq(schema.coupons.code, d.code))
    .limit(1);
  if (dup) return fail(t.coupons.codeExists);
  const values = {
    code: d.code,
    type: d.type,
    value: d.type === "freeship" ? 0 : d.value,
    minSubtotal: d.minSubtotal,
    maxDiscount: d.maxDiscount,
    usageLimit: d.usageLimit,
    startsAt: fromManilaInput(d.startsAt),
    endsAt: fromManilaInput(d.endsAt),
    active: d.active === "on",
  };
  if (d.id) await db.update(schema.coupons).set(values).where(eq(schema.coupons.id, d.id));
  else await db.insert(schema.coupons).values(values);
  revalidatePath("/", "layout");
  if (d.id) redirect("/admin/coupons");
  return ok(fmt(t.coupons.createdMsg, { code: d.code }));
}

export async function deleteCouponAction(id: number): Promise<ActionState> {
  await requireUser("coupons");
  const t = await getAdminT();
  await db.delete(schema.coupons).where(eq(schema.coupons.id, z.number().int().positive().parse(id)));
  revalidatePath("/", "layout");
  return ok(t.common.deleted);
}

export async function toggleCouponAction(id: number, active: boolean): Promise<ActionState> {
  await requireUser("coupons");
  const t = await getAdminT();
  await db.update(schema.coupons).set({ active: !!active }).where(eq(schema.coupons.id, z.number().int().positive().parse(id)));
  revalidatePath("/", "layout");
  return ok(t.common.saved);
}
