"use client";

import { useState, useTransition } from "react";
import { ImageField } from "@/components/admin/ImageField";
import { Section, inputCls } from "@/components/admin/ui";
import type { ActionState } from "@/lib/admin/types";
import type { StorefrontBanner } from "@/lib/storefront-banner";
import { saveStorefrontBanner } from "./actions";

const textFields = [
  { key: "title", label: "Tiêu đề banner", placeholder: "Floral Lift Bra", max: 110 },
  { key: "offerText", label: "Dòng ưu đãi", placeholder: "Tự lấy nội dung từ combo đang bán", max: 180 },
  { key: "badge", label: "Nhãn ưu đãi", placeholder: "Tự tính % theo giá và giá gốc", max: 32 },
  { key: "buttonText", label: "Chữ trên nút mua", placeholder: "Shop this offer", max: 40 },
] as const;

const imageFields = [
  { key: "mainImage", label: "Ảnh banner chính" },
  { key: "alternateImage", label: "Ảnh nhỏ phía trên" },
  { key: "detailImage", label: "Ảnh chi tiết phía dưới" },
] as const;

type Product = { id: number; code: string; name: { en: string; tl: string } };

export function StorefrontBannerEditor({ initial, products }: { initial: StorefrontBanner; products: Product[] }) {
  const [banner, setBanner] = useState(initial);
  const [status, setStatus] = useState<ActionState>(null);
  const [pending, start] = useTransition();
  const product = products.find((item) => item.code === banner.productCode);
  function update<Key extends keyof StorefrontBanner>(key: Key, value: StorefrontBanner[Key]) {
    setBanner((current) => ({ ...current, [key]: value }));
    setStatus(null);
  }
  return (
    <form className="space-y-4" onSubmit={(event) => {
      event.preventDefault();
      start(async () => setStatus(await saveStorefrontBanner(banner)));
    }}>
      <Section title="Sản phẩm và nội dung">
        <p className="mb-4 text-sm text-mocha">Để trống nội dung hoặc ảnh để dùng bản mặc định của sản phẩm.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="label">Sản phẩm trên banner</span>
            <select className={inputCls} value={banner.productCode}
              onChange={(event) => update("productCode", event.target.value as StorefrontBanner["productCode"])}>
              {!product && <option value={banner.productCode}>{banner.productCode}</option>}
              {products.map((item) => <option key={item.id} value={item.code}>{item.code} · {item.name.en || item.name.tl}</option>)}
            </select>
          </label>
          {textFields.map(({ key, label, placeholder, max }) => (
            <label key={key} className="block">
              <span className="label">{label}</span>
              <input className={inputCls} value={banner[key]} placeholder={placeholder} maxLength={max}
                onChange={(event) => update(key, event.target.value)} />
            </label>
          ))}
        </div>
        <div className="mt-4 rounded-xl bg-sand p-3 text-sm text-cocoa">
          Giá, giá gốc, số lượng, quà tặng và miễn phí giao hàng được lấy từ combo đang bán.
          {product && (
            <a className="ml-2 font-semibold underline underline-offset-2" href={"/admin/products/" + product.id + "#offers"}>
              Chỉnh giá và combo {product.code}
            </a>
          )}
        </div>
      </Section>
      <Section title="Ảnh banner">
        <div className="grid gap-4">
          {imageFields.map(({ key, label }) => (
            <div key={key} role="group" aria-label={label}>
              <span className="label">{label}</span>
              <ImageField value={banner[key]} onChange={(value) => update(key, value)} />
            </div>
          ))}
        </div>
      </Section>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" type="submit" disabled={pending}>{pending ? "Đang lưu…" : "Lưu banner"}</button>
        <a className="btn-outline" href="/" target="_blank" rel="noreferrer">Xem trang bán hàng</a>
        <p role="status" className={status?.ok ? "text-sm text-sage" : "text-sm text-sale"}>{status?.message}</p>
      </div>
    </form>
  );
}
