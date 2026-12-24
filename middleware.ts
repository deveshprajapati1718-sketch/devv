import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith("/api/")) { // CSRF defence-in-depth on top of SameSite cookies: state-changing calls must be same-origin
    const unsafe = !["GET", "HEAD", "OPTIONS"].includes(req.method), origin = req.headers.get("origin");
    // These endpoints authenticate requests using provider signatures; browser-origin CSRF checks do not apply.
    const signedWebhook = pathname === "/api/billing/webhook"
      || pathname === "/api/public/payments/webhook"
      || /^\/api\/integrations\/delivery\/[^/]+\/webhook$/.test(pathname);
    if (unsafe && !signedWebhook && origin && new URL(origin).host !== req.headers.get("host")) return NextResponse.json({ error: "Bad origin" }, { status: 403 });
    return NextResponse.next();
  }
  try { await jwtVerify(req.cookies.get("ros_session")?.value ?? "", new TextEncoder().encode(process.env.AUTH_SECRET ?? "")); return NextResponse.next(); }
  catch { return NextResponse.redirect(new URL("/login", req.url)); }
}
export const config = { matcher: ["/dashboard/:path*", "/admin/:path*", "/api/:path*"] };
