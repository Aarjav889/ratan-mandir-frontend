import { NextRequest, NextResponse } from "next/server";
import { verifySessionRole } from "@/lib/session";

// Page-level redirects only. The API (NestJS backend) enforces auth itself on
// every /api/admin/* and /api/account/* route, so those are not matched here.
export const config = {
  matcher: ["/admin/:path*", "/account/:path*"],
};

const PUBLIC_PATHS = new Set([
  "/admin/login",
  "/account/login",
  "/account/signup",
  "/account/forgot-password",
]);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const isAdmin = pathname.startsWith("/admin");
  const cookieName = isAdmin ? "admin_session" : "customer_session";
  const token = req.cookies.get(cookieName)?.value;
  const role = token ? await verifySessionRole(token) : null;

  if (role !== (isAdmin ? "admin" : "customer")) {
    return NextResponse.redirect(new URL(isAdmin ? "/admin/login" : "/account/login", req.url));
  }
  return NextResponse.next();
}
