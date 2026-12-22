import { NextResponse, type NextRequest } from "next/server";
import { LANG_COOKIE } from "@/lib/i18n/dict";

export async function GET(request: NextRequest, context: RouteContext<"/language/[lang]">) {
  const { lang } = await context.params;
  if (lang !== "en" && lang !== "ms") return new Response(null, { status: 404 });

  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: "/" + request.nextUrl.search, "Cache-Control": "no-store" },
  });
  response.cookies.set(LANG_COOKIE, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return response;
}
