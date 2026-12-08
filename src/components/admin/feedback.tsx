"use client";

import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import type { ActionState } from "@/lib/admin/types";
import { CANCEL_REASONS, type CancelReason } from "@/lib/admin/types";
import { useT } from "./I18nProvider";

/** Small toast for results of server actions called from buttons. */
export function useToast() {
  const [toast, setToast] = useState<ActionState>(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const show = useCallback((s: ActionState) => setToast(s), []);
  const node = toast ? (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex justify-center px-4 lg:bottom-6">
      <div
        role="status"
        className={`pointer-events-auto animate-slide-up rounded-xl px-4 py-3 text-sm text-white shadow-lift ${toast.ok ? "bg-espresso" : "bg-sale"}`}
      >
        {toast.message}
      </div>
    </div>
  ) : null;
  return { show, node };
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const t = useT();
  useEffect(() => {
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="absolute inset-0 animate-fade-in bg-espresso/40" onClick={onClose} aria-label={t.common.close} />
      <div className="relative max-h-[92dvh] w-full max-w-lg animate-slide-up overflow-y-auto rounded-t-2xl bg-white p-5 shadow-lift sm:rounded-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold">{title}</h3>
          <button type="button" className="rounded-lg p-1.5 hover:bg-sand" onClick={onClose} aria-label={t.common.close}>
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function CancelDialog({
  title,
  onClose,
  onSubmit,
  pending,
}: {
  title?: string;
  onClose: () => void;
  onSubmit: (reason: CancelReason, label: string, note: string) => void;
  pending?: boolean;
}) {
  const t = useT();
  const [reason, setReason] = useState<CancelReason>(CANCEL_REASONS[0]);
  const [note, setNote] = useState("");
  return (
    <Modal title={title ?? t.orders.cancelTitle} onClose={onClose}>
      <fieldset className="space-y-2">
        <legend className="label">{t.orders.cancelReason}</legend>
        {CANCEL_REASONS.map((r) => (
          <label key={r} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm has-[:checked]:border-espresso has-[:checked]:bg-sand">
            <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} />
            {t.cancelReasons[r]}
          </label>
        ))}
      </fieldset>
      <label className="label mt-3" htmlFor="cancel-note">
        {reason === "other" ? t.orders.cancelNoteReq : t.orders.cancelNoteOpt}
      </label>
      <textarea id="cancel-note" className="input min-h-20 px-3 py-2 text-sm" value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" className="btn-ghost px-4 py-2 text-sm" onClick={onClose}>
          {t.common.back}
        </button>
        <button
          type="button"
          className="btn bg-sale px-4 py-2 text-sm text-white hover:bg-sale/90"
          disabled={pending || (reason === "other" && !note.trim())}
          onClick={() => onSubmit(reason, t.cancelReasons[reason], note)}
        >
          {t.orders.confirmCancel}
        </button>
      </div>
    </Modal>
  );
}
