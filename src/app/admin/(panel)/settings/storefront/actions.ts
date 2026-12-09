"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { saveSettings } from "@/lib/settings";
import { storefrontAppearanceSchema } from "@/lib/storefront-appearance";
import { fail, ok, type ActionState } from "@/lib/admin/types";

export async function saveStorefrontAppearance(payload: unknown): Promise<ActionState> {
  await requireUser("settings");
  const result = storefrontAppearanceSchema.safeParse(payload);
  if (!result.success) {
    const issue = result.error.issues[0].path;
    if (issue[0] === "motion" && issue[1] === "clips" && typeof issue[2] === "number") {
      return fail("Kiểm tra đường dẫn MP4, tên và thời gian phát của video " + (issue[2] + 1) + ".");
    }
    return fail("Kiểm tra các đường dẫn, nội dung và thời gian trượt trong biểu mẫu.");
  }
  await saveSettings({ storefrontAppearance: result.data });
  revalidatePath("/admin/settings/storefront");
  return ok("Đã lưu giao diện. Mở lại trang bán hàng để xem thay đổi.");
}
