import { NextResponse } from "next/server";
import { LANG_COOKIE } from "@/lib/i18n/dict";

export function GET() {
  const response = new NextResponse(null, { status: 303, headers: { Location: "/" } });
  response.cookies.set(LANG_COOKIE, "ms", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return response;
}
