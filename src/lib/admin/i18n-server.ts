import "server-only";
import { cookies } from "next/headers";
import { ADMIN_LANG_COOKIE, getAdminDict, normalizeAdminLang, type AdminLang } from "./i18n";

export async function getAdminLang(): Promise<AdminLang> {
  return normalizeAdminLang((await cookies()).get(ADMIN_LANG_COOKIE)?.value);
}

/** Admin dictionary for the current user's language cookie (default Vietnamese). */
export async function getAdminT() {
  return getAdminDict(await getAdminLang());
}
