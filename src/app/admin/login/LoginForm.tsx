"use client";

import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { useT } from "@/components/admin/I18nProvider";
import { loginAction } from "../auth-actions";

export function LoginForm({ next }: { next: string }) {
  const t = useT();
  return (
    <ActionForm action={loginAction} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <div>
        <label className="label" htmlFor="username">
          {t.login.username}
        </label>
        <input id="username" name="username" className="input" autoComplete="username" autoCapitalize="none" required autoFocus />
      </div>
      <div>
        <label className="label" htmlFor="password">
          {t.login.password}
        </label>
        <input id="password" name="password" type="password" className="input" autoComplete="current-password" required />
      </div>
      <SubmitButton className="btn-primary w-full" pendingText={t.login.pending}>
        {t.login.submit}
      </SubmitButton>
    </ActionForm>
  );
}
