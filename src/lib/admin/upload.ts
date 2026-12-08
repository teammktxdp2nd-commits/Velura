"use server";

import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { redirect } from "next/navigation";
import { getSessionUser, ROLE_ACCESS } from "@/lib/auth";
import { getAdminT } from "./i18n-server";

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};
const MAX_BYTES = 8 * 1024 * 1024;

export type UploadResult = { ok: true; url: string } | { ok: false; error: string };

/** Saves an uploaded image to public/uploads with a random name. Used by product, settings and review editors. */
export async function uploadImage(formData: FormData): Promise<UploadResult> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  const t = await getAdminT();
  const allowed = ["products", "settings", "reviews"].some((s) => ROLE_ACCESS[user.role].includes(s));
  if (!allowed) return { ok: false, error: t.common.uploadErrPerm };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: t.common.uploadErrNoFile };
  const ext = TYPES[file.type];
  if (!ext) return { ok: false, error: t.common.uploadErrType };
  if (file.size > MAX_BYTES) return { ok: false, error: t.common.uploadErrSize };

  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  const name = `${Date.now().toString(36)}-${randomBytes(8).toString("hex")}.${ext}`;
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return { ok: true, url: `/uploads/${name}` };
}
