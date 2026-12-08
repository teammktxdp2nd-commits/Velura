"use client";

import { createContext, useContext } from "react";
import { getAdminDict, type AdminDict, type AdminLang } from "@/lib/admin/i18n";

const Ctx = createContext<{ lang: AdminLang; t: AdminDict }>({ lang: "vi", t: getAdminDict("vi") });

export function AdminI18nProvider({ lang, children }: { lang: AdminLang; children: React.ReactNode }) {
  return <Ctx.Provider value={{ lang, t: getAdminDict(lang) }}>{children}</Ctx.Provider>;
}

/** Admin dictionary in client components. */
export function useT() {
  return useContext(Ctx).t;
}

export function useAdminLang() {
  return useContext(Ctx).lang;
}
