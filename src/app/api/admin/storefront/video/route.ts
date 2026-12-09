import { randomBytes } from "node:crypto";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { can, getSessionUser } from "@/lib/auth";
import { VIDEO_UPLOAD_LIMIT } from "@/lib/storefront-appearance";
import { storefrontVideoDirectory } from "@/lib/storefront-video-file";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user || !can(user, "settings")) {
    return Response.json({ error: "Tài khoản cần quyền Cài đặt." }, { status: 403 });
  }
  if (request.headers.get("sec-fetch-site") === "cross-site") {
    return Response.json({ error: "Hãy tải video từ trang quản trị." }, { status: 403 });
  }
  const size = Number(request.headers.get("content-length"));
  if (size > VIDEO_UPLOAD_LIMIT) {
    return Response.json({ error: "Video tối đa 32 MB." }, { status: 413 });
  }
  if (request.headers.get("content-type") !== "video/mp4" || !request.body) {
    return Response.json({ error: "Hãy chọn video MP4." }, { status: 415 });
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > VIDEO_UPLOAD_LIMIT) {
        await reader.cancel();
        return Response.json({ error: "Video tối đa 32 MB." }, { status: 413 });
      }
      chunks.push(value);
    }
  } catch {
    return Response.json({ error: "Tệp tải lên chưa hoàn tất." }, { status: 400 });
  } finally {
    reader.releaseLock();
  }
  const video = Buffer.concat(chunks, total);
  if (video.length < 16 || video.toString("ascii", 4, 8) !== "ftyp") {
    return Response.json({ error: "Tệp này không có định dạng MP4 hợp lệ." }, { status: 415 });
  }
  const filename = `${Date.now().toString(36)}-${randomBytes(8).toString("hex")}.mp4`;
  const destination = path.join(storefrontVideoDirectory, filename);
  const temporary = destination + ".part";
  try {
    await mkdir(storefrontVideoDirectory, { recursive: true });
    await writeFile(temporary, video, { flag: "wx" });
    await rename(temporary, destination);
    return Response.json({ url: "/api/storefront/video/" + filename }, { status: 201 });
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {});
    console.error("Could not save storefront video", error);
    return Response.json({ error: "Không lưu được video. Vui lòng thử lại." }, { status: 500 });
  }
}
