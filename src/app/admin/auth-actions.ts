"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { createSessionToken, SESSION_COOKIE, verifyPassword } from "@/lib/auth";
import { ADMIN_LANG_COOKIE, normalizeAdminLang } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { fail, type ActionState } from "@/lib/admin/types";

const loginSchema = z.object({
  username: z.string().trim().toLowerCase().min(1).max(60),
  password: z.string().min(1).max(200),
  next: z.string().max(300).optional(),
});

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const t = await getAdminT();
  const parsed = loginSchema.safeParse({
    username: formData.get("username"),
    password: formData.get("password"),
    next: formData.get("next") || undefined,
  });
  if (!parsed.success) return fail(t.login.missing);
  const { username, password, next } = parsed.data;
  const [u] = await db.select().from(schema.users).where(eq(schema.users.username, username)).limit(1);
  if (!u || !verifyPassword(password, u.passwordHash)) return fail(t.login.wrong);
  if (!u.active) return fail(t.login.locked);

  (await cookies()).set(SESSION_COOKIE, createSessionToken(u.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 14 * 86400,
  });
  const dest = next && next.startsWith("/admin") && !next.startsWith("//") && !next.startsWith("/admin/login") ? next : "/admin";
  redirect(dest);
}

export async function logoutAction() {
  (await cookies()).delete(SESSION_COOKIE);
  redirect("/admin/login");
}

/** VI/EN switch for the admin UI. */
export async function setAdminLang(lang: string) {
  (await cookies()).set(ADMIN_LANG_COOKIE, normalizeAdminLang(lang), {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 365 * 86400,
  });
  revalidatePath("/admin", "layout");
}
