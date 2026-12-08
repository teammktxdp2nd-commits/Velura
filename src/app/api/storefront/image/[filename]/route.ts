import { readFile } from "node:fs/promises";
import path from "node:path";

const MIME = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
} as const;

export async function GET(_request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params;
  const extension = filename.match(/^[a-z0-9]+-[0-9a-f]{16}\.(jpg|png|webp|gif|avif)$/)?.[1] as keyof typeof MIME | undefined;
  if (!extension) return new Response(null, { status: 404 });
  try {
    const image = await readFile(path.join(process.cwd(), "public", "uploads", filename));
    return new Response(new Uint8Array(image), {
      headers: {
        "Content-Type": MIME[extension],
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
