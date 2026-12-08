"use client";

import { useState, useTransition } from "react";
import { KeyRound, Lock, Unlock } from "lucide-react";
import type { Role } from "@/lib/auth";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { useT } from "@/components/admin/I18nProvider";
import { Modal, useToast } from "@/components/admin/feedback";
import { inputCls, selectCls } from "@/components/admin/ui";
import { createUserAction, resetPasswordAction, setUserActiveAction, setUserRoleAction } from "./actions";

const ROLE_LIST: Role[] = ["admin", "sale", "warehouse", "cs"];

export function CreateUserForm() {
  const t = useT();
  return (
    <ActionForm action={createUserAction} className="space-y-3" resetOnSuccess>
      <div>
        <label className="label text-xs" htmlFor="u-name">
          {t.users.name}
        </label>
        <input id="u-name" name="name" className={inputCls} required />
      </div>
      <div>
        <label className="label text-xs" htmlFor="u-username">
          {t.users.username}
        </label>
        <input id="u-username" name="username" className={inputCls} autoCapitalize="none" autoComplete="off" required pattern="[a-zA-Z0-9._\-]{3,40}" />
      </div>
      <div>
        <label className="label text-xs" htmlFor="u-password">
          {t.users.password}
        </label>
        <input id="u-password" name="password" type="password" minLength={8} className={inputCls} autoComplete="new-password" required />
      </div>
      <div>
        <label className="label text-xs" htmlFor="u-role">
          {t.users.role}
        </label>
        <select id="u-role" name="role" defaultValue="sale" className={selectCls}>
          {ROLE_LIST.map((r) => (
            <option key={r} value={r}>
              {t.roles[r]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex justify-end">
        <SubmitButton className="btn-primary px-5 py-2.5 text-sm">{t.users.create}</SubmitButton>
      </div>
    </ActionForm>
  );
}

export function UserRowActions({ id, role, active, isMe }: { id: number; role: Role; active: boolean; isMe: boolean }) {
  const t = useT();
  const [pending, start] = useTransition();
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState("");
  const toast = useToast();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {toast.node}
      <select
        className={`${selectCls} w-auto`}
        value={role}
        disabled={pending || isMe}
        aria-label={t.users.role}
        onChange={(e) => {
          const v = e.target.value;
          start(async () => toast.show(await setUserRoleAction(id, v)));
        }}
      >
        {ROLE_LIST.map((r) => (
          <option key={r} value={r}>
            {t.roles[r]}
          </option>
        ))}
      </select>
      <button type="button" className="btn-ghost px-3 py-2 text-xs" onClick={() => setPwOpen(true)}>
        <KeyRound className="size-4" /> {t.users.resetPassword}
      </button>
      {!isMe ? (
        <button
          type="button"
          disabled={pending}
          className={`btn px-3 py-2 text-xs ${active ? "border border-line text-sale hover:bg-rose-50" : "bg-sage text-white"}`}
          onClick={() => start(async () => toast.show(await setUserActiveAction(id, !active)))}
        >
          {active ? <Lock className="size-4" /> : <Unlock className="size-4" />} {active ? t.users.lock : t.users.unlock}
        </button>
      ) : null}
      {pwOpen ? (
        <Modal title={t.users.resetPassword} onClose={() => setPwOpen(false)}>
          <label className="label text-xs" htmlFor={`pw-${id}`}>
            {t.users.newPassword}
          </label>
          <input id={`pw-${id}`} type="text" className={inputCls} value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} autoComplete="off" />
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={() => setPwOpen(false)}>
              {t.common.back}
            </button>
            <button
              type="button"
              className="btn-primary px-4 py-2 text-sm"
              disabled={pending || pw.length < 8}
              onClick={() =>
                start(async () => {
                  const r = await resetPasswordAction(id, pw);
                  toast.show(r);
                  if (r?.ok) {
                    setPw("");
                    setPwOpen(false);
                  }
                })
              }
            >
              {t.common.save}
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
