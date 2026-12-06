import { NextResponse, type NextFetchEvent, type NextMiddleware, type NextRequest } from "next/server";
import type { NextAuthRequest } from "next-auth";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { validId } from "@/lib/validation";
import { canOpen, safeCallback } from "@/lib/session-paths";

const withPageSession: (handler: (request: NextAuthRequest) => Promise<Response>) => NextMiddleware = auth;
const readPageSession = withPageSession(async (request) => {
  const { pathname, search, origin } = request.nextUrl;
  const identity = request.auth?.user;
  const isAuthPage = pathname === "/login" || pathname === "/register";

  if (isAuthPage) {
    if (identity && !request.nextUrl.searchParams.has("expired")) {
      return NextResponse.redirect(new URL("/workspace", origin));
    }
    return NextResponse.next();
  }

  const callback = safeCallback(pathname + search);
  if (!identity) {
    const url = new URL("/login", origin);
    if (callback) url.searchParams.set("callbackUrl", callback);
    return NextResponse.redirect(url);
  }
  if (!canOpen(identity.role, pathname)) {
    // Recheck only on a claim mismatch so a recent employer assignment takes effect immediately.
    const current = validId(identity.id) ? await prisma.user.findUnique({
      where: { id: identity.id }, select: { role: true },
    }) : null;
    if (current && canOpen(current.role, pathname)) return NextResponse.next();
    const url = new URL("/workspace", origin);
    if (callback) url.searchParams.set("callbackUrl", callback);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
});

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  // Server Actions enforce their own permissions.
  if (request.method !== "GET" && request.method !== "HEAD") return NextResponse.next();
  const response = await readPageSession(request, event);
  // Background page requests can finish after logout. Keep this session check
  // read-only so a late response cannot restore the session cookie.
  response?.headers.delete("set-cookie");
  return response;
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/employer/:path*", "/apply", "/login", "/register"],
};
