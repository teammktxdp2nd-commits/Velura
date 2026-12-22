import type { NextRequest } from "next/server";
import { LANG_COOKIE } from "@/lib/i18n/dict";
import { malaysiaOrderSchema } from "@/lib/malaysia";
import { createMalaysiaOrder } from "@/lib/malaysia-orders";

export async function POST(request: NextRequest) {
  if (request.cookies.get(LANG_COOKIE)?.value !== "ms") return Response.json({ reason: "market" }, { status: 403 });
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host || URL.parse(origin)?.host !== host) return Response.json({ reason: "origin" }, { status: 403 });

  const parsed = malaysiaOrderSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ reason: "input" }, { status: 400 });

  try {
    const result = await createMalaysiaOrder(parsed.data);
    return Response.json(result, { status: result.ok ? 200 : result.reason === "changed" ? 409 : 503 });
  } catch {
    return Response.json({ reason: "unavailable" }, { status: 503 });
  }
}
