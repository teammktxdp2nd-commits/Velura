"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { normalizePhone } from "@/lib/format";
import { getAdminT } from "@/lib/admin/i18n-server";
import { fail, ok, type ActionState } from "@/lib/admin/types";

const schemaIn = z.object({
  id: z.coerce.number().int().positive(),
  name: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().max(120).default(""),
  province: z.string().trim().max(80).default(""),
  city: z.string().trim().max(80).default(""),
  barangay: z.string().trim().max(80).default(""),
  address: z.string().trim().max(250).default(""),
  note: z.string().trim().max(3000).default(""),
  tags: z.string().max(2000).default("[]"),
  blacklisted: z.string().optional(),
  marketingOptIn: z.string().optional(),
});

export async function updateCustomer(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser("customers");
  const t = await getAdminT();
  const parsed = schemaIn.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return fail(parsed.error.issues[0]?.path[0] === "name" ? t.order.enterName : t.common.invalid);
  const d = parsed.data;
  const phone = normalizePhone(d.phone);
  if (!phone) return fail(t.common.phoneInvalid);
  let tags: string[] = [];
  try {
    tags = z.array(z.string().trim().min(1).max(40)).max(30).parse(JSON.parse(d.tags));
  } catch {
    return fail(t.common.invalid);
  }
  const [dup] = await db
    .select({ id: schema.customers.id })
    .from(schema.customers)
    .where(and(eq(schema.customers.phone, phone), ne(schema.customers.id, d.id)))
    .limit(1);
  if (dup) return fail(t.customers.phoneTaken);
  const res = await db
    .update(schema.customers)
    .set({
      name: d.name,
      phone,
      email: d.email || null,
      province: d.province || null,
      city: d.city || null,
      barangay: d.barangay || null,
      address: d.address || null,
      note: d.note,
      tags: [...new Set(tags)],
      blacklisted: d.blacklisted === "on",
      marketingOptIn: d.marketingOptIn === "on",
      updatedAt: new Date(),
    })
    .where(eq(schema.customers.id, d.id))
    .returning({ id: schema.customers.id });
  if (!res.length) return fail(t.common.notFound);
  revalidatePath("/admin", "layout");
  return ok(t.customers.savedMsg);
}
