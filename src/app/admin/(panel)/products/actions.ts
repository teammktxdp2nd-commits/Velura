"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, inArray, ne, notInArray } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { syncAllFromPos, syncProductFromPos, type SyncResult } from "@/lib/pos";
import { fmt } from "@/lib/admin/i18n";
import { getAdminT } from "@/lib/admin/i18n-server";
import { fail, ok, type ActionState } from "@/lib/admin/types";

/** Product changes show on the storefront too. */
function refreshAll() {
  revalidatePath("/", "layout");
}

const i18n = z.object({ en: z.string().max(20000).default(""), tl: z.string().max(20000).default("") });
const money = z.number().int().min(0).max(10_000_000);

export async function syncAllAction(): Promise<ActionState> {
  await requireUser("products");
  const t = await getAdminT();
  const results: SyncResult[] = await syncAllFromPos();
  refreshAll();
  const okN = results.filter((r) => r.ok).length;
  return { ok: okN === results.length, message: fmt(t.products.syncDone, { ok: okN, n: results.length }), ts: Date.now(), data: results };
}

export async function syncOneAction(code: string): Promise<ActionState> {
  await requireUser("products");
  const r = await syncProductFromPos(String(code).trim().toUpperCase().slice(0, 40));
  refreshAll();
  return r.ok ? ok(`${r.code}: ${r.message}`) : fail(`${r.code}: ${r.message}`);
}

export async function addFromPosAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser("products");
  const t = await getAdminT();
  const code = String(fd.get("code") ?? "").trim().toUpperCase().slice(0, 40);
  if (!code) return fail(t.products.codeRequired);
  const r = await syncProductFromPos(code);
  if (!r.ok) return fail(`${r.code}: ${r.message}`);
  const [p] = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.code, r.code)).limit(1);
  refreshAll();
  if (p) redirect(`/admin/products/${p.id}`);
  return ok(r.message);
}

export async function createBlankAction(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser("products");
  const t = await getAdminT();
  const code = String(fd.get("code") ?? "").trim().toUpperCase().slice(0, 40);
  const name = String(fd.get("name") ?? "").trim().slice(0, 200);
  if (!code) return fail(t.products.codeRequired);
  if (!name) return fail(t.products.needName);
  const [exists] = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.code, code)).limit(1);
  if (exists) return fail(t.products.codeExists);
  let slug = slugify(name) || code.toLowerCase();
  const [slugTaken] = await db.select({ id: schema.products.id }).from(schema.products).where(eq(schema.products.slug, slug)).limit(1);
  if (slugTaken) slug = `${slug}-${code.toLowerCase()}`;
  const [p] = await db
    .insert(schema.products)
    .values({ code, slug, name: { en: name, tl: name }, active: false })
    .returning({ id: schema.products.id });
  refreshAll();
  redirect(`/admin/products/${p.id}`);
}

export async function toggleProductAction(id: number, field: "active" | "featured", value: boolean): Promise<ActionState> {
  await requireUser("products");
  const t = await getAdminT();
  const pid = z.number().int().positive().parse(id);
  const f = z.enum(["active", "featured"]).parse(field);
  await db
    .update(schema.products)
    .set({ [f]: !!value, updatedAt: new Date() })
    .where(eq(schema.products.id, pid));
  refreshAll();
  return ok(t.common.saved);
}

const productPayload = z.object({
  id: z.number().int().positive(),
  slug: z.string().trim().min(1).max(100),
  code: z.string().trim().min(1).max(40),
  categoryId: z.number().int().positive().nullable(),
  name: i18n,
  shortDesc: i18n,
  description: i18n,
  highlights: i18n,
  material: z.string().trim().max(300).default(""),
  price: money,
  comparePrice: money,
  images: z.array(z.string().trim().min(1).max(1000)).max(40),
  sizeChart: z
    .array(z.object({ size: z.string().trim().max(20), weight: z.string().trim().max(60).optional(), bust: z.string().trim().max(60).optional(), note: z.string().trim().max(200).optional() }))
    .max(30),
  tags: z.array(z.string().trim().min(1).max(40)).max(30),
  active: z.boolean(),
  featured: z.boolean(),
  isNew: z.boolean(),
  soldBase: z.number().int().min(0).max(10_000_000),
  sort: z.number().int().min(-100000).max(100000),
  variants: z
    .array(
      z.object({
        id: z.number().int().positive().optional(),
        color: z.string().trim().min(1).max(40),
        size: z.string().trim().min(1).max(20),
        sku: z.string().trim().max(80),
        stock: z.number().int().min(0).max(1_000_000),
        image: z.string().trim().max(1000).nullable(),
        active: z.boolean(),
        sort: z.number().int(),
      }),
    )
    .max(300),
  offers: z
    .array(
      z.object({
        id: z.number().int().positive().optional(),
        qty: z.number().int().min(1).max(50),
        price: money,
        comparePrice: money,
        freeShipping: z.boolean(),
        label: i18n,
        gift: i18n,
        highlight: z.boolean(),
        active: z.boolean(),
        sort: z.number().int(),
      }),
    )
    .max(20),
});

