"use client";

import { useT } from "@/components/admin/I18nProvider";

export default function AdminError({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useT();
  const message = error instanceof Error ? error.message : "";
  return (
    <div className="card mx-auto mt-10 max-w-lg p-6 text-center">
      <h2 className="text-lg font-semibold">{t.common.errorTitle}</h2>
      <p className="mt-2 text-sm text-mocha">{message || t.common.errorFallback}</p>
      <button type="button" className="btn-primary mt-4 px-5 py-2.5" onClick={() => retry()}>
        {t.common.retry}
      </button>
    </div>
  );
}
