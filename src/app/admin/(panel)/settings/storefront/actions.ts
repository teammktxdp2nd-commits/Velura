"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { saveSettings } from "@/lib/settings";
import { storefrontBannerSchema } from "@/lib/storefront-banner";
import { fail, ok, type ActionState } from "@/lib/admin/types";

export async function saveStorefrontBanner(payload: unknown): Promise<ActionState> {
  await requireUser("settings");
  const result = storefrontBannerSchema.safeParse(payload);
  if (!result.success) return fail("Kiểm tra lại nội dung hoặc URL ảnh. Ảnh có thể tải trực tiếp lên.");
  await saveSettings({ storefrontBanner: result.data });
  revalidatePath("/admin/settings/storefront");
  return ok("Đã lưu banner. Mở lại trang bán hàng để xem thay đổi.");
}
