import { z } from "zod";
import { db, schema } from "@/db";
import { CTA_TARGETS, STORE_EVENTS, VISIT_ID } from "@/lib/analytics/types";

const labels = z.string().trim().max(80).regex(/^[\p{L}\p{N} ._+()/-]*$/u);
const eventSchema = z.object({
  id: z.string().regex(VISIT_ID),
  sessionId: z.string().regex(VISIT_ID),
  kind: z.enum(STORE_EVENTS),
  path: z.string().max(151).regex(/^\/(?:shop|checkout|about|size-guide|track|(?:products|policy)\/[a-z0-9-]+)?$/),
  target: z.enum(CTA_TARGETS).optional(),
  source: labels.default("Direct"),
  medium: labels.default(""),
  campaign: labels.default(""),
  device: z.enum(["mobile", "desktop"]),
});

export async function POST(request: Request) {
  // Chặn gọi chéo nguồn: so Origin với Host thật của yêu cầu. Trước đây so với request.url do Next
  // dựng lại (luôn là localhost), nên mở web bằng 127.0.0.1 hoặc tên máy khác là bị 403 và không ghi thống kê.
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || new URL(request.url).host;
  let originHost = "";
  try { if (origin) originHost = new URL(origin).host; } catch { return new Response(null, { status: 403 }); }
  if (request.headers.get("sec-fetch-site") === "cross-site" || (origin && originHost !== host)) {
    return new Response(null, { status: 403 });
  }
  if (Number(request.headers.get("content-length")) > 4096) return new Response(null, { status: 413 });
  let body: unknown;
  try {
    const json = await request.text();
    if (json.length > 4096) return new Response(null, { status: 413 });
    body = JSON.parse(json);
  } catch {
    return new Response(null, { status: 400 });
  }
  const event = eventSchema.safeParse(body);
  if (!event.success || (event.data.kind === "cta_click" && !event.data.target)) return new Response(null, { status: 400 });
  await db.insert(schema.storeEvents).values(event.data).onConflictDoNothing();
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

