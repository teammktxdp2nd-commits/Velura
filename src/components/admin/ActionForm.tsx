"use client";

import { useActionState, useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";
import { Loader2 } from "lucide-react";
import type { ActionState } from "@/lib/admin/types";

type Action = (prev: ActionState, formData: FormData) => Promise<ActionState>;

/** Form bound to a server action, with pending state and an inline Vietnamese result message. */
export function ActionForm({
  action,
  children,
  className,
  confirmText,
  resetOnSuccess,
  onSuccess,
  messageClassName,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  confirmText?: string;
  resetOnSuccess?: boolean;
  onSuccess?: (state: NonNullable<ActionState>) => void;
  messageClassName?: string;
}) {
  const [state, formAction] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  const lastTs = useRef(0);

  useEffect(() => {
    if (!state || state.ts === lastTs.current) return;
    lastTs.current = state.ts;
    if (state.ok) {
      if (resetOnSuccess) ref.current?.reset();
      onSuccess?.(state);
    }
  }, [state, resetOnSuccess, onSuccess]);

  return (
    <form
      ref={ref}
      action={formAction}
      className={className}
      onSubmit={(e) => {
        if (confirmText && !window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {children}
      <FormMessage state={state} className={messageClassName} />
    </form>
  );
}

export function FormMessage({ state, className }: { state: ActionState; className?: string }) {
  if (!state?.message) return null;
  return (
    <p
      role="status"
      key={state.ts}
      className={`animate-fade-in text-sm ${state.ok ? "text-sage" : "text-sale"} ${className ?? "mt-2"}`}
    >
      {state.message}
    </p>
  );
}

export function SubmitButton({
  children,
  className = "btn-primary px-5 py-2.5",
  pendingText,
  name,
  value,
  title,
}: {
  children: React.ReactNode;
  className?: string;
  pendingText?: string;
  name?: string;
  value?: string;
  title?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value} title={title}>
      {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
      {pending && pendingText ? pendingText : children}
    </button>
  );
}
