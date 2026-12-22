import "server-only";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { getSettings } from "./settings";
import { slugify } from "./format";

const POS_BASE = "https://pos.pages.fm/api/v1";

type PosField = { name: string; value: string; keyValue?: string };
type PosVariation = {
  id: string;
  display_id: string | null;
  fields: PosField[] | null;
  retail_price: number;
  retail_price_by_currency?: { currency: string; retailPriceByCurrency: string | number }[] | null;
  remain_quantity: number;
  images: string[] | null;
  is_hidden: boolean | null;
  is_removed: boolean | null;
};
type PosProduct = {
  id: string;
  name: string;
  custom_id: string | null;
  image?: string | null;
  variations: PosVariation[];
};

/** Default swatch colors for common POS color keys. Editable later in admin. */
const COLOR_DEFAULTS: Record<string, { en: string; tl: string; hex: string }> = {
  BLACK: { en: "Black", tl: "Itim", hex: "#1f1b1a" },
  NUDE: { en: "Nude", tl: "Nude", hex: "#d9b99b" },
  BEIGE: { en: "Beige", tl: "Beige", hex: "#e3cfb6" },
  WHITE: { en: "White", tl: "Puti", hex: "#f7f4ef" },
  PURPLE: { en: "Purple", tl: "Lila", hex: "#8e6c9a" },
  PINK: { en: "Pink", tl: "Pink", hex: "#e6a8b4" },
  GREEN: { en: "Green", tl: "Berde", hex: "#8fa98a" },
  BLUE: { en: "Blue", tl: "Asul", hex: "#7d97b8" },
  GREY: { en: "Grey", tl: "Abo", hex: "#a7a29c" },
  GRAY: { en: "Gray", tl: "Abo", hex: "#a7a29c" },
  RED: { en: "Red", tl: "Pula", hex: "#a4423f" },
  BROWN: { en: "Brown", tl: "Kayumanggi", hex: "#7a5a46" },
  COFFEE: { en: "Coffee", tl: "Kape", hex: "#6f4e3a" },
};

function apiKey() {
  const k = process.env.POS_API_KEY;
  if (!k) throw new Error("POS_API_KEY chưa được cấu hình trong .env.local");
  return k;
}

function field(v: PosVariation, names: string[]) {
  const f = (v.fields || []).find((x) => names.includes(x.name.trim().toUpperCase()));
  return ((f?.keyValue || f?.value || "") + "").trim().toUpperCase();
}

export async function fetchPosProduct(shopId: string, code: string, options?: { key: string; signal: AbortSignal }): Promise<PosProduct | null> {
  const url = `${POS_BASE}/shops/${encodeURIComponent(shopId)}/products?api_key=${encodeURIComponent(options?.key ?? apiKey())}&search=${encodeURIComponent(code)}&page_size=50`;
  const res = await fetch(url, { cache: "no-store", signal: options?.signal });
  if (!res.ok) throw new Error(`POS trả về lỗi ${res.status}`);
  const json = (await res.json()) as { success: boolean; data: PosProduct[] };
  if (!json.success) throw new Error("POS từ chối yêu cầu (kiểm tra API key)");
  const wanted = code.trim().toUpperCase();
  return json.data.find((p) => (p.custom_id || "").trim().toUpperCase() === wanted) ?? null;
}

export async function listPosProducts(shopId: string, key: string, signal: AbortSignal): Promise<PosProduct[]> {
  const products: PosProduct[] = [];
  for (let page = 1, totalPages = 1; page <= totalPages; page++) {
    const query = new URLSearchParams({ api_key: key, page_size: "50", page_number: String(page) });
    const response = await fetch(`${POS_BASE}/shops/${encodeURIComponent(shopId)}/products?${query}`, {
      cache: "no-store", signal, redirect: "error",
    });
    if (!response.ok) throw new Error(`POS catalog HTTP ${response.status}`);
    const result: { success: boolean; data: PosProduct[]; total_pages: number } = await response.json();
    if (!result.success || !Array.isArray(result.data)) throw new Error("POS catalog unavailable");
    products.push(...result.data);
    totalPages = result.total_pages;
  }
  return products;
}

