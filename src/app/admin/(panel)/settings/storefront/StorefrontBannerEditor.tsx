"use client";

import { useState, useTransition } from "react";
import { ImageField } from "@/components/admin/ImageField";
import { Section, inputCls } from "@/components/admin/ui";
import { fail, type ActionState } from "@/lib/admin/types";
import { MAX_MOTION_VIDEOS, VIDEO_UPLOAD_LIMIT, type MotionClip, type StorefrontAppearance } from "@/lib/storefront-appearance";
import { DEFAULT_STOREFRONT_BANNER, STOREFRONT_CODES, type StorefrontBanner } from "@/lib/storefront-banner";
import { saveStorefrontAppearance } from "./actions";

type Product = { id: number; code: string; name: { en: string; tl: string } };
type ProductCode = StorefrontBanner["productCode"];
type Slide = StorefrontAppearance["slides"][ProductCode];

const campaignFields = [
  ["brand", "Tên thương hiệu trên banner", 50],
  ["title", "Tiêu đề quảng cáo", 85],
  ["buttonText", "Chữ trên nút mua", 40],
  ["buttonLink", "Liên kết nút mua", 1000],
] as const;

const slideFields = [
  ["title", "Tên sản phẩm trên slide", 110],
  ["offerText", "Dòng ưu đãi", 180],
  ["badge", "Nhãn ưu đãi", 32],
  ["buttonText", "Chữ trên nút mua", 40],
] as const;

const motionFields = [
  ["label", "Tên dãy video", 70],
  ["eyebrow", "Dòng trên tiêu đề", 70],
  ["title", "Tiêu đề cạnh video", 100],
  ["description", "Mô tả cạnh video", 240],
  ["buttonText", "Chữ trên nút mua", 50],
  ["buttonLink", "Liên kết nút mua", 1000],
] as const;

const homeFields = [
  ["shippingNote", "Thông báo giao hàng đầu trang", 100],
  ["paymentNote", "Thông báo thanh toán đầu trang", 100],
  ["giftsTitle", "Tiêu đề phần quà tặng", 95],
  ["flashTitle", "Tiêu đề phần giảm giá", 95],
  ["flashNote", "Mô tả phần giảm giá", 150],
  ["collectionTitle", "Tiêu đề bộ sưu tập", 95],
  ["packsTitle", "Tiêu đề phần combo", 95],
  ["packsNote", "Mô tả phần combo", 150],
  ["featuredTitle", "Tiêu đề sản phẩm nổi bật", 95],
  ["journalTitle", "Tiêu đề phần bài viết", 95],
  ["aboutTitle", "Tiêu đề giới thiệu Velura", 120],
] as const;

function TextField({ label, value, maxLength, onChange, required = false, placeholder }: {
  label: string; value: string; maxLength: number; onChange: (value: string) => void;
  required?: boolean; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input className={inputCls} value={value} required={required} maxLength={maxLength} placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function NamedImage({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div role="group" aria-label={label}>
      <span className="label">{label}</span>
      <ImageField value={value} onChange={onChange} />
    </div>
  );
}

function VideoRow({ clip, index, count, update, move, remove, setUploading }: {
  clip: MotionClip; index: number; count: number; update: (patch: Partial<MotionClip>) => void;
  move: (step: number) => void; remove: () => void; setUploading: (amount: number) => void;
}) {
  const [uploading, setPending] = useState(false);
  const [error, setError] = useState("");
  const preview = clip.src ? clip.src.split("#")[0] + (clip.start || clip.end !== null
    ? "#t=" + clip.start + (clip.end === null ? "" : "," + clip.end)
    : "") : "";

  async function upload(file: File) {
    setError("");
    if (!file.name.toLowerCase().endsWith(".mp4") || file.size > VIDEO_UPLOAD_LIMIT) {
      setError("Chọn tệp MP4 tối đa 32 MB.");
      return;
    }
    setPending(true);
    setUploading(1);
    try {
      const response = await fetch("/api/admin/storefront/video", {
        method: "POST", headers: { "Content-Type": "video/mp4" }, body: file,
      });
      const result = await response.json();
      if (!response.ok || typeof result.url !== "string") {
        setError(result.error || "Không tải được video.");
        return;
      }
      update({ src: result.url, start: 0, end: null });
    } catch {
      setError("Không tải được video. Hãy thử lại.");
    } finally {
      setPending(false);
      setUploading(-1);
    }
  }

  return (
    <fieldset className="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-[120px_minmax(0,1fr)]">
      <legend className="px-2 font-semibold">Video {index + 1}</legend>
      {preview ? <video aria-label={"Xem trước video " + (index + 1)} className="aspect-[9/16] w-28 rounded-lg bg-sand object-contain"
        src={preview} poster={clip.poster || undefined} controls playsInline preload="none" /> : null}
      <div className="space-y-3">
        <TextField label="Chú thích video" value={clip.caption} maxLength={120} required onChange={(caption) => update({ caption })} />
        <TextField label="Đường dẫn MP4" value={clip.src} maxLength={1000} onChange={(src) => update({ src })} />
        <label className="block text-sm">
          <span className="label">{uploading ? "Đang tải video…" : "Tải video MP4 lên"}</span>
          <input type="file" className={inputCls} accept="video/mp4,.mp4" disabled={uploading} onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void upload(file);
          }} />
        </label>
        {error && <p role="alert" className="text-sm text-sale">{error}</p>}
        <NamedImage label="Ảnh bìa video" value={clip.poster} onChange={(poster) => update({ poster })} />
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="label">Bắt đầu phát (giây)</span>
            <input type="number" className={inputCls} min={0} max={3600} step={0.1} value={clip.start}
              onChange={(event) => update({ start: Number(event.target.value) })} />
          </label>
          <label className="block"><span className="label">Dừng ở (giây)</span>
            <input type="number" className={inputCls} min={clip.start + 0.1} max={3600} step={0.1}
              placeholder="Hết video" value={clip.end ?? ""} onChange={(event) => update({ end: event.target.value === "" ? null : Number(event.target.value) })} />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-outline" disabled={index === 0} onClick={() => move(-1)}>Lên trên</button>
          <button type="button" className="btn-outline" disabled={index === count - 1} onClick={() => move(1)}>Xuống dưới</button>
          <button type="button" className="btn-outline text-sale" disabled={uploading} onClick={remove}>Gỡ khỏi trang</button>
        </div>
      </div>
    </fieldset>
  );
}

