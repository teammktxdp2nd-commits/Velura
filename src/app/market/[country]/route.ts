import { NextResponse } from "next/server";
import { isMarket, MARKET_COOKIE, MARKET_PATHS } from "@/lib/market";

export async function POST(request: Request, { params }: { params: Promise<{ country: string }> }) {
  const { country } = await params;
  if (!isMarket(country)) return new NextResponse(null, { status: 404 });

  const response = new NextResponse(null, {
    status: 303,
    headers: { Location: MARKET_PATHS[country], "Cache-Control": "private, no-store" },
  });
  response.cookies.set(MARKET_COOKIE, country, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    httpOnly: true,
    sameSite: "lax",
    secure: new URL(request.url).protocol === "https:",
  });
  return response;
}
