import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
export { hashPassword, verifyPassword } from "./password";

export const SESSION_COOKIE = "velura_admin";
const SESSION_DAYS = 14;

export type Role = "admin" | "sale" | "warehouse" | "cs";
export const ROLES: Role[] = ["admin", "sale", "warehouse", "cs"];
export const ROLE_LABELS: Record<Role, string> = {
  admin: "Quản trị (Admin)",
  sale: "Sale",
  warehouse: "Kho",
  cs: "Chăm sóc khách hàng",
};

/** Which admin sections each role can open. */
export const ROLE_ACCESS: Record<Role, string[]> = {
  admin: ["dashboard", "analytics", "orders", "warehouse", "products", "customers", "coupons", "reviews", "users", "settings"],
  sale: ["dashboard", "orders", "customers"],
  warehouse: ["warehouse"],
  cs: ["dashboard", "orders", "customers", "reviews"],
};

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 16) throw new Error("SESSION_SECRET is missing in .env.local");
  return s;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSessionToken(userId: number) {
  const exp = Date.now() + SESSION_DAYS * 86400_000;
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function readToken(token: string | undefined): number | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = sign(payload);
  if (expected.length !== sig.length || !timingSafeEqual(Buffer.from(expected), Buffer.from(sig))) return null;
  try {
    const { uid, exp } = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof uid !== "number" || Date.now() > exp) return null;
    return uid;
  } catch {
    return null;
  }
}

export type SessionUser = { id: number; name: string; username: string; role: Role };

export async function getSessionUser(): Promise<SessionUser | null> {
  const uid = readToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!uid) return null;
  const [u] = await db.select().from(schema.users).where(eq(schema.users.id, uid)).limit(1);
  if (!u || !u.active) return null;
  return { id: u.id, name: u.name, username: u.username, role: u.role as Role };
}

/** Use in admin pages and server actions. Redirects to login when not allowed. */
export async function requireUser(section?: string): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  if (section && !ROLE_ACCESS[user.role].includes(section)) redirect("/admin?denied=1");
  return user;
}

export function can(user: SessionUser, section: string) {
  return ROLE_ACCESS[user.role].includes(section);
}
