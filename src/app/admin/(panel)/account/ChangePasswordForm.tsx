"use client";

import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { useT } from "@/components/admin/I18nProvider";
import { inputCls } from "@/components/admin/ui";
import { changeOwnPasswordAction } from "../users/actions";

export function ChangePasswordForm() {
  const t = useT();
  const field = (name: string, label: string, auto: string) => (
    <div>
      <label className="label text-xs" htmlFor={`pw-${name}`}>
        {label}
      </label>
      <input id={`pw-${name}`} name={name} type="password" className={inputCls} autoComplete={auto} required minLength={name === "current" ? 1 : 8} />
    </div>
  );
  return (
    <ActionForm action={changeOwnPasswordAction} className="space-y-3" resetOnSuccess>
      {field("current", t.account.current, "current-password")}
      {field("next", t.account.next, "new-password")}
      {field("confirm", t.account.confirm, "new-password")}
      <div className="flex justify-end">
        <SubmitButton className="btn-primary px-5 py-2.5 text-sm">{t.account.submit}</SubmitButton>
      </div>
    </ActionForm>
  );
}
