"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label }: { label: string }) {
  return (
    <button type="button" className="btn-primary px-4 py-2 text-sm" onClick={() => window.print()}>
      <Printer className="size-4" /> {label}
    </button>
  );
}
