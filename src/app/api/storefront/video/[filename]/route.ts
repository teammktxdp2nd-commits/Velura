import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { storefrontVideoDirectory, storefrontVideoName } from "@/lib/storefront-video-file";

async function sendVideo(request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  if (!storefrontVideoName.test(filename)) return new Response(null, { status: 404 });
  const file = path.join(storefrontVideoDirectory, filename);
  const info = await stat(file).catch(() => null);
  if (!info?.isFile() || !info.size) return new Response(null, { status: 404 });
  const size = info.size;
  const headers = new Headers({
    "Accept-Ranges": "bytes",
    "Content-Type": "video/mp4",
    "Cache-Control": "public, max-age=31536000, immutable",
    "X-Content-Type-Options": "nosniff",
  });
  let start = 0;
  let end = size - 1;
  const range = request.headers.get("range");
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range);
    if (match && (match[1] || match[2])) {
      if (match[1]) {
        start = Number(match[1]);
        if (match[2]) end = Math.min(end, Number(match[2]));
      } else {
        start = Math.max(0, size - Number(match[2]));
      }
    }
    if (!match || (!match[1] && !match[2]) || !Number.isSafeInteger(start) || start > end) {
      headers.set("Content-Range", `bytes */${size}`);
      return new Response(null, { status: 416, headers });
    }
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  headers.set("Content-Length", String(end - start + 1));
  const stream = request.method === "HEAD" ? null : Readable.toWeb(createReadStream(file, { start, end }));
  return new Response(stream as ReadableStream<Uint8Array> | null, { status: range ? 206 : 200, headers });
}

export const GET = sendVideo;
export const HEAD = sendVideo;