export function StorefrontBannerEditor({ initial, legacyBanner, products }: {
  initial: StorefrontAppearance; legacyBanner: StorefrontBanner; products: Product[];
}) {
  const [appearance, setAppearance] = useState(initial);
  const [code, setCode] = useState<ProductCode>(legacyBanner.productCode);
  const [status, setStatus] = useState<ActionState>(null);
  const [uploads, setUploads] = useState(0);
  const [pending, start] = useTransition();
  const { timing, campaign, images, slides, motion, home } = appearance;
  const fallbackSlide = code === legacyBanner.productCode ? legacyBanner : DEFAULT_STOREFRONT_BANNER;
  const slide: NonNullable<Slide> = slides[code] ?? fallbackSlide;
  const product = products.find((item) => item.code === code);

  function update<Group extends keyof StorefrontAppearance>(group: Group, patch: Partial<StorefrontAppearance[Group]>) {
    setAppearance((current) => ({ ...current, [group]: { ...current[group], ...patch } }));
    setStatus(null);
  }

  function updateSlide(patch: Partial<NonNullable<Slide>>) {
    update("slides", { [code]: { ...slide, ...patch } });
  }

  function updateClips(change: (clips: MotionClip[]) => MotionClip[]) {
    setAppearance((current) => ({ ...current, motion: { ...current.motion, clips: change(current.motion.clips) } }));
    setStatus(null);
  }

  return (
    <form className="space-y-5" onSubmit={(event) => {
      event.preventDefault();
      if (uploads) return;
      start(async () => {
        try { setStatus(await saveStorefrontAppearance(appearance)); }
        catch { setStatus(fail("Không lưu được giao diện. Hãy thử lại.")); }
      });
    }}>
      <Section title="Banner mở đầu và tốc độ trượt">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Slide hiển thị đầu tiên</span>
            <select className={inputCls} value={timing.firstSlide}
              onChange={(event) => update("timing", { firstSlide: event.target.value as typeof timing.firstSlide })}>
              <option value="campaign">Banner bộ sưu tập</option>
              {STOREFRONT_CODES.map((key) => <option value={key} key={key}>{key}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2 self-end py-3">
            <input type="checkbox" checked={timing.autoplay} onChange={(event) => update("timing", { autoplay: event.target.checked })} />
            Tự động trượt
          </label>
          <label className="block"><span className="label">Giữ slide đầu (giây)</span>
            <input type="number" className={inputCls} min={1} max={60} step={0.1} required value={timing.firstSeconds}
              onChange={(event) => update("timing", { firstSeconds: Number(event.target.value) })} />
          </label>
          <label className="block"><span className="label">Các slide tiếp theo (giây)</span>
            <input type="number" className={inputCls} min={1} max={60} step={0.1} required value={timing.intervalSeconds}
              onChange={(event) => update("timing", { intervalSeconds: Number(event.target.value) })} />
          </label>
          {campaignFields.map(([key, label, maxLength]) => <TextField key={key} label={label} value={campaign[key]} maxLength={maxLength}
            onChange={(value) => update("campaign", { [key]: value })} />)}
          <NamedImage label="Ảnh banner máy tính" value={campaign.image} onChange={(image) => update("campaign", { image })} />
          <NamedImage label="Ảnh banner điện thoại" value={campaign.mobileImage} onChange={(mobileImage) => update("campaign", { mobileImage })} />
        </div>
        <p className="mt-3 text-sm text-mocha">Để trống chữ, liên kết hoặc ảnh để dùng nội dung mặc định. Mức giảm trên banner lấy từ các combo đang bán khi để trống tiêu đề.</p>
      </Section>
      <Section title="Ảnh và chữ theo từng slide sản phẩm">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="label">Slide sản phẩm cần chỉnh</span>
            <select className={inputCls} value={code} onChange={(event) => setCode(event.target.value as ProductCode)}>
              {STOREFRONT_CODES.map((key) => <option value={key} key={key}>{key} · {products.find((item) => item.code === key)?.name.en || key}</option>)}
            </select>
          </label>
          <div className="flex items-end">
            {product && <a className="btn-outline" href={"/admin/products/" + product.id + "#offers"}>Chỉnh giá và combo {code}</a>}
          </div>
          {slideFields.map(([key, label, maxLength]) => <TextField key={key} label={label} value={slide[key]} maxLength={maxLength}
            onChange={(value) => updateSlide({ [key]: value })} />)}
          <NamedImage label="Ảnh chính bên trái" value={slide.mainImage} onChange={(mainImage) => updateSlide({ mainImage })} />
          <NamedImage label="Ảnh mặt trước sản phẩm" value={slide.detailImage} onChange={(detailImage) => updateSlide({ detailImage })} />
          <NamedImage label="Ảnh mặt sau sản phẩm" value={slide.backImage ?? ""} onChange={(backImage) => updateSlide({ backImage })} />
          <NamedImage label="Ảnh phối các màu (tùy chọn)" value={slide.colourPaletteImage ?? ""} onChange={(colourPaletteImage) => updateSlide({ colourPaletteImage })} />
          <div className="grid gap-3">
            <label className="flex items-center gap-2"><input type="checkbox" checked={images.productFirst}
              onChange={(event) => update("images", { productFirst: event.target.checked })} />Cặp mặt trước và mặt sau ở trên</label>
            <label className="block"><span className="label">Cách hiển thị ảnh mặt trước và mặt sau</span>
              <select className={inputCls} value={images.fit} onChange={(event) => update("images", { fit: event.target.value === "cover" ? "cover" : "contain" })}>
                <option value="contain">Thấy trọn sản phẩm</option>
                <option value="cover">Phủ kín khung ảnh</option>
              </select>
            </label>
          </div>
        </div>
      </Section>
      <Section title="Video trên trang chủ">
        <label className="mb-4 flex items-center gap-2"><input type="checkbox" checked={motion.enabled}
          onChange={(event) => update("motion", { enabled: event.target.checked })} />Hiển thị phần video</label>
        <div className="mb-4 grid gap-4 sm:grid-cols-2">
          {motionFields.map(([key, label, maxLength]) => <TextField key={key} label={label} value={motion[key]} maxLength={maxLength}
            onChange={(value) => update("motion", { [key]: value })} />)}
        </div>
        <p className="mb-3 text-sm text-mocha">Tải MP4 tối đa 32 MB hoặc dán link MP4 trực tiếp. Mốc thời gian chỉnh đoạn phát trên web và xem thử; file gốc vẫn giữ nguyên.</p>
        <div className="space-y-3">
          {motion.clips.map((clip, index) => <VideoRow key={clip.id} clip={clip} index={index} count={motion.clips.length}
            update={(patch) => updateClips((clips) => clips.map((item) => item.id === clip.id ? { ...item, ...patch } : item))}
            move={(step) => updateClips((clips) => {
              const next = [...clips];
              const position = next.findIndex((item) => item.id === clip.id);
              const neighbor = position + step;
              if (position < 0 || neighbor < 0 || neighbor >= next.length) return clips;
              [next[position], next[neighbor]] = [next[neighbor], next[position]];
              return next;
            })}
            remove={() => updateClips((clips) => clips.filter((item) => item.id !== clip.id))}
            setUploading={(amount) => setUploads((count) => count + amount)} />)}
          <button type="button" className="btn-outline" disabled={motion.clips.length >= MAX_MOTION_VIDEOS}
            onClick={() => updateClips((clips) => [...clips, { id: crypto.randomUUID(), src: "", poster: "", caption: "", start: 0, end: null }])}>
            Thêm video
          </button>
        </div>
      </Section>
      <Section title="Chữ và ảnh các phần khác trên trang chủ">
        <div className="grid gap-4 sm:grid-cols-2">
          {homeFields.map(([key, label, maxLength]) => <TextField key={key} label={label} value={home[key]} maxLength={maxLength}
            onChange={(value) => update("home", { [key]: value })} />)}
          <label className="block"><span className="label">Đoạn giới thiệu Velura</span>
            <textarea className={inputCls} value={home.aboutText} maxLength={500}
              onChange={(event) => update("home", { aboutText: event.target.value })} />
          </label>
          <NamedImage label="Ảnh phần giới thiệu" value={home.aboutImage} onChange={(aboutImage) => update("home", { aboutImage })} />
        </div>
      </Section>
      <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-cream p-3">
        <button className="btn-primary" type="submit" disabled={pending || uploads > 0}>{pending ? "Đang lưu…" : "Lưu giao diện"}</button>
        <a className="btn-outline" href="/storefront/index.html" target="_blank" rel="noreferrer">Xem trang bán hàng</a>
        <p role="status" className={status?.ok ? "text-sm text-sage" : "text-sm text-sale"}>{status?.message}</p>
      </div>
    </form>
  );
}
