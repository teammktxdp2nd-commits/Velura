"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { getAdminT } from "@/lib/admin/i18n-server";
import { fail, ok, type ActionState } from "@/lib/admin/types";

const idSchema = z.number().int().positive();

export async function setReviewApproved(id: number, approved: boolean): Promise<ActionState> {
  await requireUser("reviews");
  const t = await getAdminT();
  await db.update(schema.reviews).set({ approved: !!approved }).where(eq(schema.reviews.id, idSchema.parse(id)));
  revalidatePath("/", "layout");
  return ok(approved ? t.reviews.approvedMsg : t.reviews.hiddenMsg);
}

export async function deleteReview(id: number): Promise<ActionState> {
  await requireUser("reviews");
  const t = await getAdminT();
  await db.delete(schema.reviews).where(eq(schema.reviews.id, idSchema.parse(id)));
  revalidatePath("/", "layout");
  return ok(t.common.deleted);
}

const reviewSchema = z.object({
  productId: idSchema,
  name: z.string().trim().min(1).max(80),
  rating: z.number().int().min(1).max(5),
  content: z.string().trim().max(3000),
  images: z.array(z.string().trim().min(1).max(1000)).max(10),
  variantInfo: z.string().trim().max(100),
  approved: z.boolean(),
});

export async function createReview(payload: unknown): Promise<ActionState> {
  await requireUser("reviews");
  const t = await getAdminT();
  const parsed = reviewSchema.safeParse(payload);
  if (!parsed.success) return fail(parsed.error.issues[0]?.path[0] === "productId" ? t.reviews.pickProduct : t.common.invalid);
  const [p] = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.id, parsed.data.productId)).limit(1);
  if (!p) return fail(t.reviews.pickProduct);
  await db.insert(schema.reviews).values(parsed.data);
  revalidatePath("/", "layout");
  return ok(t.reviews.createdMsg);
}