export function malaysiaVariantDetails(variant: PosVariation, shopId: string) {
  const myr = variant.retail_price_by_currency?.find(({ currency }) => currency === "MYR");
  // POS reports MYR as the base currency for shop 407285523. Values are stored in sen.
  const sen = Number(myr?.retailPriceByCurrency ?? (shopId === "407285523" ? variant.retail_price : 0));
  const fields = variant.fields ?? [];
  const value = (names: string[]) => fields.find(({ name }) => names.includes(name.trim().toUpperCase()))?.value?.trim();
  const sku = variant.display_id?.toUpperCase().split("-").slice(1) ?? [];
  const sizeToken = /^(?:XS|S|M|L|XL|[2-9]XL|[0-9]{2})$/;
  const size = value(["SIZE", "KÍCH THƯỚC"]) || sku.find((token) => sizeToken.test(token)) || "";
  const color = value(["MÀU", "MAU", "COLOR", "COLOUR"]) || sku.filter((token) => !sizeToken.test(token)).join(" ");
  return { color: color.toUpperCase(), size: size.toUpperCase(), stock: variant.remain_quantity,
    sen: Number.isSafeInteger(sen) && sen > 0 ? sen : 0 };

}

export type SyncResult = { code: string; ok: boolean; message: string };

/**
 * Pulls one product from POS: creates it if new, otherwise updates variants and stock.
 * Names, descriptions and prices you edit on the website are kept; only the price is
 * filled in from POS when the website price is still 0.
 */
export async function syncProductFromPos(code: string): Promise<SyncResult> {
  const settings = await getSettings();
  const shopId = settings.pos.shopId;
  try {
    const pp = await fetchPosProduct(shopId, code);
    if (!pp) return { code, ok: false, message: "Không tìm thấy mã này trên POS" };
    const upperCode = (pp.custom_id || code).trim().toUpperCase();

    const live = pp.variations.filter((v) => !v.is_removed);
    const posPrice = Math.max(0, ...live.map((v) => v.retail_price || 0));
    const posImages = [...new Set(live.flatMap((v) => v.images || []))];

    let [product] = await db.select().from(schema.products).where(eq(schema.products.code, upperCode)).limit(1);
    if (!product) {
      [product] = await db
        .insert(schema.products)
        .values({
          code: upperCode,
          slug: slugify(`${pp.name}`) || upperCode.toLowerCase(),
          posProductId: pp.id,
          name: { en: pp.name, tl: pp.name },
          price: posPrice,
          images: posImages,
        })
        .returning();
    } else {
      await db
        .update(schema.products)
        .set({
          posProductId: pp.id,
          price: product.price > 0 ? product.price : posPrice,
          images: product.images.length ? [...new Set([...product.images, ...posImages])] : posImages,
          updatedAt: new Date(),
        })
        .where(eq(schema.products.id, product.id));
    }

    let sort = 0;
    for (const v of live) {
      const color = field(v, ["MÀU", "MAU", "COLOR", "COLOUR"]) || "DEFAULT";
      const size = field(v, ["SIZE", "KÍCH THƯỚC", "KICH THUOC"]) || "FREE";
      const def = COLOR_DEFAULTS[color];
      await db
        .insert(schema.colors)
        .values({
          key: color,
          name: { en: def?.en ?? color.charAt(0) + color.slice(1).toLowerCase(), tl: def?.tl ?? color },
          hex: def?.hex ?? "#cccccc",
        })
        .onConflictDoNothing();

      const values = {
        productId: product.id,
        sku: (v.display_id || `${upperCode}-${color}-${size}`).replace(/\s+/g, ""),
        posVariationId: v.id,
        color,
        size,
        stock: Math.max(0, v.remain_quantity || 0),
        image: v.images?.[0] ?? null,
        active: !v.is_hidden,
        sort: sort++,
      };
      const [existing] = await db
        .select()
        .from(schema.variants)
        .where(and(eq(schema.variants.productId, product.id), eq(schema.variants.color, color), eq(schema.variants.size, size)))
        .limit(1);
      if (existing) {
        await db
          .update(schema.variants)
          .set({
            sku: values.sku,
            posVariationId: values.posVariationId,
            stock: values.stock,
            image: existing.image || values.image,
            active: values.active,
          })
          .where(eq(schema.variants.id, existing.id));
      } else {
        await db.insert(schema.variants).values(values);
      }
    }
    return { code: upperCode, ok: true, message: `Đã đồng bộ ${live.length} biến thể` };
  } catch (e) {
    return { code, ok: false, message: e instanceof Error ? e.message : String(e) };
  }
}

export async function syncAllFromPos(): Promise<SyncResult[]> {
  const settings = await getSettings();
  const out: SyncResult[] = [];
  for (const code of settings.pos.productCodes) out.push(await syncProductFromPos(code));
  return out;
}
