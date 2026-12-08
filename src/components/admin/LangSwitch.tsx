"use client";

import { useTransition } from "react";
import { ADMIN_LANGS } from "@/lib/admin/i18n";
import { setAdminLang } from "@/app/admin/auth-actions";
import { useAdminLang, useT } from "./I18nProvider";

/** Compact VI | EN toggle. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useAdminLang();
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <div role="group" aria-label={t.lang.label} className={`inline-flex rounded-full border border-line bg-white p-0.5 text-xs ${pending ? "opacity-60" : ""} ${className}`}>
      {ADMIN_LANGS.map((l) => (
        <button
          key={l}
          type="button"
          aria-pressed={lang === l}
          title={t.lang[l]}
          disabled={pending}
          onClick={() => lang !== l && start(() => setAdminLang(l))}
          className={`rounded-full px-2.5 py-1 font-semibold uppercase transition ${lang === l ? "bg-espresso text-cream" : "text-cocoa hover:bg-sand"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
