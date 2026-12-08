"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import { uploadImage } from "@/lib/admin/upload";
import { Thumb, inputCls } from "./ui";
import { useT } from "./I18nProvider";

function useUploader(onUrl: (url: string) => void) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const pick = () => inputRef.current?.click();
  const input = (
    <input
      ref={inputRef}
      type="file"
      accept="image/*"
      className="hidden"
      multiple
      onChange={(e) => {
        const files = [...(e.target.files ?? [])];
        e.target.value = "";
        if (!files.length) return;
        setError("");
        start(async () => {
          for (const f of files) {
            const fd = new FormData();
            fd.set("file", f);
            const res = await uploadImage(fd);
            if (res.ok) onUrl(res.url);
            else setError(res.error);
          }
        });
      }}
    />
  );
  return { pending, error, pick, input };
}

/** Single image: URL text input + upload button + preview. */
export function ImageField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const t = useT();
  const up = useUploader(onChange);
  return (
    <div>
      <div className="flex items-center gap-2">
        <Thumb src={value} className="size-10 shrink-0" />
        <input className={inputCls} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder ?? t.common.imageUrlOrUpload} />
        <button type="button" onClick={up.pick} className="btn-outline shrink-0 px-3 py-2 text-xs" disabled={up.pending} title={t.common.uploadImage}>
          {up.pending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
          <span className="hidden sm:inline">{t.common.upload}</span>
        </button>
        {up.input}
      </div>
      {up.error ? <p className="mt-1 text-xs text-sale">{up.error}</p> : null}
    </div>
  );
}

/** Ordered list of image URLs: add by URL, upload files, reorder, remove. */
export function ImagesEditor({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const t = useT();
  const [url, setUrl] = useState("");
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  }, [value]);
  const up = useUploader((u) => {
    latest.current = [...latest.current, u];
    onChange(latest.current);
  });
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const next = [...value];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };
  return (
    <div>
      {value.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {value.map((src, i) => (
            <li key={`${src}-${i}`} className="rounded-xl border border-line bg-cream p-2">
              <Thumb src={src} className="aspect-square w-full" />
              <div className="mt-2 flex items-center justify-between gap-1">
                <span className="text-xs text-mocha">{i === 0 ? t.common.mainImage : `#${i + 1}`}</span>
                <span className="flex gap-0.5">
                  <button type="button" className="rounded p-1 hover:bg-sand" onClick={() => move(i, -1)} aria-label={t.common.moveUp}>
                    <ArrowUp className="size-4" />
                  </button>
                  <button type="button" className="rounded p-1 hover:bg-sand" onClick={() => move(i, 1)} aria-label={t.common.moveDown}>
                    <ArrowDown className="size-4" />
                  </button>
                  <button
                    type="button"
                    className="rounded p-1 text-sale hover:bg-rose-50"
                    onClick={() => onChange(value.filter((_, k) => k !== i))}
                    aria-label={t.common.removeImage}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-mocha">{t.common.noImages}</p>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} min-w-0 flex-1`} placeholder={t.common.pasteUrl} value={url} onChange={(e) => setUrl(e.target.value)} />
        <button
          type="button"
          className="btn-outline px-3 py-2 text-xs"
          onClick={() => {
            const u = url.trim();
            if (u) onChange([...value, u]);
            setUrl("");
          }}
        >
          <ImagePlus className="size-4" /> {t.common.addUrl}
        </button>
        <button type="button" className="btn-outline px-3 py-2 text-xs" onClick={up.pick} disabled={up.pending}>
          {up.pending ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} {t.common.uploadImage}
        </button>
        {up.input}
      </div>
      {up.error ? <p className="mt-1 text-xs text-sale">{up.error}</p> : null}
    </div>
  );
}
