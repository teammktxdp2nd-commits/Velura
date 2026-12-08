"use client";

import Image from "next/image";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ImagePlaceholder } from "./product-card";

export function ProductGallery({ images, index, onIndex, name, code, tagalog, curated }: {
  images: string[];
  index: number;
  onIndex: (index: number) => void;
  name: string;
  code: string;
  tagalog: boolean;
  curated: boolean;
}) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const src = images[index];
  const length = images.length;
  const select = (value: number) => onIndex((value + length) % length);
  const angles = tagalog
    ? ["Harap ng bra", "Suot mula sa gilid", "Suot mula sa harap", "Plain na loob", "Detalye ng lace", "Akma sa likod"]
    : ["Bra front", "On-model side", "On-model front", "Plain inner cups", "Lace close-up", "Back and straps"];
  const titles = images.map((_, i) => curated && i < angles.length ? angles[i] : `${tagalog ? "Larawan" : "Photo"} ${i + 1}`);
  const back = tagalog ? "Nakaraang larawan" : "Previous photo";
  const forward = tagalog ? "Susunod na larawan" : "Next photo";

  return (
    <section aria-label={tagalog ? "Mga larawan ng produkto" : "Product gallery"} className="velura-gallery">
      <div className="velura-gallery-stage" onTouchStart={(e) => {
        const touch = e.touches[0];
        start.current = { x: touch.clientX, y: touch.clientY };
      }} onTouchEnd={(e) => {
        if (!start.current || length < 2) return;
        const touch = e.changedTouches[0];
        const dx = touch.clientX - start.current.x;
        const dy = touch.clientY - start.current.y;
        start.current = null;
        if (Math.abs(dx) >= 34 && Math.abs(dx) > Math.abs(dy) * 1.25) select(index + (dx < 0 ? 1 : -1));
      }} onKeyDown={(event) => {
        if (length < 2 || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        select(index + (event.key === "ArrowLeft" ? -1 : 1));
      }}>
        {src ? (
          <Image key={src} src={src} fill alt={`${name} — ${titles[index]}`} className="velura-gallery-frame"
            sizes="(max-width: 1023px) 95vw, 620px" loading="eager" unoptimized={!src.startsWith("/")} />
        ) : <ImagePlaceholder label={code} className="size-full" />}
        {length > 1 && <div className="velura-gallery-tools">
          <span className="velura-gallery-caption" aria-live="polite">{index + 1}/{length} · {titles[index]}</span>
          <div>
            <button type="button" aria-label={back} onClick={() => select(index - 1)}><ChevronLeft size={18} /></button>
            <button type="button" aria-label={forward} onClick={() => select(index + 1)}><ChevronRight size={18} /></button>
          </div>
        </div>}
      </div>
      {length > 1 && <div className="velura-gallery-thumbs no-scrollbar">
        {images.map((image, i) => (
          <button key={image} type="button" aria-label={titles[i]} aria-current={i === index ? "true" : undefined} onClick={() => onIndex(i)}>
            <Image src={image} fill alt="" sizes="82px" unoptimized={!image.startsWith("/")} />
          </button>
        ))}
      </div>}
      {curated && <p className="mt-1 text-[11px] leading-relaxed text-cocoa">{tagalog ? "Ilustrasyon ang mga larawan ng fit sa modelo." : "On-model images illustrate fit and colour."}</p>}
    </section>
  );
}

