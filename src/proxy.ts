import { NextResponse, type NextRequest } from "next/server";
import { isMarket, MALAYSIA_PATH_HEADER, MARKET_COOKIE, MARKET_PATHS } from "@/lib/market";

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/") {
    const preference = request.cookies.get(MARKET_COOKIE)?.value;
    const country = request.headers.get("cf-ipcountry")?.trim().toUpperCase();
    if ((request.method === "GET" || request.method === "HEAD") &&
        (preference === "my" || (!isMarket(preference) && country === "MY"))) {
      const url = request.nextUrl.clone();
      url.pathname = MARKET_PATHS.my;
      const response = NextResponse.redirect(url);
      response.headers.set("Cache-Control", "private, no-store");
      return response;
    }
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  if (pathname === "/my") {
    const headers = new Headers(request.headers);
    headers.set(MALAYSIA_PATH_HEADER, "1");
    return NextResponse.next({ request: { headers } });
  }

  // Admin pages and actions verify the session and permissions in requireUser().
  if (pathname === "/admin/login" || pathname.startsWith("/admin/login/")) return NextResponse.next();
  if (!request.cookies.get("velura_admin")?.value) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    if (pathname !== "/admin") url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/my", "/admin", "/admin/:path*"],
};
