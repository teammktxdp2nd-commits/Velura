"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { hashPassword, requireUser, ROLES, verifyPassword } from "@/lib/auth";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { fail, ok, type ActionState } from "@/lib/admin/types";

const roleSchema = z.enum(ROLES as [string, ...string[]]);
const idSchema = z.number().int().positive();

export async function createUserAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser("users");
  const t = await getAdminT();
  const name = String(fd.get("name") ?? "").trim().slice(0, 100);
  const username = String(fd.get("username") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const role = roleSchema.safeParse(fd.get("role"));
  if (!name || !role.success) return fail(t.common.invalid);
  if (!/^[a-z0-9._-]{3,40}$/.test(username)) return fail(t.users.usernameFormat);
  if (password.length < 8 || password.length > 200) return fail(t.users.passwordShort);
  const [dup] = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.username, username)).limit(1);
  if (dup) return fail(t.users.usernameTaken);
  await db.insert(schema.users).values({ name, username, passwordHash: hashPassword(password), role: role.data });
  revalidatePath("/admin", "layout");
  return ok(fmt(t.users.createdMsg, { u: username }));
}

export async function setUserRoleAction(id: number, role: string): Promise<ActionState> {
  const me = await requireUser("users");
  const t = await getAdminT();
  const uid = idSchema.parse(id);
  const r = roleSchema.safeParse(role);
  if (!r.success) return fail(t.common.invalid);
  if (uid === me.id) return fail(t.users.selfLock);
  await db.update(schema.users).set({ role: r.data }).where(eq(schema.users.id, uid));
  revalidatePath("/admin", "layout");
  return ok(t.users.roleChanged);
}

export async function setUserActiveAction(id: number, active: boolean): Promise<ActionState> {
  const me = await requireUser("users");
  const t = await getAdminT();
  const uid = idSchema.parse(id);
  if (uid === me.id) return fail(t.users.selfLock);
  await db.update(schema.users).set({ active: !!active }).where(eq(schema.users.id, uid));
  revalidatePath("/admin", "layout");
  return ok(active ? t.users.unlockedMsg : t.users.lockedMsg);
}

export async function resetPasswordAction(id: number, password: string): Promise<ActionState> {
  await requireUser("users");
  const t = await getAdminT();
  const uid = idSchema.parse(id);
  if (typeof password !== "string" || password.length < 8 || password.length > 200) return fail(t.users.passwordShort);
  await db.update(schema.users).set({ passwordHash: hashPassword(password) }).where(eq(schema.users.id, uid));
  return ok(t.users.passwordReset);
}

/** Current user changes their own password (any role). */
export async function changeOwnPasswordAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser();
  const t = await getAdminT();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const confirm = String(fd.get("confirm") ?? "");
  if (next.length < 8 || next.length > 200) return fail(t.users.passwordShort);
  if (next !== confirm) return fail(t.account.mismatch);
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, me.id)).limit(1);
  if (!u || !verifyPassword(current, u.passwordHash)) return fail(t.account.wrongCurrent);
  await db.update(schema.users).set({ passwordHash: hashPassword(next) }).where(eq(schema.users.id, me.id));
  return ok(t.account.done);
}
