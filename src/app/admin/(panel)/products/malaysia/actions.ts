"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { getAdminLang } from "@/lib/admin/i18n-server";
import type { ActionState } from "@/lib/admin/types";

const productInput = z.object({
  name: z.string().trim().min(1).max(150),
  description: z.string().trim().max(5000),
  image: z.string().trim().max(1000).refine((url) => {
    if (!url || /^\/(?:assets|uploads|products)\/[a-z\d_./% -]+$/i.test(url)) return true;
    return z.url({ protocol: /^https$/ }).safeParse(url).success;
  }),
  price: z.string().trim().regex(/^\d{1,6}(?:\.\d{1,2})?$/).transform((amount) => {
    const [ringgit, sen = ""] = amount.split(".");
    return Number(ringgit) * 100 + Number(sen.padEnd(2, "0"));
  }).pipe(z.number().int().positive()),
});

export async function saveMalaysiaProduct(id: number | null, _previous: ActionState, form: FormData): Promise<ActionState> {
  await requireUser("products");
  const vi = (await getAdminLang()) === "vi";
  const parsed = productInput.safeParse({
    name: form.get("name"),
    description: form.get("description"),
    image: form.get("image"),
    price: form.get("price"),
  });
  if (!parsed.success) {
    return { ok: false, message: vi ? "Kiểm tra tên, giá RM và đường dẫn ảnh." : "Check the name, RM price and image URL.", ts: Date.now() };
  }

  const { price, ...fields } = parsed.data;
  const values = { ...fields, priceSen: price, active: form.get("active") === "on" };
  if (id === null) {
    await db.insert(schema.malaysiaProducts).values(values);
  } else {
    const [updated] = await db.update(schema.malaysiaProducts).set(values)
      .where(eq(schema.malaysiaProducts.id, id)).returning({ id: schema.malaysiaProducts.id });
    if (!updated) {
      return { ok: false, message: vi ? "Sản phẩm này đã bị xóa." : "This product was removed.", ts: Date.now() };
    }
  }

  revalidatePath("/admin/products/malaysia");
  revalidatePath("/my");
  return { ok: true, message: vi ? "Đã lưu sản phẩm Malaysia." : "Malaysia product saved.", ts: Date.now() };
}

export async function deleteMalaysiaProduct(id: number): Promise<ActionState> {
  await requireUser("products");
  const vi = (await getAdminLang()) === "vi";
  await db.delete(schema.malaysiaProducts).where(eq(schema.malaysiaProducts.id, id));
  revalidatePath("/admin/products/malaysia");
  revalidatePath("/my");
  return { ok: true, message: vi ? "Đã xóa sản phẩm Malaysia." : "Malaysia product removed.", ts: Date.now() };
}