export async function saveProductAction(payload: unknown): Promise<ActionState> {
  await requireUser("products");
  const t = await getAdminT();
  const parsed = productPayload.safeParse(payload);
  if (!parsed.success) return fail(`${t.common.invalid} (${parsed.error.issues[0]?.path.join(".")})`);
  const d = parsed.data;
  if (!d.name.en.trim()) return fail(t.products.needName);
  const slug = slugify(d.slug) || slugify(d.name.en);
  const code = d.code.toUpperCase();

  const [prod] = await db.select().from(schema.products).where(eq(schema.products.id, d.id)).limit(1);
  if (!prod) return fail(t.common.notFound);
  const [slugTaken] = await db.select({ id: schema.products.id }).from(schema.products).where(and(eq(schema.products.slug, slug), ne(schema.products.id, d.id))).limit(1);
  if (slugTaken) return fail(t.products.slugExists);
  const [codeTaken] = await db.select({ id: schema.products.id }).from(schema.products).where(and(eq(schema.products.code, code), ne(schema.products.id, d.id))).limit(1);
  if (codeTaken) return fail(t.products.codeExists);

  const seen = new Set<string>();
  for (const v of d.variants) {
    const k = `${v.color.toUpperCase()}|${v.size.toUpperCase()}`;
    if (seen.has(k)) return fail(fmt(t.products.dupVariant, { c: v.color, s: v.size }));
    seen.add(k);
  }

  await db
    .update(schema.products)
    .set({
      slug,
      code,
      categoryId: d.categoryId,
      name: d.name,
      shortDesc: d.shortDesc,
      description: d.description,
      highlights: d.highlights,
      material: d.material,
      price: d.price,
      comparePrice: d.comparePrice,
      images: d.images,
      sizeChart: d.sizeChart.filter((r) => r.size),
      tags: [...new Set(d.tags)],
      active: d.active,
      featured: d.featured,
      isNew: d.isNew,
      soldBase: d.soldBase,
      sort: d.sort,
      updatedAt: new Date(),
    })
    .where(eq(schema.products.id, d.id));

  // Variants: remove deleted, update existing, insert new.
  const keepV = d.variants.map((v) => v.id).filter((x): x is number => !!x);
  await db
    .delete(schema.variants)
    .where(keepV.length ? and(eq(schema.variants.productId, d.id), notInArray(schema.variants.id, keepV)) : eq(schema.variants.productId, d.id));
  for (const [i, v] of d.variants.entries()) {
    const values = {
      color: v.color.toUpperCase(),
      size: v.size.toUpperCase(),
      sku: v.sku || `${code}-${v.color}-${v.size}`.toUpperCase().replace(/\s+/g, ""),
      stock: v.stock,
      image: v.image || null,
      active: v.active,
      sort: i,
    };
    if (v.id) await db.update(schema.variants).set(values).where(and(eq(schema.variants.id, v.id), eq(schema.variants.productId, d.id)));
    else await db.insert(schema.variants).values({ ...values, productId: d.id });
  }
  // Make sure every color key used exists in the colors table.
  const colorKeys = [...new Set(d.variants.map((v) => v.color.toUpperCase()))];
  if (colorKeys.length) {
    const existing = await db.select({ key: schema.colors.key }).from(schema.colors).where(inArray(schema.colors.key, colorKeys));
    const have = new Set(existing.map((c) => c.key));
    for (const k of colorKeys.filter((k) => !have.has(k))) {
      const nice = k.charAt(0) + k.slice(1).toLowerCase();
      await db.insert(schema.colors).values({ key: k, name: { en: nice, tl: nice } }).onConflictDoNothing();
    }
  }

  // Offers
  const keepO = d.offers.map((o) => o.id).filter((x): x is number => !!x);
  await db.delete(schema.offers).where(keepO.length ? and(eq(schema.offers.productId, d.id), notInArray(schema.offers.id, keepO)) : eq(schema.offers.productId, d.id));
  for (const [i, o] of d.offers.entries()) {
    const values = {
      qty: o.qty,
      price: o.price,
      comparePrice: o.comparePrice,
      freeShipping: o.freeShipping,
      label: o.label,
      gift: o.gift,
      highlight: o.highlight,
      active: o.active,
      sort: i,
    };
    if (o.id) await db.update(schema.offers).set(values).where(and(eq(schema.offers.id, o.id), eq(schema.offers.productId, d.id)));
    else await db.insert(schema.offers).values({ ...values, productId: d.id });
  }

  refreshAll();
  return ok(t.products.savedMsg);
}

export async function deleteProductAction(id: number): Promise<ActionState> {
  await requireUser("products");
  const pid = z.number().int().positive().parse(id);
  await db.delete(schema.products).where(eq(schema.products.id, pid));
  refreshAll();
  redirect("/admin/products");
}

// ---------- Colors ----------

const colorsPayload = z
  .array(
    z.object({
      id: z.number().int().positive().optional(),
      key: z.string().trim().min(1).max(40),
      name: z.object({ en: z.string().trim().max(60), tl: z.string().trim().max(60) }),
      hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      sort: z.number().int(),
    }),
  )
  .max(300);

export async function saveColorsAction(payload: unknown): Promise<ActionState> {
  await requireUser("products");
  const t = await getAdminT();
  const parsed = colorsPayload.safeParse(payload);
  if (!parsed.success) return fail(t.common.invalid);
  const rows = parsed.data.map((c) => ({ ...c, key: c.key.toUpperCase().replace(/\s+/g, "_") }));
  const keys = new Set<string>();
  for (const c of rows) {
    if (keys.has(c.key)) return fail(fmt(t.colors.dupKey, { k: c.key }));
    keys.add(c.key);
  }
  const current = await db.select().from(schema.colors);
  const keepIds = new Set(rows.map((r) => r.id).filter(Boolean));
  const removed = current.filter((c) => !keepIds.has(c.id));
  if (removed.length) {
    const used = await db
      .select({ color: schema.variants.color })
      .from(schema.variants)
      .where(inArray(schema.variants.color, removed.map((c) => c.key)))
      .limit(1);
    if (used.length) return fail(fmt(t.colors.inUse, { k: used[0].color }));
    await db.delete(schema.colors).where(inArray(schema.colors.id, removed.map((c) => c.id)));
  }
  for (const [i, c] of rows.entries()) {
    const values = { key: c.key, name: { en: c.name.en || c.key, tl: c.name.tl || c.name.en || c.key }, hex: c.hex.toLowerCase(), sort: i };
    const prev = c.id ? current.find((x) => x.id === c.id) : undefined;
    if (prev) {
      await db.update(schema.colors).set(values).where(eq(schema.colors.id, prev.id));
      if (prev.key !== c.key) await db.update(schema.variants).set({ color: c.key }).where(eq(schema.variants.color, prev.key));
    } else {
      await db.insert(schema.colors).values(values);
    }
  }
  refreshAll();
  return ok(fmt(t.colors.savedMsg, { n: rows.length }));
}

// ---------- Categories ----------

const catsPayload = z
  .array(
    z.object({
      id: z.number().int().positive().optional(),
      slug: z.string().trim().min(1).max(80),
      name: z.object({ en: z.string().trim().max(100), tl: z.string().trim().max(100) }),
      image: z.string().trim().max(1000).nullable(),
      active: z.boolean(),
    }),
  )
  .max(100);

export async function saveCategoriesAction(payload: unknown): Promise<ActionState> {
  await requireUser("products");
  const t = await getAdminT();
  const parsed = catsPayload.safeParse(payload);
  if (!parsed.success) return fail(t.common.invalid);
  const rows = parsed.data.map((c) => ({ ...c, slug: slugify(c.slug) || slugify(c.name.en) }));
  const slugs = new Set<string>();
  for (const c of rows) {
    if (!c.slug || slugs.has(c.slug)) return fail(fmt(t.categories.dupSlug, { k: c.slug }));
    slugs.add(c.slug);
  }
  const current = await db.select({ id: schema.categories.id }).from(schema.categories);
  const keep = new Set(rows.map((r) => r.id).filter(Boolean));
  const removed = current.filter((c) => !keep.has(c.id)).map((c) => c.id);
  if (removed.length) await db.delete(schema.categories).where(inArray(schema.categories.id, removed));
  // Free slugs first so renames/swaps don't collide on the unique index.
  for (const c of rows) if (c.id) await db.update(schema.categories).set({ slug: `__tmp_${c.id}` }).where(eq(schema.categories.id, c.id));
  for (const [i, c] of rows.entries()) {
    const values = { slug: c.slug, name: { en: c.name.en || c.slug, tl: c.name.tl || c.name.en || c.slug }, image: c.image || null, active: c.active, sort: i };
    if (c.id) await db.update(schema.categories).set(values).where(eq(schema.categories.id, c.id));
    else await db.insert(schema.categories).values(values);
  }
  refreshAll();
  return ok(fmt(t.categories.savedMsg, { n: rows.length }));
}
